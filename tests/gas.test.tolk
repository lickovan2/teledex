import "@acton/io"
import "@acton/emulation/network"
import "@acton/emulation/testing"
import "@acton/testing/expect"
import "@wrappers/AmmPool.gen"
import "@wrappers/Factory.gen"
import "@wrappers/JettonVault.gen"
import "@wrappers/LpJettonWallet.gen"
import "@wrappers/TonVault.gen"
import "@contracts/common/errors"
import "@contracts/common/fees"
import "@contracts/common/messages"
import "test-utils"

// Measured worst cases of every protocol step must stay below the budgets in
// contracts/common/fees.tolk (and the LP wallet constants). Budgets carry ~20% headroom.

fun report(name: string, gas: int, budget: int) {
    println("gas {}: {} / budget {}", name, gas, budget);
    expect(gas).toBeLess(budget);
}

fun maxOf(a: int, b: int): int {
    return a > b ? a : b;
}

get fun `test gas of swap steps stays within budgets`() {
    val dex = deployDex();
    val admin = testing.treasury("admin");
    val user = testing.treasury("user");
    val receiver = testing.treasury("receiver");
    val a = dex.addJetton(admin, "JETA");
    val b = dex.addJetton(admin, "JETB");
    mintTestJetton(a.minter, admin, user.address, grams("1000000"));
    mintTestJetton(b.minter, admin, user.address, grams("1000000"));
    provideTonJetton(
        dex,
        a,
        user,
        grams("10"),
        grams("1000"),
        1,
    );
    provideJettonJetton(
        a,
        b,
        user,
        grams("1000"),
        grams("4000"),
        2,
    );
    val poolTonA = dex.pool(dex.tonVault.address, a.vault.address);
    val poolAb = dex.pool(a.vault.address, b.vault.address);
    val payload = beginCell()
        .storeUint(1, 32)
        .storeRef(beginCell().storeUint(2, 256).endCell())
        .endCell();
    val params: SwapParameters = {
        timeout: TEST_NOW + 100,
        payloadOnSuccess: payload,
        payloadOnFailure: payload,
    };

    var vaultReq = 0;
    var poolSwap = 0;
    var payout = 0;

    // TON -> A -> B, custom receiver and payloads (heaviest exactIn path)
    val next = SwapStep {
        pool: poolAb.address,
        minAmountOut: 0,
        nextStep: null,
    };
    val r1 = swapTon(
        dex,
        user,
        poolTonA.address,
        grams("1"),
        exactIn(0, next.toCell()),
        params,
        receiver.address,
        grams("2"),
    );
    vaultReq = maxOf(vaultReq, r1.getUsedGas<SwapRequestTon>({ to: dex.tonVault.address }));
    poolSwap = maxOf(poolSwap, r1.getUsedGas<SwapIn>({ to: poolTonA.address }));
    poolSwap = maxOf(poolSwap, r1.getUsedGas<SwapIn>({ to: poolAb.address }));
    payout = maxOf(payout, r1.getUsedGas<PayoutFromPool>({ to: b.vault.address }));

    // jetton -> TON
    val r2 = swapJetton(
        a,
        user,
        poolTonA.address,
        grams("10"),
        exactIn(0),
        params,
        receiver.address,
    );
    vaultReq = maxOf(vaultReq, r2.getUsedGas<JettonNotifyToVault>({ to: a.vault.address }));
    poolSwap = maxOf(poolSwap, r2.getUsedGas<SwapIn>({ to: poolTonA.address }));
    payout = maxOf(payout, r2.getUsedGas<PayoutFromPool>({ to: dex.tonVault.address }));

    // exactOut with cashback: two payouts
    val r3 = swapJetton(
        a,
        user,
        poolAb.address,
        grams("100"),
        exactOut(grams("10"), receiver.address),
        params,
    );
    poolSwap = maxOf(poolSwap, r3.getUsedGas<SwapIn>({ to: poolAb.address }));
    payout = maxOf(payout, r3.getUsedGas<PayoutFromPool>({ to: a.vault.address }));

    // failing swap (refund path) with payloadOnFailure
    val r4 = swapJetton(
        a,
        user,
        poolAb.address,
        grams("10"),
        exactIn(grams("1000000")),
        params,
    );
    poolSwap = maxOf(poolSwap, r4.getUsedGas<SwapIn>({ to: poolAb.address }));

    // failing multihop step
    val bad = SwapStep {
        pool: poolAb.address,
        minAmountOut: grams("1000000"),
        nextStep: null,
    };
    val r5 = swapTon(
        dex,
        user,
        poolTonA.address,
        grams("1"),
        exactIn(0, bad.toCell()),
        params,
        null,
        grams("2"),
    );
    poolSwap = maxOf(poolSwap, r5.getUsedGas<SwapIn>({ to: poolAb.address }));

    report("vault swap request", vaultReq, GAS_VAULT_SWAP_REQUEST);
    report("pool swap", poolSwap, GAS_POOL_SWAP);
    report("vault payout", payout, GAS_VAULT_PAYOUT);
}

get fun `test gas of liquidity steps stays within budgets`() {
    val dex = deployDex();
    val admin = testing.treasury("admin");
    val user = testing.treasury("user");
    val a = dex.addJetton(admin, "JETA");
    val b = dex.addJetton(admin, "JETB");
    mintTestJetton(a.minter, admin, user.address, grams("1000000"));
    mintTestJetton(b.minter, admin, user.address, grams("1000000"));
    val poolTonA = dex.pool(dex.tonVault.address, a.vault.address);

    var vaultPart = 0;
    var deposit = 0;
    var poolLiq = 0;
    var lpReceive = 0;

    // first deposit (pool deploy + LP wallet deploy)
    addLiquidityTonPart(
        dex,
        user,
        grams("10"),
        a.vault.address,
        grams("1000"),
        1,
    );
    val first = addLiquidityJettonPart(
        a,
        user,
        grams("1000"),
        dex.tonVault.address,
        grams("10"),
        1,
    );
    vaultPart = maxOf(vaultPart, first.getUsedGas<JettonNotifyToVault>({ to: a.vault.address }));
    deposit = maxOf(deposit, first.getUsedGas<PartHasBeenDeposited>({ from: a.vault.address }));
    poolLiq = maxOf(
        poolLiq,
        first.getUsedGas<NotifyPoolAboutLiquidityDeposit>({ to: poolTonA.address }),
    );
    lpReceive = maxOf(
        lpReceive,
        first.getUsedGas<LpJettonTransferInternal>({ from: poolTonA.address }),
    );

    // skewed second deposit (refund of the excess + mint)
    val ton2 = addLiquidityTonPart(
        dex,
        user,
        grams("1"),
        a.vault.address,
        grams("150"),
        2,
    );
    vaultPart = maxOf(
        vaultPart,
        ton2.getUsedGas<AddLiquidityPartTon>({ to: dex.tonVault.address }),
    );
    val second = addLiquidityJettonPart(
        a,
        user,
        grams("150"),
        dex.tonVault.address,
        grams("1"),
        2,
    );
    deposit = maxOf(deposit, second.getUsedGas<PartHasBeenDeposited>({ from: a.vault.address }));
    poolLiq = maxOf(
        poolLiq,
        second.getUsedGas<NotifyPoolAboutLiquidityDeposit>({ to: poolTonA.address }),
    );
    lpReceive = maxOf(
        lpReceive,
        second.getUsedGas<LpJettonTransferInternal>({ from: poolTonA.address }),
    );

    // jetton + jetton first deposit with slippage failure (refund both parts)
    addLiquidityJettonPart(
        a,
        user,
        grams("100"),
        b.vault.address,
        grams("100"),
        3,
        lpParams(grams("1000000")),
    );
    val failed = addLiquidityJettonPart(
        b,
        user,
        grams("100"),
        a.vault.address,
        grams("100"),
        3,
        lpParams(grams("1000000")),
    );
    deposit = maxOf(deposit, failed.getUsedGas<PartHasBeenDeposited>({ from: b.vault.address }));
    poolLiq = maxOf(poolLiq, failed.getUsedGas<NotifyPoolAboutLiquidityDeposit>({}));

    // withdraw through burn
    val lpWallet = poolTonA.lpWallet(user.address);
    val lp = lpBalance(poolTonA, user.address);
    val w = lpWallet.sendLpWithdrawViaJettonBurn(
        user.address,
        0,
        lp / 2,
        user.address,
        {
            lowerAmountMin: 0,
            higherAmountMin: 0,
            timeout: 0,
            receiver: user.address,
            liquidityWithdrawPayload: null,
        },
        { value: grams("0.5") },
    );
    val burn = w.getUsedGas<LpWithdrawViaJettonBurn>({ to: lpWallet.address });
    val withdraw = w.getUsedGas<LiquidityWithdrawViaBurnNotification>({ to: poolTonA.address });

    // LP transfer between users
    val friend = testing.treasury("friend");
    val t = lpWallet.sendAskToTransfer(
        user.address,
        0,
        lp / 4,
        friend.address,
        user.address,
        null,
        grams("0.01"),
        beginCell().storeBool(false).endCell().beginParse(),
        { value: grams("0.2") },
    );
    val lpTransfer = t.getUsedGas<AskToTransfer>({ to: lpWallet.address });
    lpReceive = maxOf(
        lpReceive,
        t.getUsedGas<LpJettonTransferInternal>({ from: lpWallet.address }),
    );

    report("vault lp part", vaultPart, GAS_VAULT_LP_PART);
    report("lp deposit", deposit, GAS_LP_DEPOSIT);
    report("pool liquidity", poolLiq, GAS_POOL_LIQUIDITY);
    report("lp wallet receive", lpReceive, GAS_LP_WALLET_RECEIVE);
    report("pool withdraw", withdraw, GAS_POOL_WITHDRAW);
    report("lp wallet burn", burn, GAS_LP_WALLET_BURN);
    report("lp wallet transfer", lpTransfer, 7500);
}

get fun `test fee collection gas stays within budget`() {
    val dex = deployDex();
    val admin = testing.treasury("admin");
    val user = testing.treasury("user");
    val a = dex.addJetton(admin, "JETA");
    mintTestJetton(a.minter, admin, user.address, grams("1000000"));
    provideTonJetton(
        dex,
        a,
        user,
        grams("10"),
        grams("1000"),
        1,
    );
    val pool = dex.pool(dex.tonVault.address, a.vault.address);
    swapTon(dex, user, pool.address, grams("1"), exactIn(0));
    swapJetton(a, user, pool.address, grams("10"), exactIn(0));
    val r = dex
        .factory
        .sendFactoryCollectFees(
            dex.owner.address,
            0,
            pool.address,
            admin.address,
            { value: grams("0.3") },
        );
    report(
        "pool collect fees",
        r.getUsedGas<CollectProtocolFees>({ to: pool.address }),
        GAS_POOL_WITHDRAW,
    );
}

// The factory fee getters are exact thresholds: they are enough, one nanogram less is not.
get fun `test factory fee getters are exact minimal values`() {
    val dex = deployDex();
    val admin = testing.treasury("admin");
    val user = testing.treasury("user");
    val a = dex.addJetton(admin, "JETA");
    val b = dex.addJetton(admin, "JETB");
    mintTestJetton(a.minter, admin, user.address, grams("1000000"));
    mintTestJetton(b.minter, admin, user.address, grams("1000000"));

    val lpFee = dex.factory.liquidityPartFeeValue();
    addLiquidityTonPart(
        dex,
        user,
        grams("10"),
        a.vault.address,
        grams("1000"),
        1,
        null,
        grams("10") + lpFee,
    );
    addLiquidityJettonPart(
        a,
        user,
        grams("1000"),
        dex.tonVault.address,
        grams("10"),
        1,
        null,
        lpFee,
    );
    val poolTonA = dex.pool(dex.tonVault.address, a.vault.address);
    expect(lpBalance(poolTonA, user.address)).toBeGreater(0);
    val lowLp = addLiquidityTonPart(
        dex,
        user,
        grams("1"),
        a.vault.address,
        grams("100"),
        2,
        null,
        grams("1") + lpFee - 1,
    );
    expect(lowLp).toHaveFailedTx({ to: dex.tonVault.address, exitCode: NOT_ENOUGH_VALUE_FOR_FEES });
    val lowLpJ = addLiquidityJettonPart(
        a,
        user,
        grams("100"),
        dex.tonVault.address,
        grams("1"),
        3,
        null,
        lpFee - 1,
    );
    expect(lowLpJ).toHaveTx({ to: a.vault.address, exitCode: GAS_LOW_FOR_ACTION });
    provideJettonJetton(
        a,
        b,
        user,
        grams("1000"),
        grams("4000"),
        4,
    );
    val poolAb = dex.pool(a.vault.address, b.vault.address);

    // TON swap, 1 hop
    val fee1 = dex.factory.swapFeeValue(1, false);
    val aBefore = jettonBalance(a.minter, user.address);
    swapTon(
        dex,
        user,
        poolTonA.address,
        grams("1"),
        exactIn(0),
        null,
        null,
        grams("1") + fee1,
    );
    expect(jettonBalance(a.minter, user.address)).toBeGreater(aBefore);
    val low = swapTon(
        dex,
        user,
        poolTonA.address,
        grams("1"),
        exactIn(0),
        null,
        null,
        grams("1") + fee1 - 1,
    );
    expect(low).toHaveFailedTx({ to: dex.tonVault.address, exitCode: NOT_ENOUGH_VALUE_FOR_FEES });

    // jetton swap, 2 hops (A -> TON -> ... back through A/B): A -> B -> (B/TON missing) use A->TON, then TON->A
    val fee2 = dex.factory.swapFeeValue(2, false);
    val back = SwapStep {
        pool: poolTonA.address,
        minAmountOut: 0,
        nextStep: null,
    };
    val bBefore = jettonBalance(b.minter, user.address);
    val r2 = swapJetton(
        b,
        user,
        poolAb.address,
        grams("10"),
        exactIn(0, back.toCell()),
        null,
        null,
        fee2,
    );
    expect(r2).toHaveTx<PayoutFromTonVault>({ from: dex.tonVault.address, to: user.address });
    expect(jettonBalance(b.minter, user.address)).toEqual(bBefore - grams("10"));
    val r2low = swapJetton(
        b,
        user,
        poolAb.address,
        grams("10"),
        exactIn(0, back.toCell()),
        null,
        null,
        fee2 - 1,
    );
    expect(r2low).toHaveTx({ to: b.vault.address, exitCode: GAS_LOW_FOR_ACTION });

    // exactOut (2 payouts)
    val feeOut = dex.factory.swapFeeValue(1, true);
    val rOut = swapJetton(
        a,
        user,
        poolAb.address,
        grams("100"),
        exactOut(grams("10")),
        null,
        null,
        feeOut,
    );
    expect(rOut).toHaveSuccessfulTx<SwapIn>({ to: poolAb.address });
    val rOutLow = swapJetton(
        a,
        user,
        poolAb.address,
        grams("100"),
        exactOut(grams("10")),
        null,
        null,
        feeOut - 1,
    );
    expect(rOutLow).toHaveTx({ to: a.vault.address, exitCode: GAS_LOW_FOR_ACTION });

    // withdraw
    val wFee = dex.factory.withdrawFeeValue();
    val wallet = poolTonA.lpWallet(user.address);
    val lp = lpBalance(poolTonA, user.address);
    val params: LiquidityWithdrawParameters = {
        lowerAmountMin: 0,
        higherAmountMin: 0,
        timeout: 0,
        receiver: user.address,
        liquidityWithdrawPayload: null,
    };
    val w = wallet.sendLpWithdrawViaJettonBurn(
        user.address,
        0,
        lp / 4,
        user.address,
        params,
        { value: wFee },
    );
    expect(w).toHaveSuccessfulTx<LiquidityWithdrawViaBurnNotification>({ to: poolTonA.address });
    expect(lpBalance(poolTonA, user.address)).toEqual(lp - lp / 4);

    println("swapFeeValue(1, exactIn): {}", fee1);
    println("swapFeeValue(2, exactIn): {}", fee2);
    println("swapFeeValue(3, exactIn): {}", dex.factory.swapFeeValue(3, false));
    println("swapFeeValue(1, exactOut): {}", feeOut);
    println("liquidityPartFeeValue: {}", lpFee);
    println("withdrawFeeValue: {}", wFee);
}
