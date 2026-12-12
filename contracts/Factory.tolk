import "@stdlib/gas-payments"
import "common/config"
import "common/errors"
import "common/fees"
import "common/math"
import "common/messages"
import "common/storage"

contract Factory {
    author: "Teledex"
    version: "1.0.0"
    description: "Teledex factory: address registry, vault deployer and protocol admin"
    incomingMessages: FactoryMessage
    storage: FactoryStorage
}

struct VaultCodes {
    jettonVaultCode: cell
    tonVaultCode: cell
}

struct FactoryCodes {
    ammPoolCode: cell
    liquidityDepositCode: cell
    lpWalletCode: cell
    vaultCodes: Cell<VaultCodes>
}

struct FactoryStorage {
    owner: address
    pendingOwner: address?
    codes: Cell<FactoryCodes>
}

type FactoryMessage =
    | DeployJettonVault
    | DeployTonVault
    | FactoryCollectFees
    | FactorySetPoolFee
    | ChangeFactoryOwner
    | ClaimFactoryOwnership
    | TopUpTons

fun FactoryStorage.load(): FactoryStorage {
    return FactoryStorage.fromCell(contract.getData());
}

fun FactoryStorage.save(self) {
    contract.setData(self.toCell());
}

// The config cell every protocol contract carries. Must be built identically everywhere.
fun FactoryStorage.dexConfig(self): Cell<DexConfig> {
    val codes = self.codes.load();
    return DexConfig {
        factory: contract.getAddress(),
        ammPoolCode: codes.ammPoolCode,
        liquidityDepositCode: codes.liquidityDepositCode,
        lpWalletCode: codes.lpWalletCode,
    }.toCell();
}

fun FactoryStorage.vaultCodes(self): VaultCodes {
    return self.codes.load().vaultCodes.load();
}

fun onInternalMessage(in: InMessage) {
    val msg = lazy FactoryMessage.fromSlice(in.body);

    match (msg) {
        DeployJettonVault => {
            // anyone can deploy a vault for any jetton; it initializes itself via TEP-89
            val storage = FactoryStorage.load();
            val deployMsg = createMessage({
                bounce: false,
                dest: calcJettonVaultStateInit(
                    msg.jettonMaster,
                    storage.dexConfig(),
                    storage.vaultCodes().jettonVaultCode,
                ),
                value: 0,
                body: InitJettonVault { queryId: msg.queryId },
            });
            deployMsg.send(SEND_MODE_CARRY_ALL_REMAINING_MESSAGE_VALUE);
        }
        DeployTonVault => {
            val storage = FactoryStorage.load();
            val deployMsg = createMessage({
                bounce: false,
                dest: calcTonVaultStateInit(storage.dexConfig(), storage.vaultCodes().tonVaultCode),
                value: 0,
            });
            deployMsg.send(SEND_MODE_CARRY_ALL_REMAINING_MESSAGE_VALUE);
        }
        FactoryCollectFees => {
            val storage = lazy FactoryStorage.load();
            assert (in.senderAddress == storage.owner) throw NOT_FACTORY_OWNER;
            val collectMsg = createMessage({
                bounce: false,
                dest: msg.pool,
                value: 0,
                body: CollectProtocolFees {
                    queryId: msg.queryId,
                    receiver: msg.receiver,
                },
            });
            collectMsg.send(SEND_MODE_CARRY_ALL_REMAINING_MESSAGE_VALUE);
        }
        FactorySetPoolFee => {
            val storage = lazy FactoryStorage.load();
            assert (in.senderAddress == storage.owner) throw NOT_FACTORY_OWNER;
            val setFeeMsg = createMessage({
                bounce: false,
                dest: msg.pool,
                value: 0,
                body: SetProtocolFee {
                    queryId: msg.queryId,
                    newProtocolFeeBps: msg.newProtocolFeeBps,
                },
            });
            setFeeMsg.send(SEND_MODE_CARRY_ALL_REMAINING_MESSAGE_VALUE);
        }
        ChangeFactoryOwner => {
            var storage = lazy FactoryStorage.load();
            assert (in.senderAddress == storage.owner) throw NOT_FACTORY_OWNER;
            storage.pendingOwner = msg.newOwner;
            storage.save();
        }
        ClaimFactoryOwnership => {
            var storage = lazy FactoryStorage.load();
            assert (
                storage.pendingOwner != null && in.senderAddress == storage.pendingOwner
            ) throw NOT_PENDING_OWNER;
            storage.owner = storage.pendingOwner;
            storage.pendingOwner = null;
            storage.save();
        }
        TopUpTons => {}
        else => {
            assert (in.body.isEmpty()) throw ERROR_WRONG_OP;
        }
    }
}

// ---------------------------------------------------------------------------
// Get-methods: everything a client needs to build swaps
// ---------------------------------------------------------------------------

get fun owner(): address {
    return FactoryStorage.load().owner;
}

get fun pendingOwner(): address? {
    return FactoryStorage.load().pendingOwner;
}

get fun dexConfig(): cell {
    return FactoryStorage.load().dexConfig() as cell;
}

get fun tonVaultAddress(): address {
    val storage = FactoryStorage.load();
    return calcTonVaultStateInit(
        storage.dexConfig(),
        storage.vaultCodes().tonVaultCode,
    ).calculateAddress();
}

get fun jettonVaultAddress(jettonMaster: address): address {
    val storage = FactoryStorage.load();
    return calcJettonVaultStateInit(
        jettonMaster,
        storage.dexConfig(),
        storage.vaultCodes().jettonVaultCode,
    ).calculateAddress();
}

// vaults may be passed in any order
get fun poolAddress(firstVault: address, secondVault: address): address {
    val storage = FactoryStorage.load();
    val sorted = sortAddresses(firstVault, secondVault);
    return calcAmmPoolStateInit(
        sorted.lower,
        sorted.higher,
        storage.dexConfig(),
    ).calculateAddress();
}

get fun liquidityDepositAddress(
    firstVault: address,
    secondVault: address,
    firstAmount: coins,
    secondAmount: coins,
    lpTokensReceiver: address,
    contractId: uint64,
): address {
    val storage = FactoryStorage.load();
    val sorted = sortAddressesAndAmounts(firstVault, secondVault, firstAmount, secondAmount);
    return calcLiquidityDepositStateInit(
        sorted.lower,
        sorted.higher,
        sorted.lowerAmount,
        sorted.higherAmount,
        (lpTokensReceiver, contractId),
        storage.dexConfig(),
    ).calculateAddress();
}

// ---------------------------------------------------------------------------
// Minimal values a client must attach (computed from the current gas config).
// Unused value is always returned to the receiver.
// ---------------------------------------------------------------------------

// TON swap: attach `amount + swapFeeValue(hops, exactOut)` to SwapRequestTon.
// Jetton swap: use it as `forward_ton_amount` of the jetton transfer.
get fun swapFeeValue(hops: int, exactOut: bool): coins {
    return calculateGasFee(BASECHAIN, GAS_VAULT_SWAP_REQUEST) + swapCost(hops, exactOut ? 2 : 1);
}

// One liquidity part: TON part attaches `amountIn + value`, jetton part uses it as
// `forward_ton_amount`.
get fun liquidityPartFeeValue(): coins {
    return calculateGasFee(BASECHAIN, GAS_VAULT_LP_PART) + liquidityPartCost();
}

// LP burn (LpWithdrawViaJettonBurn): the message value must be above this.
get fun withdrawFeeValue(): coins {
    return withdrawCost() + calculateGasFee(BASECHAIN, GAS_LP_WALLET_BURN) + protocolFwdFee();
}
