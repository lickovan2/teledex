import "@stdlib/gas-payments"
import "common/config"
import "common/errors"
import "common/fees"
import "common/math"
import "common/messages"
import "common/storage"

contract AmmPool {
    author: "Teledex"
    version: "1.0.0"
    description: "Teledex constant product AMM pool (x*y=k) and LP jetton minter"
    incomingMessages: PoolMessage
    storage: AmmPoolStorage
}

type PoolMessage =
    | NotifyPoolAboutLiquidityDeposit
    | SwapIn
    | LiquidityWithdrawViaBurnNotification
    | RefundLiquidityPart
    | RequestWalletAddress
    | CollectProtocolFees
    | SetProtocolFee

fun onBouncedMessage(in: InMessageBounced) {
    in.bouncedBody.skipBouncedPrefix();
    // only LP mint is bounceable
    val msg = lazy LpJettonTransferInternal.fromSlice(in.bouncedBody);

    var storage = lazy AmmPoolStorage.load();
    storage.totalSupply -= msg.jettonAmount;
    storage.save();
}

fun onInternalMessage(in: InMessage) {
    val msg = lazy PoolMessage.fromSlice(in.body);

    match (msg) {
        SwapIn => {
            handleSwapIn(msg, in.senderAddress, in.valueCoins);
        }
        NotifyPoolAboutLiquidityDeposit => {
            handleLiquidityDeposit(msg, in.senderAddress, in.valueCoins);
        }
        LiquidityWithdrawViaBurnNotification => {
            handleLiquidityWithdraw(msg, in.senderAddress, in.valueCoins);
        }
        RefundLiquidityPart => {
            val storage = lazy AmmPoolStorage.load();
            assert (
                in
                    .senderAddress
                    .isAddressOfLiquidityDeposit(
                        storage.lowerVault,
                        storage.higherVault,
                        msg.lowerAmount,
                        msg.higherAmount,
                        msg.extra,
                        storage.config,
                    )
            ) throw BAD_LIQUIDITY_DEPOSIT_NOTIFY_MSG_SENDER;

            val extra = msg.extra.load();
            val sides = msg.sides.load();

            if (sides.refundLower && sides.refundHigher) {
                sendPayout(
                    storage.lowerVault,
                    storage.higherVault,
                    msg.lowerAmount,
                    extra.lpTokensReceiver,
                    sides.lowerPayload,
                    halfOfValue(in.valueCoins),
                    SEND_MODE_REGULAR,
                );
                keepPoolBalance();
                sendPayout(
                    storage.higherVault,
                    storage.lowerVault,
                    msg.higherAmount,
                    extra.lpTokensReceiver,
                    sides.higherPayload,
                    0,
                    SEND_MODE_CARRY_ALL_BALANCE,
                );
            } else if (sides.refundLower) {
                sendPayout(
                    storage.lowerVault,
                    storage.higherVault,
                    msg.lowerAmount,
                    extra.lpTokensReceiver,
                    sides.lowerPayload,
                    0,
                    SEND_MODE_CARRY_ALL_REMAINING_MESSAGE_VALUE,
                );
            } else if (sides.refundHigher) {
                sendPayout(
                    storage.higherVault,
                    storage.lowerVault,
                    msg.higherAmount,
                    extra.lpTokensReceiver,
                    sides.higherPayload,
                    0,
                    SEND_MODE_CARRY_ALL_REMAINING_MESSAGE_VALUE,
                );
            }
        }
        RequestWalletAddress => {
            val ownerAddress: Cell<address>? = msg.includeOwnerAddress
                ? msg.ownerAddress.toCell()
                : null;

            var walletAddress = createAddressNone();
            if (msg.ownerAddress.getWorkchain() == BASECHAIN) {
                val storage = lazy AmmPoolStorage.load();
                val cfg = lazy storage.config.load();
                walletAddress = calcLpJettonWalletStateInit(
                    msg.ownerAddress,
                    contract.getAddress(),
                    cfg.lpWalletCode,
                ).calculateAddress() as any_address;
            }

            val respondMsg = createMessage({
                bounce: false,
                dest: in.senderAddress,
                value: 0,
                body: ResponseWalletAddress {
                    queryId: msg.queryId,
                    jettonWalletAddress: walletAddress,
                    ownerAddress,
                },
            });
            respondMsg.send(
                SEND_MODE_CARRY_ALL_REMAINING_MESSAGE_VALUE | SEND_MODE_BOUNCE_ON_ACTION_FAIL,
            );
        }
        CollectProtocolFees => {
            var storage = lazy AmmPoolStorage.load();
            val cfg = lazy storage.config.load();
            assert (in.senderAddress == cfg.factory) throw SENDER_IS_NOT_FACTORY;
            assert (in.valueCoins >= withdrawCost()) throw NOT_ENOUGH_VALUE_FOR_FEES;

            var fees = storage.fees.load();
            val lowerFee = fees.lowerProtocolFee;
            val higherFee = fees.higherProtocolFee;
            fees.lowerProtocolFee = 0;
            fees.higherProtocolFee = 0;
            storage.fees = fees.toCell();
            storage.save();

            if (lowerFee > 0) {
                sendPayout(
                    storage.lowerVault,
                    storage.higherVault,
                    lowerFee,
                    msg.receiver,
                    null,
                    halfOfValue(in.valueCoins),
                    SEND_MODE_REGULAR,
                );
            }
            // mode 64 does not account for previously sent values, so the last message
            // carries the whole balance above the pool reserve
            keepPoolBalance();
            if (higherFee > 0) {
                sendPayout(
                    storage.higherVault,
                    storage.lowerVault,
                    higherFee,
                    msg.receiver,
                    null,
                    0,
                    SEND_MODE_CARRY_ALL_BALANCE,
                );
            } else {
                val excessesMsg = createMessage({
                    bounce: false,
                    dest: msg.receiver,
                    value: 0,
                    body: ReturnExcessesBack { queryId: msg.queryId },
                });
                // SAFETY: keepPoolBalance() reserved MIN_POOL_BALANCE; pools hold no assets, only fee value, so returning the rest is correct
                excessesMsg.send(SEND_MODE_CARRY_ALL_BALANCE | SEND_MODE_IGNORE_ERRORS);
            }
        }
        SetProtocolFee => {
            var storage = lazy AmmPoolStorage.load();
            val cfg = lazy storage.config.load();
            assert (in.senderAddress == cfg.factory) throw SENDER_IS_NOT_FACTORY;

            var fees = storage.fees.load();
            assert (
                msg.newProtocolFeeBps <= fees.protocolFeeBps
            ) throw PROTOCOL_FEE_CAN_ONLY_DECREASE;
            fees.protocolFeeBps = msg.newProtocolFeeBps;
            storage.fees = fees.toCell();
            storage.save();
        }
        else => {
            // plain top-ups are accepted, anything else is rejected
            assert (in.body.isEmpty()) throw ERROR_WRONG_OP;
        }
    }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

@inline
fun halfOfValue(value: coins): int {
    return (value - calculateGasFee(BASECHAIN, getGasConsumedAtTheMoment())) / 2;
}

fun sendPayout(
    vault: address,
    otherVault: address,
    amount: coins,
    receiver: address,
    payload: cell?,
    value: coins,
    mode: int,
) {
    val payoutMsg = createMessage({
        body: PayoutFromPool {
            otherVault,
            amount,
            receiver,
            payloadToForward: payload,
        },
        bounce: false,
        dest: vault,
        value,
    });
    payoutMsg.send(mode);
}

struct SwapContext {
    inVault: address
    outVault: address
    inReserve: coins
    outReserve: coins
    isSwapFromHigherVault: bool
}

@inline
fun AmmPoolStorage.getSwapContext(self, incomingVault: address): SwapContext {
    if (incomingVault == self.lowerVault) {
        return {
            inVault: self.lowerVault,
            outVault: self.higherVault,
            inReserve: self.lowerSideReserve,
            outReserve: self.higherSideReserve,
            isSwapFromHigherVault: false,
        };
    }
    return {
        inVault: self.higherVault,
        outVault: self.lowerVault,
        inReserve: self.higherSideReserve,
        outReserve: self.lowerSideReserve,
        isSwapFromHigherVault: true,
    };
}

// Refund swap input through the vault it came from, then abort
fun returnFundsWithError(
    ctx: SwapContext,
    receiver: address,
    amount: coins,
    payloadOnFailure: cell?,
    error: int,
): never {
    sendPayout(
        ctx.inVault,
        ctx.outVault,
        amount,
        receiver,
        payloadOnFailure,
        0,
        SEND_MODE_CARRY_ALL_REMAINING_MESSAGE_VALUE,
    );
    commitContractDataAndActions();
    throw error;
}

// ---------------------------------------------------------------------------
// Swap math (shared with get-methods)
// ---------------------------------------------------------------------------

@inline
fun calcExactInOut(inReserve: coins, outReserve: coins, amountIn: coins): coins {
    val amountInWithFee = mulDivFloor(amountIn, FEE_PRECISION - TOTAL_FEE_BPS, FEE_PRECISION);
    // round the new out reserve up, so the pool never loses on rounding
    val updatedOutReserve = mulDivCeil(outReserve, inReserve, inReserve + amountInWithFee);
    return outReserve - updatedOutReserve;
}

@inline
fun calcExactOutIn(inReserve: coins, outReserve: coins, amountOut: coins): coins {
    val updatedOutReserve = outReserve - amountOut;
    // required = ceil(inReserve * amountOut * PRECISION / (updatedOut * (PRECISION - fee)))
    return mulDivCeil(
        inReserve,
        amountOut * FEE_PRECISION,
        updatedOutReserve * (FEE_PRECISION - TOTAL_FEE_BPS),
    );
}

@inline
fun calcProtocolFee(amountIn: coins, protocolFeeBps: int): coins {
    return mulDivFloor(amountIn, protocolFeeBps, FEE_PRECISION);
}

// ---------------------------------------------------------------------------
// Swap
// ---------------------------------------------------------------------------

fun getIncomingVault(
    storage: AmmPoolStorage,
    multihopInfo: Cell<MultihopInfo>?,
    sender: address,
): address {
    match (multihopInfo) {
        Cell<MultihopInfo> => {
            val info = lazy multihopInfo.load();
            // the previous step must be a genuine Teledex pool
            assert (
                sender.isAddressOfAmmPool(info.lowerVault, info.higherVault, storage.config)
            ) throw MULTIHOP_SWAP_SENDER_MUST_BE_POOL;
            // and its out asset must be one of ours
            assert (
                storage.isAddressOneOfTheVaults(info.outVault)
            ) throw MULTIHOP_SWAP_OUT_VAULT_MUST_BE_NEXT_POOL_VAULT;
            return info.outVault;
        }
        null => {
            assert (storage.isAddressOneOfTheVaults(sender)) throw SWAP_SENDER_MUST_BE_VAULT;
            return sender;
        }
    }
}

@inline_ref
fun handleSwapIn(msg: SwapIn, sender: address, inValue: coins) {
    var storage = AmmPoolStorage.load();

    val incomingVault = getIncomingVault(storage, msg.multihopInfo, sender);
    val ctx = storage.getSwapContext(incomingVault);
    val swap = msg.swap.load();

    if (ctx.inReserve == 0 || ctx.outReserve == 0) {
        returnFundsWithError(
            ctx,
            msg.receiver,
            msg.amount,
            swap.parameters.payloadOnFailure,
            NO_LIQUIDITY_IN_POOL,
        );
    }
    if (swap.parameters.timeout.isTimeoutExceeded()) {
        returnFundsWithError(
            ctx,
            msg.receiver,
            msg.amount,
            swap.parameters.payloadOnFailure,
            SWAP_TIMEOUT_EXCEEDED,
        );
    }

    var fees = storage.fees.load();
    var amountTaken: coins = 0;
    var amountOut: coins = 0;

    match (swap.swapInfo) {
        ExactInSwap => {
            amountTaken = msg.amount;
            amountOut = calcExactInOut(ctx.inReserve, ctx.outReserve, msg.amount);

            if (amountOut == 0) {
                returnFundsWithError(
                    ctx,
                    msg.receiver,
                    msg.amount,
                    swap.parameters.payloadOnFailure,
                    ZERO_AMOUNT_OUT,
                );
            }
            if (amountOut < swap.swapInfo.minAmountOut) {
                returnFundsWithError(
                    ctx,
                    msg.receiver,
                    msg.amount,
                    swap.parameters.payloadOnFailure,
                    AMOUNT_OUT_IS_LESS_THAN_LIMIT,
                );
            }

            match (swap.swapInfo.nextStep) {
                Cell<SwapStep> => {
                    val nextStep = swap.swapInfo.nextStep.load();
                    val nextStepMsg = createMessage({
                        body: SwapIn {
                            receiver: msg.receiver,
                            amount: amountOut,
                            multihopInfo: MultihopInfo {
                                lowerVault: storage.lowerVault,
                                higherVault: storage.higherVault,
                                outVault: ctx.outVault,
                            }.toCell(),
                            swap: Swap {
                                swapInfo: ExactInSwap {
                                    minAmountOut: nextStep.minAmountOut,
                                    nextStep: nextStep.nextStep,
                                },
                                parameters: swap.parameters,
                            }.toCell(),
                        },
                        bounce: false,
                        dest: nextStep.pool,
                        value: 0,
                    });
                    nextStepMsg.send(SEND_MODE_CARRY_ALL_REMAINING_MESSAGE_VALUE);
                }
                null => {
                    sendPayout(
                        ctx.outVault,
                        ctx.inVault,
                        amountOut,
                        msg.receiver,
                        swap.parameters.payloadOnSuccess,
                        0,
                        SEND_MODE_CARRY_ALL_REMAINING_MESSAGE_VALUE,
                    );
                }
            }
        }
        ExactOutSwap => {
            amountOut = swap.swapInfo.exactOutAmount;

            if (amountOut == 0 || amountOut >= ctx.outReserve) {
                returnFundsWithError(
                    ctx,
                    msg.receiver,
                    msg.amount,
                    swap.parameters.payloadOnFailure,
                    INSUFFICIENT_RESERVES_FOR_EXACT_OUT_VALUE,
                );
            }

            amountTaken = calcExactOutIn(ctx.inReserve, ctx.outReserve, amountOut);

            if (amountTaken > msg.amount) {
                returnFundsWithError(
                    ctx,
                    msg.receiver,
                    msg.amount,
                    swap.parameters.payloadOnFailure,
                    INSUFFICIENT_IN_AMOUNT_FOR_EXACT_OUT_VALUE,
                );
            }

            if (msg.amount > amountTaken) {
                val cashbackAddress = swap.swapInfo.cashbackAddress != null
                    ? swap.swapInfo.cashbackAddress
                    : msg.receiver;
                sendPayout(
                    ctx.inVault,
                    ctx.outVault,
                    msg.amount - amountTaken,
                    cashbackAddress,
                    swap.parameters.payloadOnSuccess,
                    halfOfValue(inValue),
                    SEND_MODE_REGULAR,
                );
            }

            keepPoolBalance();
            sendPayout(
                ctx.outVault,
                ctx.inVault,
                amountOut,
                msg.receiver,
                swap.parameters.payloadOnSuccess,
                0,
                SEND_MODE_CARRY_ALL_BALANCE,
            );
        }
    }

    val protocolFee = calcProtocolFee(amountTaken, fees.protocolFeeBps);
    val updatedInReserve = ctx.inReserve + amountTaken - protocolFee;
    val updatedOutReserve = ctx.outReserve - amountOut;

    if (ctx.isSwapFromHigherVault) {
        storage.higherSideReserve = updatedInReserve;
        storage.lowerSideReserve = updatedOutReserve;
        fees.higherProtocolFee += protocolFee;
    } else {
        storage.lowerSideReserve = updatedInReserve;
        storage.higherSideReserve = updatedOutReserve;
        fees.lowerProtocolFee += protocolFee;
    }
    if (protocolFee > 0) {
        storage.fees = fees.toCell();
    }
    storage.save();
}

// ---------------------------------------------------------------------------
// Liquidity
// ---------------------------------------------------------------------------

fun failLiquidityProvision(
    storage: AmmPoolStorage,
    msg: NotifyPoolAboutLiquidityDeposit,
    lowerParams: LpAdditionalParams,
    higherParams: LpAdditionalParams,
    lpTokensReceiver: address,
    inValue: coins,
    error: int,
): never {
    sendPayout(
        storage.lowerVault,
        storage.higherVault,
        msg.lowerAmount,
        lpTokensReceiver,
        lowerParams.payloadOnFailure,
        halfOfValue(inValue),
        SEND_MODE_REGULAR | SEND_MODE_IGNORE_ERRORS,
    );
    keepPoolBalance();
    sendPayout(
        storage.higherVault,
        storage.lowerVault,
        msg.higherAmount,
        lpTokensReceiver,
        higherParams.payloadOnFailure,
        0,
        SEND_MODE_CARRY_ALL_BALANCE | SEND_MODE_IGNORE_ERRORS,
    );
    commitContractDataAndActions();
    throw error;
}

@inline_ref
fun handleLiquidityDeposit(msg: NotifyPoolAboutLiquidityDeposit, sender: address, inValue: coins) {
    var storage = AmmPoolStorage.load();

    assert (
        sender.isAddressOfLiquidityDeposit(
            storage.lowerVault,
            storage.higherVault,
            msg.lowerAmount,
            msg.higherAmount,
            msg.extra,
            storage.config,
        )
    ) throw BAD_LIQUIDITY_DEPOSIT_NOTIFY_MSG_SENDER;
    assert (msg.lowerAmount > 0 && msg.higherAmount > 0) throw BAD_LIQUIDITY_AMOUNT;

    val lowerParams = msg.lowerAdditionalParams.load();
    val higherParams = msg.higherAdditionalParams.load();
    val extra = msg.extra.load();

    val maxLpTimeout: uint32 = max(lowerParams.lpTimeout, higherParams.lpTimeout);
    if (maxLpTimeout.isTimeoutExceeded()) {
        failLiquidityProvision(
            storage,
            msg,
            lowerParams,
            higherParams,
            extra.lpTokensReceiver,
            inValue,
            LIQUIDITY_PROVISIONING_TIMEOUT_EXCEEDED,
        );
    }

    var lowerAccepted = msg.lowerAmount;
    var higherAccepted = msg.higherAmount;
    var lpTokensToMint: coins = 0;

    if (storage.lowerSideReserve == 0) {
        // first deposit: lock MINIMUM_LIQUIDITY forever
        val liquidity = sqrt(msg.lowerAmount * msg.higherAmount);
        if (liquidity <= MINIMUM_LIQUIDITY) {
            failLiquidityProvision(
                storage,
                msg,
                lowerParams,
                higherParams,
                extra.lpTokensReceiver,
                inValue,
                INSUFFICIENT_INITIAL_LIQUIDITY,
            );
        }
        lpTokensToMint = liquidity - MINIMUM_LIQUIDITY;
        storage.totalSupply = MINIMUM_LIQUIDITY;
    } else {
        // keep the pool ratio: accept the limiting side fully, refund the excess of the other
        if (
            msg.higherAmount * storage.lowerSideReserve >
            storage.higherSideReserve * msg.lowerAmount
        ) {
            higherAccepted = mulDivFloor(
                msg.lowerAmount,
                storage.higherSideReserve,
                storage.lowerSideReserve,
            );
        } else {
            lowerAccepted = mulDivFloor(
                msg.higherAmount,
                storage.lowerSideReserve,
                storage.higherSideReserve,
            );
        }

        if (
            lowerAccepted < lowerParams.minAmountToDeposit || higherAccepted <
            higherParams.minAmountToDeposit ||
            lowerAccepted == 0 ||
            higherAccepted == 0
        ) {
            failLiquidityProvision(
                storage,
                msg,
                lowerParams,
                higherParams,
                extra.lpTokensReceiver,
                inValue,
                LIQUIDITY_PROVISIONING_SLIPPAGE_FAILED,
            );
        }

        lpTokensToMint = min(
            mulDivFloor(lowerAccepted, storage.totalSupply, storage.lowerSideReserve),
            mulDivFloor(higherAccepted, storage.totalSupply, storage.higherSideReserve),
        );

        if (lpTokensToMint == 0) {
            failLiquidityProvision(
                storage,
                msg,
                lowerParams,
                higherParams,
                extra.lpTokensReceiver,
                inValue,
                LIQUIDITY_PROVISIONING_SLIPPAGE_FAILED,
            );
        }

        if (msg.higherAmount > higherAccepted) {
            sendPayout(
                storage.higherVault,
                storage.lowerVault,
                msg.higherAmount - higherAccepted,
                extra.lpTokensReceiver,
                higherParams.payloadOnSuccess,
                halfOfValue(inValue),
                SEND_MODE_REGULAR,
            );
        } else if (msg.lowerAmount > lowerAccepted) {
            sendPayout(
                storage.lowerVault,
                storage.higherVault,
                msg.lowerAmount - lowerAccepted,
                extra.lpTokensReceiver,
                lowerParams.payloadOnSuccess,
                halfOfValue(inValue),
                SEND_MODE_REGULAR,
            );
        }
    }

    storage.lowerSideReserve += lowerAccepted;
    storage.higherSideReserve += higherAccepted;
    storage.totalSupply += lpTokensToMint;
    storage.save();

    val cfg = lazy storage.config.load();
    val lpMintMsg = createMessage({
        body: LpJettonTransferInternal {
            queryId: 0,
            jettonAmount: lpTokensToMint,
            transferInitiator: contract.getAddress(),
            sendAllTonsInNotifyFlag: true,
            sendExcessesTo: extra.lpTokensReceiver,
            forwardTonAmount: 0,
            forwardPayload: SuccessfulForwardPayload {
                eitherBit: false,
                lowerSuccessPayload: lowerParams.payloadOnSuccess,
                higherSuccessPayload: higherParams.payloadOnSuccess,
            }
            .toCell()
            .beginParse(),
        },
        // the only bounceable message in Teledex: a failed mint restores total supply
        bounce: true,
        dest: calcLpJettonWalletStateInit(
            extra.lpTokensReceiver,
            contract.getAddress(),
            cfg.lpWalletCode,
        ),
        value: 0,
    });
    keepPoolBalance();
    // SAFETY: MIN_POOL_BALANCE is reserved; the pool holds no assets, only fee value
    lpMintMsg.send(SEND_MODE_CARRY_ALL_BALANCE | SEND_MODE_BOUNCE_ON_ACTION_FAIL);
}

struct SuccessfulForwardPayload {
    eitherBit: bool
    lowerSuccessPayload: cell?
    higherSuccessPayload: cell?
}

@inline_ref
fun handleLiquidityWithdraw(
    msg: LiquidityWithdrawViaBurnNotification,
    sender: address,
    inValue: coins,
) {
    var storage = AmmPoolStorage.load();
    val cfg = lazy storage.config.load();

    assert (
        sender.isAddressOfLpJettonWallet(msg.burnInitiator, contract.getAddress(), cfg.lpWalletCode)
    ) throw ERROR_NOT_VALID_WALLET;

    // any throw below bounces the burn back and the LP wallet restores the balance
    assert (inValue >= withdrawCost()) throw NOT_ENOUGH_VALUE_FOR_FEES;

    val params = msg.parameters.load();
    assert (!params.timeout.isTimeoutExceeded()) throw LIQUIDITY_WITHDRAWAL_TIMEOUT_EXCEEDED;
    assert (msg.jettonAmount > 0) throw BAD_LIQUIDITY_AMOUNT;

    val lowerAmountOut = mulDivFloor(
        msg.jettonAmount,
        storage.lowerSideReserve,
        storage.totalSupply,
    );
    val higherAmountOut = mulDivFloor(
        msg.jettonAmount,
        storage.higherSideReserve,
        storage.totalSupply,
    );
    assert (
        lowerAmountOut >= params.lowerAmountMin && higherAmountOut >= params.higherAmountMin
    ) throw WITHDRAWN_LIQUIDITY_AMOUNT_IS_LESS_THAN_LIMIT;

    storage.totalSupply -= msg.jettonAmount;
    storage.lowerSideReserve -= lowerAmountOut;
    storage.higherSideReserve -= higherAmountOut;
    storage.save();

    sendPayout(
        storage.lowerVault,
        storage.higherVault,
        lowerAmountOut,
        params.receiver,
        params.liquidityWithdrawPayload,
        halfOfValue(inValue),
        SEND_MODE_REGULAR | SEND_MODE_BOUNCE_ON_ACTION_FAIL,
    );
    keepPoolBalance();
    sendPayout(
        storage.higherVault,
        storage.lowerVault,
        higherAmountOut,
        params.receiver,
        params.liquidityWithdrawPayload,
        0,
        SEND_MODE_CARRY_ALL_BALANCE | SEND_MODE_BOUNCE_ON_ACTION_FAIL,
    );
}

// ---------------------------------------------------------------------------
// Get-methods
// ---------------------------------------------------------------------------

struct PoolData {
    lowerVault: address
    higherVault: address
    lowerReserve: coins
    higherReserve: coins
    totalSupply: coins
    protocolFeeBps: uint16
    lowerProtocolFee: coins
    higherProtocolFee: coins
}

get fun poolData(): PoolData {
    val storage = AmmPoolStorage.load();
    val fees = storage.fees.load();
    return {
        lowerVault: storage.lowerVault,
        higherVault: storage.higherVault,
        lowerReserve: storage.lowerSideReserve,
        higherReserve: storage.higherSideReserve,
        totalSupply: storage.totalSupply,
        protocolFeeBps: fees.protocolFeeBps,
        lowerProtocolFee: fees.lowerProtocolFee,
        higherProtocolFee: fees.higherProtocolFee,
    };
}

// amount of out asset for an exactIn swap of `inAmount` sent to `inVault`
get fun expectedOut(inVault: address, inAmount: coins): coins {
    val storage = AmmPoolStorage.load();
    assert (storage.isAddressOneOfTheVaults(inVault)) throw MSG_NOT_FROM_VAULTS;
    val ctx = storage.getSwapContext(inVault);
    assert (ctx.inReserve != 0 && ctx.outReserve != 0) throw NO_LIQUIDITY_IN_POOL;
    return calcExactInOut(ctx.inReserve, ctx.outReserve, inAmount);
}

// amount of in asset (sent to `inVault`) required to receive exactly `exactOutAmount`
get fun expectedIn(inVault: address, exactOutAmount: coins): coins {
    val storage = AmmPoolStorage.load();
    assert (storage.isAddressOneOfTheVaults(inVault)) throw MSG_NOT_FROM_VAULTS;
    val ctx = storage.getSwapContext(inVault);
    assert (ctx.inReserve != 0 && ctx.outReserve != 0) throw NO_LIQUIDITY_IN_POOL;
    assert (exactOutAmount < ctx.outReserve) throw INSUFFICIENT_RESERVES_FOR_EXACT_OUT_VALUE;
    return calcExactOutIn(ctx.inReserve, ctx.outReserve, exactOutAmount);
}

// TEP-74 minter getters for LP jettons
struct LpJettonDataReply {
    totalSupply: int
    mintable: bool
    adminAddress: address?
    jettonContent: cell
    jettonWalletCode: cell
}

fun snakeText(text: string): cell {
    return beginCell().storeUint(0, 8).storeString(text).endCell();
}

fun lpJettonContent(): cell {
    var content: map<uint256, cell> = [];
    content.set("name".sha256(), snakeText("Teledex LP"));
    content.set("symbol".sha256(), snakeText("TDX-LP"));
    content.set("decimals".sha256(), snakeText("9"));
    content.set("description".sha256(), snakeText("Teledex liquidity provider token"));
    return beginCell().storeUint(0, 8).storeAny(content).endCell();
}

get fun get_jetton_data(): LpJettonDataReply {
    val storage = AmmPoolStorage.load();
    val cfg = storage.config.load();
    return {
        totalSupply: storage.totalSupply,
        mintable: true,
        adminAddress: null,
        jettonContent: lpJettonContent(),
        jettonWalletCode: cfg.lpWalletCode,
    };
}

get fun get_wallet_address(ownerAddress: address): address {
    val storage = AmmPoolStorage.load();
    val cfg = storage.config.load();
    return calcLpJettonWalletStateInit(
        ownerAddress,
        contract.getAddress(),
        cfg.lpWalletCode,
    ).calculateAddress();
}
