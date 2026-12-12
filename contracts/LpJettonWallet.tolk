import "@stdlib/gas-payments"
import "common/errors"
import "common/fees"
import "common/messages"
import "common/storage"

contract LpJettonWallet {
    author: "Teledex"
    version: "1.0.0"
    description: "Teledex LP jetton wallet (TEP-74), burn = liquidity withdrawal"
    incomingMessages: LpWalletMessage
    storage: LpWalletStorage
}

type LpWalletMessage = AskToTransfer | LpWithdrawViaJettonBurn | LpJettonTransferInternal

type BounceOpToHandle = LpJettonTransferInternal | LiquidityWithdrawViaBurnNotification

fun LpWalletStorage.load(): LpWalletStorage {
    return LpWalletStorage.fromCell(contract.getData());
}

fun LpWalletStorage.save(self) {
    contract.setData(self.toCell());
}

// Storage / gas estimations (same approach as the reference jetton)
const STORAGE_SIZE_MAX_WALLET_BITS = 1026
const STORAGE_SIZE_MAX_WALLET_CELLS = 3
const STORAGE_SIZE_INIT_STATE_WALLET_BITS = 812
const STORAGE_SIZE_INIT_STATE_WALLET_CELLS = 3
const MESSAGE_SIZE_BURN_NOTIFICATION_BITS = 754
const MESSAGE_SIZE_BURN_NOTIFICATION_CELLS = 1
const MIN_STORAGE_DURATION = 5 * 365 * 24 * 3600

// measured in tests/gas.test.tolk (in comments) + ~20%
const GAS_CONSUMPTION_JETTON_TRANSFER = 7500 // 6093
const GAS_CONSUMPTION_JETTON_RECEIVE = GAS_LP_WALLET_RECEIVE
const GAS_CONSUMPTION_BURN_REQUEST = GAS_LP_WALLET_BURN

fun calculateJettonWalletMinStorageFee(): coins {
    return calculateStorageFee(
        BASECHAIN,
        MIN_STORAGE_DURATION,
        STORAGE_SIZE_MAX_WALLET_BITS,
        STORAGE_SIZE_MAX_WALLET_CELLS,
    );
}

fun checkAmountIsEnoughToTransfer(msgValue: int, forwardTonAmount: int, fwdFee: int) {
    val fwdCount = forwardTonAmount != 0 ? 2 : 1;
    assert (
        msgValue >
        forwardTonAmount + fwdCount * fwdFee +
        calculateForwardFeeWithoutLumpPrice(
            BASECHAIN,
            STORAGE_SIZE_INIT_STATE_WALLET_BITS,
            STORAGE_SIZE_INIT_STATE_WALLET_CELLS,
        ) +
        calculateGasFee(BASECHAIN, GAS_CONSUMPTION_JETTON_TRANSFER) +
        calculateGasFee(BASECHAIN, GAS_CONSUMPTION_JETTON_RECEIVE) +
        calculateJettonWalletMinStorageFee()
    ) throw ERROR_NOT_ENOUGH_GAS;
}

fun onBouncedMessage(in: InMessageBounced) {
    in.bouncedBody.skipBouncedPrefix();

    val msg = lazy BounceOpToHandle.fromSlice(in.bouncedBody);
    val restoreAmount = match (msg) {
        LpJettonTransferInternal => msg.jettonAmount,
        LiquidityWithdrawViaBurnNotification => msg.jettonAmount,
    };

    var storage = lazy LpWalletStorage.load();
    storage.jettonBalance += restoreAmount;
    storage.save();
}

fun onInternalMessage(in: InMessage) {
    val msg = lazy LpWalletMessage.fromSlice(in.body);

    match (msg) {
        LpJettonTransferInternal => {
            var storage = lazy LpWalletStorage.load();
            if (in.senderAddress != storage.minterAddress) {
                assert (
                    in
                        .senderAddress
                        .isAddressOfLpJettonWallet(
                            msg.transferInitiator,
                            storage.minterAddress,
                            contract.getCode(),
                        )
                ) throw ERROR_NOT_VALID_WALLET;
            }
            storage.jettonBalance += msg.jettonAmount;
            storage.save();

            if (msg.forwardTonAmount != 0) {
                val notifyOwnerMsg = createMessage({
                    bounce: false,
                    dest: storage.ownerAddress,
                    value: msg.forwardTonAmount,
                    body: TransferNotificationForRecipient {
                        queryId: msg.queryId,
                        jettonAmount: msg.jettonAmount,
                        transferInitiator: msg.transferInitiator,
                        forwardPayload: msg.forwardPayload,
                    },
                });
                notifyOwnerMsg.send(
                    SEND_MODE_PAY_FEES_SEPARATELY | SEND_MODE_BOUNCE_ON_ACTION_FAIL,
                );
            }

            if (msg.sendExcessesTo != null) {
                val toLeaveOnBalance = contract.getOriginalBalance() - in.valueCoins +
                    contract.getStorageDuePayment();
                reserveGramsOnBalance(
                    max(toLeaveOnBalance, calculateJettonWalletMinStorageFee()),
                    RESERVE_MODE_AT_MOST,
                );

                val excessesMsg = createMessage({
                    bounce: false,
                    dest: msg.sendExcessesTo,
                    value: 0,
                    body: ReturnExcessesBack { queryId: msg.queryId },
                });
                // SAFETY: the reserve above keeps the original balance and the storage minimum, so only the excess of this message leaves the wallet
                excessesMsg.send(SEND_MODE_CARRY_ALL_BALANCE | SEND_MODE_IGNORE_ERRORS);
            }
        }
        AskToTransfer => {
            msg.forwardPayload.checkIsCorrectTlbEither();
            assert (msg.transferRecipient.getWorkchain() == BASECHAIN) throw ERROR_WRONG_WORKCHAIN;
            checkAmountIsEnoughToTransfer(
                in.valueCoins,
                msg.forwardTonAmount,
                in.originalForwardFee,
            );

            var storage = lazy LpWalletStorage.load();
            assert (in.senderAddress == storage.ownerAddress) throw ERROR_NOT_OWNER;
            assert (storage.jettonBalance >= msg.jettonAmount) throw ERROR_BALANCE_ERROR;
            storage.jettonBalance -= msg.jettonAmount;
            storage.save();

            val deployMsg = createMessage({
                bounce: true,
                dest: calcLpJettonWalletStateInit(
                    msg.transferRecipient,
                    storage.minterAddress,
                    contract.getCode(),
                ),
                value: 0,
                body: LpJettonTransferInternal {
                    queryId: msg.queryId,
                    jettonAmount: msg.jettonAmount,
                    transferInitiator: storage.ownerAddress,
                    sendExcessesTo: msg.sendExcessesTo,
                    forwardTonAmount: msg.forwardTonAmount,
                    sendAllTonsInNotifyFlag: false,
                    forwardPayload: msg.forwardPayload,
                },
            });
            deployMsg.send(
                SEND_MODE_CARRY_ALL_REMAINING_MESSAGE_VALUE | SEND_MODE_BOUNCE_ON_ACTION_FAIL,
            );
        }
        LpWithdrawViaJettonBurn => {
            assert (
                in.valueCoins >
                calculateForwardFee(
                    BASECHAIN,
                    MESSAGE_SIZE_BURN_NOTIFICATION_BITS,
                    MESSAGE_SIZE_BURN_NOTIFICATION_CELLS,
                ) +
                calculateGasFee(BASECHAIN, GAS_CONSUMPTION_BURN_REQUEST) +
                withdrawCost()
            ) throw ERROR_NOT_ENOUGH_GAS;

            var storage = lazy LpWalletStorage.load();
            assert (in.senderAddress == storage.ownerAddress) throw ERROR_NOT_OWNER;
            assert (storage.jettonBalance >= msg.jettonAmount) throw ERROR_BALANCE_ERROR;
            storage.jettonBalance -= msg.jettonAmount;
            storage.save();

            // the pool checks the value for two payouts; if it rejects, the burn bounces back
            val notifyMinterMsg = createMessage({
                bounce: true,
                dest: storage.minterAddress,
                value: 0,
                body: LiquidityWithdrawViaBurnNotification {
                    queryId: msg.queryId,
                    jettonAmount: msg.jettonAmount,
                    burnInitiator: storage.ownerAddress,
                    sendExcessesTo: msg.sendExcessesTo,
                    parameters: msg.parameters,
                },
            });
            notifyMinterMsg.send(
                SEND_MODE_CARRY_ALL_REMAINING_MESSAGE_VALUE | SEND_MODE_BOUNCE_ON_ACTION_FAIL,
            );
        }
        else => throw ERROR_WRONG_OP,
    }
}

struct LpWalletDataReply {
    jettonBalance: coins
    ownerAddress: address
    minterAddress: address
    jettonWalletCode: cell
}

get fun get_wallet_data(): LpWalletDataReply {
    val storage = lazy LpWalletStorage.load();
    return {
        jettonBalance: storage.jettonBalance,
        ownerAddress: storage.ownerAddress,
        minterAddress: storage.minterAddress,
        jettonWalletCode: contract.getCode(),
    };
}
