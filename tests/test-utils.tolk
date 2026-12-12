import "@acton/build"
import "@acton/emulation/network"
import "@acton/emulation/testing"
import "@acton/testing/expect"
import "@contracts/Factory"
import "@wrappers/AmmPool.gen"
import "@wrappers/Factory.gen"
import "@wrappers/JettonVault.gen"
import "@wrappers/LpJettonWallet.gen"
import "@wrappers/TonVault.gen"
import "@contracts/common/config"
import "@contracts/common/messages"

const TEST_NOW = 1700000000

// generous values; gas.test.tolk measures the real minimum
const SWAP_FORWARD_TON = grams("0.3")
const JETTON_TRANSFER_EXTRA = grams("0.1")
const LP_FORWARD_TON = grams("0.5")

// ---------------------------------------------------------------------------
// Reference jetton (contracts/test-jetton) driven by raw messages, so that its
// type names never clash with Teledex types inside one test file.
// ---------------------------------------------------------------------------

struct TjMinterStorage {
    totalSupply: coins
    adminAddress: address?
    nextAdminAddress: address?
    metadata: cell
}

struct (0x178d4519) TjInternalTransfer {
    queryId: uint64
    jettonAmount: coins
    transferInitiator: address?
    sendExcessesTo: address?
    forwardTonAmount: coins
    forwardPayload: RemainingBitsAndRefs
}

struct (0x642b7d07) TjMint {
    queryId: uint64
    mintRecipient: address
    tonAmount: coins
    internalTransferMsg: Cell<TjInternalTransfer>
}

struct TjWalletData {
    jettonBalance: coins
    ownerAddress: address
    minterAddress: address
    jettonWalletCode: cell
}

fun deployTestJetton(admin: Treasury, name: string): address {
    val metadata = beginCell().storeUint(1, 8).storeString(name).endCell();
    val stateInit = ContractState {
        code: build("JettonMinter"),
        data: TjMinterStorage {
            totalSupply: 0,
            adminAddress: admin.address,
            nextAdminAddress: null,
            metadata,
        }.toCell(),
    };
    val minter = AutoDeployAddress {
        workchain: BASECHAIN,
        stateInit,
    }.calculateAddress();
    net.registerAddress(minter, name);
    val res = net.send(
        admin.address,
        createMessage({ bounce: false, value: grams("1"), dest: {
                workchain: BASECHAIN,
                stateInit,
            }, body: TopUpTons {} }),
    );
    expect(res).toHaveSuccessfulDeploy({ to: minter });
    return minter;
}

fun jettonWalletOf(minter: address, owner: address): address {
    return net.runGetMethod(minter, "get_wallet_address", [owner]);
}

fun jettonBalance(minter: address, owner: address): coins {
    val wallet = jettonWalletOf(minter, owner);
    if (!testing.isDeployed(wallet)) {
        return 0;
    }
    val data = net.runGetMethod<TjWalletData>(wallet, "get_wallet_data");
    return data.jettonBalance;
}

fun mintTestJetton(minter: address, admin: Treasury, to: address, amount: coins) {
    val res = net.send(
        admin.address,
        createMessage({
            bounce: false,
            value: grams("0.5"),
            dest: minter,
            body: TjMint {
                queryId: 0,
                mintRecipient: to,
                tonAmount: grams("0.2"),
                internalTransferMsg: TjInternalTransfer {
                    queryId: 0,
                    jettonAmount: amount,
                    transferInitiator: null,
                    sendExcessesTo: admin.address,
                    forwardTonAmount: 0,
                    forwardPayload: createSliceWithOneZeroBit(),
                }.toCell(),
            },
        }),
    );
    expect(res).toHaveAllSuccessfulTxs();
}

// jetton transfer from `from` to `to` with a forward payload (stored in a ref)
fun sendJettons(
    minter: address,
    from: Treasury,
    to: address,
    amount: coins,
    forwardTonAmount: coins,
    forwardPayloadRef: cell?,
    value: coins = 0,
): SendResultList {
    val payload = forwardPayloadRef == null
        ? createSliceWithOneZeroBit()
        : beginCell().storeBool(true).storeRef(forwardPayloadRef).endCell().beginParse();
    return net.send(
        from.address,
        createMessage({
            bounce: true,
            value: value != 0 ? value : forwardTonAmount + JETTON_TRANSFER_EXTRA,
            dest: jettonWalletOf(minter, from.address),
            body: AskToTransfer {
                queryId: 0,
                jettonAmount: amount,
                transferRecipient: to,
                sendExcessesTo: from.address,
                customPayload: null,
                forwardTonAmount,
                forwardPayload: payload,
            },
        }),
    );
}

// same, but the vault payload is stored inline in the forward payload
fun sendJettonsInlinePayload(
    minter: address,
    from: Treasury,
    to: address,
    amount: coins,
    forwardTonAmount: coins,
    inlinePayload: builder,
): SendResultList {
    val payload = beginCell().storeBool(false).storeBuilder(inlinePayload).endCell().beginParse();
    return net.send(
        from.address,
        createMessage({
            bounce: true,
            value: forwardTonAmount + JETTON_TRANSFER_EXTRA,
            dest: jettonWalletOf(minter, from.address),
            body: AskToTransfer {
                queryId: 0,
                jettonAmount: amount,
                transferRecipient: to,
                // no excess receiver: an inline action does not fit next to two full addresses
                sendExcessesTo: null,
                customPayload: null,
                forwardTonAmount,
                forwardPayload: payload,
            },
        }),
    );
}

// ---------------------------------------------------------------------------
// Teledex fixture
// ---------------------------------------------------------------------------

struct Dex {
    owner: Treasury
    factory: Factory
    config: Cell<DexConfig>
    tonVault: TonVault
}

struct TestJetton {
    minter: address
    vault: JettonVault
}

fun deployDex(): Dex {
    testing.setNow(TEST_NOW);
    val owner = testing.treasury("dex-owner");

    val factory = Factory.fromStorage({
        owner: owner.address,
        pendingOwner: null,
        codes: FactoryCodes {
            ammPoolCode: build("AmmPool"),
            liquidityDepositCode: build("LiquidityDeposit"),
            lpWalletCode: build("LpJettonWallet"),
            vaultCodes: VaultCodes {
                jettonVaultCode: build("JettonVault"),
                tonVaultCode: build("TonVault"),
            }.toCell(),
        }.toCell(),
    });
    net.registerAddress(factory.address, "factory");
    net.registerCodeCell(build("AmmPool"), "pool");
    net.registerCodeCell(build("LiquidityDeposit"), "lp-deposit");
    net.registerCodeCell(build("LpJettonWallet"), "lp-wallet");
    net.registerCodeCell(build("JettonVault"), "jetton-vault");
    net.registerCodeCell(build("TonVault"), "ton-vault");

    val deployRes = factory.deploy(owner.address, { value: grams("1") });
    expect(deployRes).toHaveSuccessfulDeploy({ to: factory.address });

    val tonVault = TonVault.fromAddress(factory.tonVaultAddress());
    val tonVaultRes = factory.sendDeployTonVault(owner.address, 0, { value: grams("0.5") });
    expect(tonVaultRes).toHaveSuccessfulDeploy({ to: tonVault.address });

    val config = factory.dexConfig();
    return {
        owner,
        factory,
        config: config as Cell<DexConfig>,
        tonVault,
    };
}

fun Dex.addJetton(self, admin: Treasury, name: string): TestJetton {
    val minter = deployTestJetton(admin, name);
    val vault = JettonVault.fromAddress(self.factory.jettonVaultAddress(minter));
    val res = self.factory.sendDeployJettonVault(admin.address, 0, minter, { value: grams("0.3") });
    expect(res).toHaveSuccessfulDeploy({ to: vault.address });
    expect(vault.isInitialized()).toBeTrue();
    val info = vault.vaultInfo();
    expect(info.jettonWallet!).toEqual(jettonWalletOf(minter, vault.address));
    return { minter, vault };
}

fun Dex.pool(self, vaultA: address, vaultB: address): AmmPool {
    return AmmPool.fromAddress(self.factory.poolAddress(vaultA, vaultB));
}

fun AmmPool.lpWallet(self, owner: address): LpJettonWallet {
    return LpJettonWallet.fromAddress(self.getWalletAddress(owner));
}

fun lpBalance(pool: AmmPool, owner: address): coins {
    val wallet = pool.getWalletAddress(owner);
    if (!testing.isDeployed(wallet)) {
        return 0;
    }
    return LpJettonWallet.fromAddress(wallet).getWalletData().jettonBalance;
}

// reserve of the pool side that belongs to `vault`
fun AmmPool.reserveOf(self, vault: address): coins {
    val data = self.poolData();
    return data.lowerVault == vault ? data.lowerReserve : data.higherReserve;
}

fun AmmPool.protocolFeeOf(self, vault: address): coins {
    val data = self.poolData();
    return data.lowerVault == vault ? data.lowerProtocolFee : data.higherProtocolFee;
}

// ---------------------------------------------------------------------------
// Liquidity
// ---------------------------------------------------------------------------

fun lpParams(minAmount: coins = 0, timeout: uint32 = 0): LpAdditionalParams {
    return {
        minAmountToDeposit: minAmount,
        lpTimeout: timeout,
        payloadOnSuccess: null,
        payloadOnFailure: null,
    };
}

fun addLiquidityTonPart(
    dex: Dex,
    from: Treasury,
    tonAmount: coins,
    otherVault: address,
    otherAmount: coins,
    contractId: uint64,
    params: LpAdditionalParams? = null,
    value: coins = 0,
): SendResultList {
    return dex
        .tonVault
        .sendAddLiquidityPartTon(
            from.address,
            tonAmount,
            {
                otherVault,
                otherAmount,
                contractId,
            },
            params != null ? params : lpParams(),
            null,
            { value: value != 0 ? value : tonAmount + LP_FORWARD_TON, bounce: true },
        );
}

fun addLiquidityJettonPart(
    jetton: TestJetton,
    from: Treasury,
    amount: coins,
    otherVault: address,
    otherAmount: coins,
    contractId: uint64,
    params: LpAdditionalParams? = null,
    forwardTon: coins = LP_FORWARD_TON,
): SendResultList {
    val action = LpDepositPartAction {
        destination: {
            otherVault,
            otherAmount,
            contractId,
        },
        additionalParams: (params != null ? params : lpParams()).toCell(),
        lpTokensReceiver: null,
    };
    return sendJettons(
        jetton.minter,
        from,
        jetton.vault.address,
        amount,
        forwardTon,
        action.toCell(),
    );
}

// TON + jetton liquidity in one go
fun provideTonJetton(
    dex: Dex,
    jetton: TestJetton,
    from: Treasury,
    tonAmount: coins,
    jettonAmount: coins,
    contractId: uint64 = 1,
): SendResultList {
    addLiquidityTonPart(
        dex,
        from,
        tonAmount,
        jetton.vault.address,
        jettonAmount,
        contractId,
    );
    return addLiquidityJettonPart(
        jetton,
        from,
        jettonAmount,
        dex.tonVault.address,
        tonAmount,
        contractId,
    );
}

fun provideJettonJetton(
    a: TestJetton,
    b: TestJetton,
    from: Treasury,
    amountA: coins,
    amountB: coins,
    contractId: uint64 = 1,
): SendResultList {
    addLiquidityJettonPart(
        a,
        from,
        amountA,
        b.vault.address,
        amountB,
        contractId,
    );
    return addLiquidityJettonPart(
        b,
        from,
        amountB,
        a.vault.address,
        amountA,
        contractId,
    );
}

// ---------------------------------------------------------------------------
// Swaps
// ---------------------------------------------------------------------------

fun swapParams(timeout: uint32 = 0): SwapParameters {
    return {
        timeout,
        payloadOnSuccess: null,
        payloadOnFailure: null,
    };
}

fun exactIn(minAmountOut: coins, nextStep: Cell<SwapStep>? = null): SwapInfo {
    return ExactInSwap { minAmountOut, nextStep };
}

fun exactOut(exactOutAmount: coins, cashbackAddress: address? = null): SwapInfo {
    return ExactOutSwap { cashbackAddress, exactOutAmount };
}

fun swapTon(
    dex: Dex,
    from: Treasury,
    pool: address,
    amount: coins,
    swapInfo: SwapInfo,
    params: SwapParameters? = null,
    receiver: address? = null,
    value: coins = 0,
): SendResultList {
    return dex
        .tonVault
        .sendSwapRequestTon(
            from.address,
            amount,
            {
                pool,
                receiver,
                swap: { swapInfo, parameters: params != null ? params : swapParams() },
            },
            { value: value != 0 ? value : amount + SWAP_FORWARD_TON, bounce: true },
        );
}

fun swapJetton(
    jetton: TestJetton,
    from: Treasury,
    pool: address,
    amount: coins,
    swapInfo: SwapInfo,
    params: SwapParameters? = null,
    receiver: address? = null,
    forwardTon: coins = SWAP_FORWARD_TON,
): SendResultList {
    val action = SwapRequestAction {
        request: {
            pool,
            receiver,
            swap: { swapInfo, parameters: params != null ? params : swapParams() },
        },
    };
    return sendJettons(
        jetton.minter,
        from,
        jetton.vault.address,
        amount,
        forwardTon,
        action.toCell(),
    );
}

fun tonBalance(of: address): coins {
    return testing.getAccountBalance(of);
}
