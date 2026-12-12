import "@stdlib/gas-payments"
import "common/errors"
import "common/fees"
import "common/math"
import "common/messages"
import "common/storage"
import "common/vault-utils"

contract TonVault {
    author: "Teledex"
    version: "1.0.0"
    description: "Teledex TON vault: holds native coins for all pools"
    incomingMessages: TonVaultMessage
    storage: TonVaultStorage
}

type TonVaultMessage =
    | PayoutFromPool
    | SwapRequestTon
    | AddLiquidityPartTon
    | JettonNotifyToVault

fun TonVaultStorage.load(): TonVaultStorage {
    return TonVaultStorage.fromCell(contract.getData());
}

fun onInternalMessage(in: InMessage) {
    val msg = lazy TonVaultMessage.fromSlice(in.body);

    match (msg) {
        PayoutFromPool => {
            val storage = lazy TonVaultStorage.load();
            val sorted = sortAddresses(contract.getAddress(), msg.otherVault);
            assert (
                in.senderAddress.isAddressOfAmmPool(sorted.lower, sorted.higher, storage.config)
            ) throw SENDER_SHOULD_BE_AMM_POOL;

            val payoutMsg = createMessage({
                body: PayoutFromTonVault { body: msg.payloadToForward },
                bounce: false,
                dest: msg.receiver,
                value: msg.amount,
            });
            payoutMsg.send(SEND_MODE_CARRY_ALL_REMAINING_MESSAGE_VALUE);
        }
        SwapRequestTon => {
            val action = msg.action.load();
            val receiver = action.receiver != null ? action.receiver : in.senderAddress;

            assert (
                receiver.isOnBasechain() && action.pool.isOnBasechain()
            ) throw ADDRESS_NOT_ON_BASECHAIN;
            assert (msg.amount > 0) throw NOT_ENOUGH_VALUE_FOR_FEES;

            val required = msg.amount + calculateGasFee(BASECHAIN, GAS_VAULT_SWAP_REQUEST) +
                swapCost(action.swap.getNumberOfHops(), action.swap.getNumberOfPayouts());
            // a throw here bounces the whole value back to the sender
            assert (in.valueCoins >= required) throw NOT_ENOUGH_VALUE_FOR_FEES;

            // keep the swapped amount in the vault, forward the rest for fees
            reserveGramsOnBalance(
                msg.amount,
                RESERVE_MODE_EXACT_AMOUNT | RESERVE_MODE_INCREASE_BY_ORIGINAL_BALANCE |
                    RESERVE_MODE_BOUNCE_ON_ACTION_FAIL,
            );

            val swapInMsg = createMessage({
                body: SwapIn {
                    amount: msg.amount,
                    receiver,
                    swap: action.swap.toCell(),
                    multihopInfo: null,
                },
                bounce: false,
                dest: action.pool,
                value: 0,
            });
            // SAFETY: the reserve above keeps the original balance plus the swapped amount, only the fee value of this message is forwarded
            swapInMsg.send(SEND_MODE_CARRY_ALL_BALANCE | SEND_MODE_BOUNCE_ON_ACTION_FAIL);
        }
        AddLiquidityPartTon => {
            val lpTokensReceiver = msg.lpTokensReceiver != null
                ? msg.lpTokensReceiver
                : in.senderAddress;
            assert (lpTokensReceiver.isOnBasechain()) throw ADDRESS_NOT_ON_BASECHAIN;
            assert (msg.amountIn > 0) throw BAD_LIQUIDITY_AMOUNT;

            val required = msg.amountIn + calculateGasFee(BASECHAIN, GAS_VAULT_LP_PART) +
                liquidityPartCost();
            assert (in.valueCoins >= required) throw NOT_ENOUGH_VALUE_FOR_FEES;

            reserveGramsOnBalance(
                msg.amountIn,
                RESERVE_MODE_EXACT_AMOUNT | RESERVE_MODE_INCREASE_BY_ORIGINAL_BALANCE |
                    RESERVE_MODE_BOUNCE_ON_ACTION_FAIL,
            );

            val storage = lazy TonVaultStorage.load();
            sendLiquidityPart(
                msg.destination,
                msg.amountIn,
                msg.additionalParams,
                lpTokensReceiver,
                storage.config,
                SEND_MODE_CARRY_ALL_BALANCE | SEND_MODE_BOUNCE_ON_ACTION_FAIL,
            );
        }
        JettonNotifyToVault => {
            // jettons sent to the TON vault by mistake: send them back
            refundJettons(in.senderAddress, msg.queryId, msg.jettonAmount, msg.transferInitiator);
            commitContractDataAndActions();
            throw JETTONS_SENT_TO_TON_VAULT;
        }
        else => {
            assert (in.body.isEmpty()) throw ERROR_WRONG_OP;
        }
    }
}
