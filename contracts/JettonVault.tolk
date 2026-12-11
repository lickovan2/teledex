import "@stdlib/gas-payments"
import "common/config"
import "common/errors"
import "common/fees"
import "common/math"
import "common/messages"
import "common/storage"
import "common/vault-utils"

contract JettonVault {
    author: "Teledex"
    version: "1.0.0"
    description: "Teledex jetton vault: holds one jetton for all pools"
    incomingMessages: AllowedMessagesForJettonVault
    storage: JettonVaultStorage
}

type AllowedMessagesForJettonVault =
    | JettonNotifyToVault
    | PayoutFromPool
    | InitJettonVault
    | ResponseWalletAddress

fun JettonVaultStorage.load(): JettonVaultStorage {
    return JettonVaultStorage.fromCell(contract.getData());
}

fun JettonVaultStorage.save(self) {
    contract.setData(self.toCell());
}

fun onInternalMessage(in: InMessage) {
    val msg = lazy AllowedMessagesForJettonVault.fromSlice(in.body);

    match (msg) {
        JettonNotifyToVault => {
            val storage = lazy JettonVaultStorage.load();

            // Not initialized yet, or a notification from a foreign wallet: send the jettons
            // back through the notifying wallet. A fake wallet only gets its own fake jettons.
            if (storage.jettonWallet == null) {
                refundJettons(
                    in.senderAddress,
                    msg.queryId,
                    msg.jettonAmount,
                    msg.transferInitiator,
                );
                commitContractDataAndActions();
                throw VAULT_NOT_INITIALIZED;
            }
            if (in.senderAddress != storage.jettonWallet) {
                refundJettons(
                    in.senderAddress,
                    msg.queryId,
                    msg.jettonAmount,
                    msg.transferInitiator,
                );
                commitContractDataAndActions();
                throw SENDER_IS_NOT_THE_VAULT_JETTON_WALLET;
            }

            var actionResult = INVALID_JETTON_VAULT_PAYLOAD;
            try {
                val action = msg.parseAction();
                actionResult = handleAction(
                    action,
                    msg.jettonAmount,
                    msg.transferInitiator,
                    in.valueCoins,
                    storage.config,
                );
            } catch {
                actionResult = INVALID_JETTON_VAULT_PAYLOAD;
            }

            if (actionResult != 0) {
                refundJettons(
                    in.senderAddress,
                    msg.queryId,
                    msg.jettonAmount,
                    msg.transferInitiator,
                );
                commitContractDataAndActions();
                throw actionResult;
            }
        }
        PayoutFromPool => {
            val storage = lazy JettonVaultStorage.load();
            val sorted = sortAddresses(contract.getAddress(), msg.otherVault);
            assert (
                in.senderAddress.isAddressOfAmmPool(sorted.lower, sorted.higher, storage.config)
            ) throw SENDER_SHOULD_BE_AMM_POOL;

            // a payload is delivered to the receiver via transfer notification;
            // all the remaining TON comes back to the receiver as excesses
            val payoutMsg = createMessage({
                body: AskToTransfer {
                    queryId: 0,
                    jettonAmount: msg.amount,
                    transferRecipient: msg.receiver,
                    sendExcessesTo: msg.receiver,
                    customPayload: null,
                    forwardTonAmount: msg.payloadToForward != null ? 1 : 0,
                    forwardPayload: beginCell()
                        .storeMaybeRef(msg.payloadToForward)
                        .endCell()
                        .beginParse(),
                },
                bounce: false,
                dest: storage.jettonWallet!,
                value: 0,
            });
            payoutMsg.send(SEND_MODE_CARRY_ALL_REMAINING_MESSAGE_VALUE);
        }
        InitJettonVault => {
            val storage = lazy JettonVaultStorage.load();
            if (storage.jettonWallet != null) {
                // already initialized: return the value
                val excessesMsg = createMessage({
                    bounce: false,
                    dest: in.senderAddress,
                    value: 0,
                    body: ReturnExcessesBack { queryId: msg.queryId },
                });
                excessesMsg.send(
                    SEND_MODE_CARRY_ALL_REMAINING_MESSAGE_VALUE | SEND_MODE_IGNORE_ERRORS,
                );
                return;
            }

            // TEP-89: ask the jetton master for our wallet address
            val discoveryMsg = createMessage({
                bounce: false,
                dest: storage.jettonMaster,
                value: 0,
                body: RequestWalletAddress {
                    queryId: msg.queryId,
                    ownerAddress: contract.getAddress(),
                    includeOwnerAddress: false,
                },
            });
            discoveryMsg.send(SEND_MODE_CARRY_ALL_REMAINING_MESSAGE_VALUE);
        }
        ResponseWalletAddress => {
            var storage = lazy JettonVaultStorage.load();
            assert (in.senderAddress == storage.jettonMaster) throw SENDER_IS_NOT_JETTON_MASTER;

            if (storage.jettonWallet == null && msg.jettonWalletAddress.isInternal()) {
                storage.jettonWallet = msg.jettonWalletAddress.castToInternal();
                storage.save();
            }
        }
        else => {
            assert (in.body.isEmpty()) throw ERROR_WRONG_OP;
        }
    }
}

// Returns 0 on success or an error code (the caller refunds the jettons)
fun handleAction(
    action: JettonVaultAction,
    jettonAmount: coins,
    transferInitiator: address,
    inValue: coins,
    config: Cell<DexConfig>,
): int {
    match (action) {
        SwapRequestAction => {
            val request = action.request;
            val receiver = request.receiver != null ? request.receiver : transferInitiator;

            if (!receiver.isOnBasechain() || !request.pool.isOnBasechain()) {
                return ADDRESS_NOT_ON_BASECHAIN;
            }

            val required = calculateGasFee(BASECHAIN, GAS_VAULT_SWAP_REQUEST) +
                swapCost(request.swap.getNumberOfHops(), request.swap.getNumberOfPayouts());
            if (inValue < required) {
                return GAS_LOW_FOR_ACTION;
            }

            val swapInMsg = createMessage({
                body: SwapIn {
                    amount: jettonAmount,
                    receiver,
                    swap: request.swap.toCell(),
                    multihopInfo: null,
                },
                bounce: false,
                dest: request.pool,
                value: 0,
            });
            swapInMsg.send(SEND_MODE_CARRY_ALL_REMAINING_MESSAGE_VALUE);
            return 0;
        }
        LpDepositPartAction => {
            val lpTokensReceiver = action.lpTokensReceiver != null
                ? action.lpTokensReceiver
                : transferInitiator;
            if (!lpTokensReceiver.isOnBasechain()) {
                return ADDRESS_NOT_ON_BASECHAIN;
            }

            val required = calculateGasFee(BASECHAIN, GAS_VAULT_LP_PART) + liquidityPartCost();
            if (inValue < required) {
                return GAS_LOW_FOR_ACTION;
            }

            sendLiquidityPart(
                action.destination,
                jettonAmount,
                action.additionalParams,
                lpTokensReceiver,
                config,
                SEND_MODE_CARRY_ALL_REMAINING_MESSAGE_VALUE,
            );
            return 0;
        }
    }
}

struct JettonVaultInfo {
    jettonMaster: address
    jettonWallet: address?
}

get fun vaultInfo(): JettonVaultInfo {
    val storage = JettonVaultStorage.load();
    return { jettonMaster: storage.jettonMaster, jettonWallet: storage.jettonWallet };
}

get fun isInitialized(): bool {
    val storage = JettonVaultStorage.load();
    return storage.jettonWallet != null;
}
