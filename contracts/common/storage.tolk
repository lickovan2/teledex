import "config"
import "messages"

// ---------------------------------------------------------------------------
// AMM pool
// ---------------------------------------------------------------------------

struct PoolFees {
    // protocol share of every swap input, in FEE_PRECISION units (<= DEFAULT_PROTOCOL_FEE_BPS)
    protocolFeeBps: uint16
    // accumulated protocol fees, held by the vaults but excluded from reserves
    lowerProtocolFee: coins
    higherProtocolFee: coins
}

struct AmmPoolStorage {
    lowerVault: address
    higherVault: address
    lowerSideReserve: coins
    higherSideReserve: coins
    // LP jetton total supply
    totalSupply: coins
    fees: Cell<PoolFees>
    config: Cell<DexConfig>
}

fun AmmPoolStorage.load(): AmmPoolStorage {
    return AmmPoolStorage.fromCell(contract.getData());
}

fun AmmPoolStorage.save(self) {
    contract.setData(self.toCell());
}

fun AmmPoolStorage.isAddressOneOfTheVaults(self, addr: address): bool {
    return self.lowerVault == addr || self.higherVault == addr;
}

fun calcAmmPoolStateInit(
    lowerVault: address,
    higherVault: address,
    config: Cell<DexConfig>,
): AutoDeployAddress {
    val cfg = lazy config.load();
    return {
        workchain: BASECHAIN,
        stateInit: {
            code: cfg.ammPoolCode,
            data: AmmPoolStorage {
                lowerVault,
                higherVault,
                lowerSideReserve: 0,
                higherSideReserve: 0,
                totalSupply: 0,
                fees: PoolFees {
                    protocolFeeBps: DEFAULT_PROTOCOL_FEE_BPS,
                    lowerProtocolFee: 0,
                    higherProtocolFee: 0,
                }.toCell(),
                config,
            }.toCell(),
        },
    };
}

fun address.isAddressOfAmmPool(
    self,
    lowerVault: address,
    higherVault: address,
    config: Cell<DexConfig>,
): bool {
    return self == calcAmmPoolStateInit(lowerVault, higherVault, config).calculateAddress();
}

// ---------------------------------------------------------------------------
// Liquidity deposit
// ---------------------------------------------------------------------------

struct LiquidityDepositStorage {
    lowerVault: address
    higherVault: address
    lowerAmount: coins
    higherAmount: coins
    extra: Cell<LiquidityDepositExtraFields>
    config: Cell<DexConfig>
    isLowerSideFilled: bool
    isHigherSideFilled: bool
    lowerAdditionalParams: Cell<LpAdditionalParams>?
    higherAdditionalParams: Cell<LpAdditionalParams>?
}

type EitherLpExtraFields = Cell<LiquidityDepositExtraFields> | (address, uint64)

fun calcLiquidityDepositStateInit(
    lowerVault: address,
    higherVault: address,
    lowerAmount: coins,
    higherAmount: coins,
    lpExtraFields: EitherLpExtraFields,
    config: Cell<DexConfig>,
): AutoDeployAddress {
    val extra = match (lpExtraFields) {
        Cell<LiquidityDepositExtraFields> => lpExtraFields,
        (address, uint64) => LiquidityDepositExtraFields {
            lpTokensReceiver: lpExtraFields.0,
            contractId: lpExtraFields.1,
        }.toCell(),
    };
    val cfg = lazy config.load();

    return {
        workchain: BASECHAIN,
        stateInit: {
            code: cfg.liquidityDepositCode,
            data: LiquidityDepositStorage {
                lowerVault,
                higherVault,
                lowerAmount,
                higherAmount,
                extra,
                config,
                isLowerSideFilled: false,
                isHigherSideFilled: false,
                lowerAdditionalParams: null,
                higherAdditionalParams: null,
            }.toCell(),
        },
    };
}

fun address.isAddressOfLiquidityDeposit(
    self,
    lowerVault: address,
    higherVault: address,
    lowerAmount: coins,
    higherAmount: coins,
    lpExtraFields: EitherLpExtraFields,
    config: Cell<DexConfig>,
): bool {
    return self ==
        calcLiquidityDepositStateInit(
            lowerVault,
            higherVault,
            lowerAmount,
            higherAmount,
            lpExtraFields,
            config,
        ).calculateAddress();
}

// ---------------------------------------------------------------------------
// LP jetton wallet (sharded: wallet lives in the owner's shard)
// ---------------------------------------------------------------------------

const LP_SHARD_DEPTH = 8

struct LpWalletStorage {
    jettonBalance: coins
    ownerAddress: address
    minterAddress: address
}

fun calcLpJettonWalletStateInit(
    ownerAddress: address,
    minterAddress: address,
    lpWalletCode: cell,
): AutoDeployAddress {
    return {
        workchain: BASECHAIN,
        stateInit: {
            code: lpWalletCode,
            data: LpWalletStorage {
                jettonBalance: 0,
                ownerAddress,
                minterAddress,
            }.toCell(),
        },
        toShard: { fixedPrefixLength: LP_SHARD_DEPTH, closeTo: ownerAddress },
    };
}

fun address.isAddressOfLpJettonWallet(
    self,
    ownerAddress: address,
    minterAddress: address,
    lpWalletCode: cell,
): bool {
    return self ==
        calcLpJettonWalletStateInit(ownerAddress, minterAddress, lpWalletCode).calculateAddress();
}

// ---------------------------------------------------------------------------
// Vaults
// ---------------------------------------------------------------------------

struct JettonVaultStorage {
    jettonMaster: address
    // discovered via TEP-89; null until initialized
    jettonWallet: address?
    config: Cell<DexConfig>
}

struct TonVaultStorage {
    config: Cell<DexConfig>
}

fun calcJettonVaultStateInit(
    jettonMaster: address,
    config: Cell<DexConfig>,
    jettonVaultCode: cell,
): AutoDeployAddress {
    return {
        workchain: BASECHAIN,
        stateInit: {
            code: jettonVaultCode,
            data: JettonVaultStorage {
                jettonMaster,
                jettonWallet: null,
                config,
            }.toCell(),
        },
    };
}

fun calcTonVaultStateInit(config: Cell<DexConfig>, tonVaultCode: cell): AutoDeployAddress {
    return {
        workchain: BASECHAIN,
        stateInit: { code: tonVaultCode, data: TonVaultStorage { config }.toCell() },
    };
}
