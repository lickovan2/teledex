import "common/errors"
import "common/math"
import "common/messages"
import "common/storage"

contract LiquidityDeposit {
    author: "Teledex"
    version: "1.0.0"
    description: "Teledex one-shot liquidity deposit: collects both sides, then mints LP"
    incomingMessages: LiquidityDepositMessage
    storage: LiquidityDepositStorage
}

type LiquidityDepositMessage = PartHasBeenDeposited | CancelLiquidityDeposit

fun LiquidityDepositStorage.load(): LiquidityDepositStorage {
    return LiquidityDepositStorage.fromCell(contract.getData());
}

fun LiquidityDepositStorage.save(self) {
    contract.setData(self.toCell());
}

// Ask the pool to pay back deposited parts through the vaults
fun sendRefund(storage: LiquidityDepositStorage, sides: RefundSides, sendMode: int) {
    val refundMsg = createMessage({
        body: RefundLiquidityPart {
            lowerAmount: storage.lowerAmount,
            higherAmount: storage.higherAmount,
            extra: storage.extra,
            sides: sides.toCell(),
        },
        bounce: false,
        dest: calcAmmPoolStateInit(storage.lowerVault, storage.higherVault, storage.config),
        value: 0,
    });
    refundMsg.send(sendMode);
}

fun payloadOnFailure(params: Cell<LpAdditionalParams>?): cell? {
    if (params == null) {
        return null;
    }
    return params.load().payloadOnFailure;
}

fun onInternalMessage(in: InMessage) {
    val msg = lazy LiquidityDepositMessage.fromSlice(in.body);

    match (msg) {
        PartHasBeenDeposited => {
            var storage = LiquidityDepositStorage.load();
            assert (storage.lowerVault != storage.higherVault) throw VAULTS_MUST_BE_DIFFERENT;

            val isLower = in.senderAddress == storage.lowerVault;
            val isHigher = in.senderAddress == storage.higherVault;
            assert (isLower || isHigher) throw MSG_NOT_FROM_VAULTS;

            val expectedAmount = isLower ? storage.lowerAmount : storage.higherAmount;
            val alreadyFilled = isLower ? storage.isLowerSideFilled : storage.isHigherSideFilled;

            // vaults derive our address from the amounts, so a mismatch is impossible
            assert (msg.amount == expectedAmount) throw INCORRECT_LIQUIDITY_DEPOSIT_AMOUNT;

            // a duplicate part is refunded right away
            if (alreadyFilled) {
                val failurePayload = msg.additionalParams.load().payloadOnFailure;
                sendRefund(
                    storage,
                    {
                        refundLower: isLower,
                        refundHigher: isHigher,
                        lowerPayload: failurePayload,
                        higherPayload: failurePayload,
                    },
                    SEND_MODE_CARRY_ALL_REMAINING_MESSAGE_VALUE,
                );
                return;
            }

            if (isLower) {
                storage.lowerAdditionalParams = msg.additionalParams;
                storage.isLowerSideFilled = true;
            } else {
                storage.higherAdditionalParams = msg.additionalParams;
                storage.isHigherSideFilled = true;
            }

            if (storage.isLowerSideFilled && storage.isHigherSideFilled) {
                val sorted = sortAddresses(storage.lowerVault, storage.higherVault);
                assert (sorted.lower == storage.lowerVault) throw VAULTS_MUST_BE_SORTED;

                val notifyPoolMsg = createMessage({
                    body: NotifyPoolAboutLiquidityDeposit {
                        lowerAmount: storage.lowerAmount,
                        higherAmount: storage.higherAmount,
                        extra: storage.extra,
                        lowerAdditionalParams: storage.lowerAdditionalParams!,
                        higherAdditionalParams: storage.higherAdditionalParams!,
                    },
                    bounce: false,
                    dest: calcAmmPoolStateInit(
                        storage.lowerVault,
                        storage.higherVault,
                        storage.config,
                    ),
                    value: 0,
                });
                // this contract is not needed anymore
                // SAFETY: the deposit contract holds only the fee value of its two parts; it is single-use and is destroyed once the pool is notified
                notifyPoolMsg.send(SEND_MODE_CARRY_ALL_BALANCE | SEND_MODE_DESTROY);
                return;
            }

            storage.save();
        }
        CancelLiquidityDeposit => {
            val storage = LiquidityDepositStorage.load();
            assert (
                storage.isLowerSideFilled || storage.isHigherSideFilled
            ) throw NOTHING_TO_CANCEL;

            val extra = storage.extra.load();
            var timeout: uint32 = 0;
            if (storage.lowerAdditionalParams != null) {
                timeout = max(timeout, storage.lowerAdditionalParams.load().lpTimeout);
            }
            if (storage.higherAdditionalParams != null) {
                timeout = max(timeout, storage.higherAdditionalParams.load().lpTimeout);
            }
            // the LP receiver can cancel any time, anyone else only after the deadline
            assert (
                in.senderAddress == extra.lpTokensReceiver || timeout.isTimeoutExceeded()
            ) throw CANCEL_NOT_ALLOWED;

            sendRefund(
                storage,
                {
                    refundLower: storage.isLowerSideFilled,
                    refundHigher: storage.isHigherSideFilled,
                    lowerPayload: payloadOnFailure(storage.lowerAdditionalParams),
                    higherPayload: payloadOnFailure(storage.higherAdditionalParams),
                },
                SEND_MODE_CARRY_ALL_BALANCE | SEND_MODE_DESTROY,
            );
        }
        else => {
            assert (in.body.isEmpty()) throw ERROR_WRONG_OP;
        }
    }
}

get fun storage(): LiquidityDepositStorage {
    return LiquidityDepositStorage.load();
}

struct LiquidityDepositStatus {
    isLowerSideFilled: bool
    isHigherSideFilled: bool
}

get fun status(): LiquidityDepositStatus {
    val storage = LiquidityDepositStorage.load();
    return {
        isLowerSideFilled: storage.isLowerSideFilled,
        isHigherSideFilled: storage.isHigherSideFilled,
    };
}
