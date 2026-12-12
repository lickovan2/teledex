import "@acton/emulation/network"
import "@acton/emulation/testing"
import "@acton/testing/expect"
import "@wrappers/AmmPool.gen"
import "@wrappers/JettonVault.gen"
import "@wrappers/LpJettonWallet.gen"
import "@wrappers/TonVault.gen"
import "@contracts/common/config"
import "@contracts/common/errors"
import "@contracts/common/messages"
import "test-utils"

struct SwapCtx {
    dex: Dex
    admin: Treasury
    user: Treasury
    a: TestJetton
    b: TestJetton
    // TON / A : 10 TON / 1000 A
    poolTonA: AmmPool
    // A / B : 1000 A / 4000 B
    poolAb: AmmPool
    // TON / B : 20 TON / 8000 B
    poolTonB: AmmPool
}

fun setupSwaps(): SwapCtx {
    val dex = deployDex();
    val admin = testing.treasury("admin");
    val user = testing.treasury("user");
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
    provideTonJetton(
        dex,
        b,
        user,
        grams("20"),
        grams("8000"),
        3,
    );

    return {
        dex,
        admin,
        user,
        a,
        b,
        poolTonA: dex.pool(dex.tonVault.address, a.vault.address),
        poolAb: dex.pool(a.vault.address, b.vault.address),
        poolTonB: dex.pool(dex.tonVault.address, b.vault.address),
    };
}

fun protocolFee(amountIn: coins): coins {
    return mulDivFloor(amountIn, DEFAULT_PROTOCOL_FEE_BPS, FEE_PRECISION);
}

get fun `test exactIn ton to jetton matches getter and accrues protocol fee`() {
    val ctx = setupSwaps();
    val amountIn = grams("1");
    val expected = ctx.poolTonA.expectedOut(ctx.dex.tonVault.address, amountIn);
    val jBefore = jettonBalance(ctx.a.minter, ctx.user.address);
    val tonReserve = ctx.poolTonA.reserveOf(ctx.dex.tonVault.address);
    val aReserve = ctx.poolTonA.reserveOf(ctx.a.vault.address);

    val res = swapTon(ctx.dex, ctx.user, ctx.poolTonA.address, amountIn, exactIn(expected));
    expect(res).toHaveSuccessfulTx<SwapIn>({ to: ctx.poolTonA.address });

    expect(jettonBalance(ctx.a.minter, ctx.user.address)).toEqual(jBefore + expected);
    expect(ctx.poolTonA.reserveOf(ctx.a.vault.address)).toEqual(aReserve - expected);
    expect(ctx.poolTonA.reserveOf(ctx.dex.tonVault.address)).toEqual(
        tonReserve + amountIn - protocolFee(amountIn),
    );
    expect(ctx.poolTonA.protocolFeeOf(ctx.dex.tonVault.address)).toEqual(protocolFee(amountIn));
    // uniswap v2 reference: out = in*0.997*R_out / (R_in + in*0.997), rounded down
    val inWithFee = mulDivFloor(amountIn, 9970, 10000);
    expect(expected).toBeLessOrEqual(mulDivFloor(inWithFee, aReserve, tonReserve + inWithFee));
    expect(expected).toBeGreaterOrEqual(
        mulDivFloor(inWithFee, aReserve, tonReserve + inWithFee) - 1,
    );
}

get fun `test exactIn jetton to ton`() {
    val ctx = setupSwaps();
    val amountIn = grams("50");
    val expected = ctx.poolTonA.expectedOut(ctx.a.vault.address, amountIn);
    val tonBefore = tonBalance(ctx.user.address);
    val tonReserve = ctx.poolTonA.reserveOf(ctx.dex.tonVault.address);

    val res = swapJetton(ctx.a, ctx.user, ctx.poolTonA.address, amountIn, exactIn(0));
    expect(res).toHaveTx<PayoutFromTonVault>({ from: ctx.dex.tonVault.address, to: ctx
            .user
            .address });
    expect(ctx.poolTonA.reserveOf(ctx.dex.tonVault.address)).toEqual(tonReserve - expected);
    expect(ctx.poolTonA.protocolFeeOf(ctx.a.vault.address)).toEqual(protocolFee(amountIn));
    // user receives `expected` TON plus unspent fee value, minus forwarded fees
    expect(tonBalance(ctx.user.address)).toBeGreater(tonBefore + expected - grams("0.25"));
}

get fun `test exactIn jetton to jetton with inline payload`() {
    val ctx = setupSwaps();
    val amountIn = grams("10");
    val expected = ctx.poolAb.expectedOut(ctx.a.vault.address, amountIn);
    val bBefore = jettonBalance(ctx.b.minter, ctx.user.address);

    val action = SwapRequestAction {
        request: {
            pool: ctx.poolAb.address,
            receiver: null,
            swap: { swapInfo: exactIn(expected), parameters: swapParams() },
        },
    };
    sendJettonsInlinePayload(
        ctx.a.minter,
        ctx.user,
        ctx.a.vault.address,
        amountIn,
        SWAP_FORWARD_TON,
        beginCell().storeSlice(action.toCell().beginParse()),
    );
    expect(jettonBalance(ctx.b.minter, ctx.user.address)).toEqual(bBefore + expected);
}

get fun `test swap result goes to a custom receiver with payload notification`() {
    val ctx = setupSwaps();
    val friend = testing.treasury("friend");
    val payload = beginCell().storeUint(0xc0ffee, 32).endCell();
    val expected = ctx.poolTonA.expectedOut(ctx.dex.tonVault.address, grams("1"));

    val res = swapTon(
        ctx.dex,
        ctx.user,
        ctx.poolTonA.address,
        grams("1"),
        exactIn(0),
        {
            timeout: 0,
            payloadOnSuccess: payload,
            payloadOnFailure: null,
        },
        friend.address,
    );
    expect(jettonBalance(ctx.a.minter, friend.address)).toEqual(expected);
    // payload is delivered with a transfer notification
    expect(res).toHaveTx<TransferNotificationForRecipient>({ to: friend.address });
}

get fun `test exactOut ton to jetton with cashback`() {
    val ctx = setupSwaps();
    val cashback = testing.treasury("cashback");
    val exactAmount = grams("50");
    val needed = ctx.poolTonA.expectedIn(ctx.dex.tonVault.address, exactAmount);
    val jBefore = jettonBalance(ctx.a.minter, ctx.user.address);
    val tonReserve = ctx.poolTonA.reserveOf(ctx.dex.tonVault.address);
    val cashbackBefore = tonBalance(cashback.address);
    val sent = needed + grams("2");

    val res = swapTon(
        ctx.dex,
        ctx.user,
        ctx.poolTonA.address,
        sent,
        exactOut(exactAmount, cashback.address),
    );
    expect(res).toHaveTx<PayoutFromTonVault>({ from: ctx
            .dex
            .tonVault
            .address, to: cashback.address });
    expect(jettonBalance(ctx.a.minter, ctx.user.address)).toEqual(jBefore + exactAmount);
    expect(ctx.poolTonA.reserveOf(ctx.dex.tonVault.address)).toEqual(
        tonReserve + needed - protocolFee(needed),
    );
    expect(tonBalance(cashback.address)).toBeGreater(cashbackBefore + grams("2"));

    // invariant of the exact-out formula: (Rin + needed*0.997) * (Rout - out) >= Rin * Rout
    val aReserveAfter = ctx.poolTonA.reserveOf(ctx.a.vault.address);
    expect((tonReserve * 10000 + needed * 9970) * aReserveAfter).toBeGreaterOrEqual(
        tonReserve * 10000 * (aReserveAfter + exactAmount),
    );
    // and one nano less would not be enough
    expect((tonReserve * 10000 + (needed - 1) * 9970) * aReserveAfter).toBeLess(
        tonReserve * 10000 * (aReserveAfter + exactAmount),
    );
}

get fun `test exactOut jetton to jetton refunds excess jettons`() {
    val ctx = setupSwaps();
    val exactAmount = grams("100");
    val needed = ctx.poolAb.expectedIn(ctx.a.vault.address, exactAmount);
    val aBefore = jettonBalance(ctx.a.minter, ctx.user.address);
    val bBefore = jettonBalance(ctx.b.minter, ctx.user.address);

    swapJetton(ctx.a, ctx.user, ctx.poolAb.address, needed + grams("7"), exactOut(exactAmount));
    expect(jettonBalance(ctx.b.minter, ctx.user.address)).toEqual(bBefore + exactAmount);
    expect(jettonBalance(ctx.a.minter, ctx.user.address)).toEqual(aBefore - needed);
}

get fun `test exactOut with insufficient input is refunded`() {
    val ctx = setupSwaps();
    val exactAmount = grams("100");
    val needed = ctx.poolAb.expectedIn(ctx.a.vault.address, exactAmount);
    val aBefore = jettonBalance(ctx.a.minter, ctx.user.address);
    val res = swapJetton(ctx.a, ctx.user, ctx.poolAb.address, needed - 1, exactOut(exactAmount));
    expect(res).toHaveTx({ to: ctx
            .poolAb
            .address, exitCode: INSUFFICIENT_IN_AMOUNT_FOR_EXACT_OUT_VALUE });
    expect(jettonBalance(ctx.a.minter, ctx.user.address)).toEqual(aBefore);
}

get fun `test exactOut above reserves is refunded`() {
    val ctx = setupSwaps();
    val aBefore = jettonBalance(ctx.a.minter, ctx.user.address);
    val res = swapJetton(
        ctx.a,
        ctx.user,
        ctx.poolAb.address,
        grams("100000"),
        exactOut(grams("4000")),
    );
    expect(res).toHaveTx({ to: ctx
            .poolAb
            .address, exitCode: INSUFFICIENT_RESERVES_FOR_EXACT_OUT_VALUE });
    expect(jettonBalance(ctx.a.minter, ctx.user.address)).toEqual(aBefore);
}

get fun `test exactIn below minAmountOut is refunded`() {
    val ctx = setupSwaps();
    val expected = ctx.poolTonA.expectedOut(ctx.dex.tonVault.address, grams("1"));
    val before = ctx.poolTonA.poolData();
    val jBefore = jettonBalance(ctx.a.minter, ctx.user.address);
    val tonBefore = tonBalance(ctx.user.address);

    val res = swapTon(ctx.dex, ctx.user, ctx.poolTonA.address, grams("1"), exactIn(expected + 1));
    expect(res).toHaveTx({ to: ctx.poolTonA.address, exitCode: AMOUNT_OUT_IS_LESS_THAN_LIMIT });
    expect(res).toHaveTx<PayoutFromTonVault>({ from: ctx.dex.tonVault.address, to: ctx
            .user
            .address });

    val after = ctx.poolTonA.poolData();
    expect(after.lowerReserve).toEqual(before.lowerReserve);
    expect(after.higherReserve).toEqual(before.higherReserve);
    expect(jettonBalance(ctx.a.minter, ctx.user.address)).toEqual(jBefore);
    expect(tonBalance(ctx.user.address)).toBeGreater(tonBefore - grams("0.2"));
}

get fun `test expired swap is refunded`() {
    val ctx = setupSwaps();
    val aBefore = jettonBalance(ctx.a.minter, ctx.user.address);
    val res = swapJetton(
        ctx.a,
        ctx.user,
        ctx.poolTonA.address,
        grams("10"),
        exactIn(0),
        swapParams(TEST_NOW - 1),
    );
    expect(res).toHaveTx({ to: ctx.poolTonA.address, exitCode: SWAP_TIMEOUT_EXCEEDED });
    expect(jettonBalance(ctx.a.minter, ctx.user.address)).toEqual(aBefore);
}

get fun `test swap into an undeployed pool is lost so clients must check the pool`() {
    val ctx = setupSwaps();
    val c = ctx.dex.addJetton(ctx.admin, "JETC");
    val emptyPool = ctx.dex.pool(ctx.a.vault.address, c.vault.address);
    val aBefore = jettonBalance(ctx.a.minter, ctx.user.address);
    val res = swapJetton(ctx.a, ctx.user, emptyPool.address, grams("10"), exactIn(0));
    // vaults cannot verify a pool address without its init data; SwapIn to a missing pool
    // is not bounceable, so the jettons stay in the vault. Clients must check the pool exists.
    expect(res).toHaveTx<SwapIn>({ to: emptyPool.address });
    expect(jettonBalance(ctx.a.minter, ctx.user.address)).toEqual(aBefore - grams("10"));
}

get fun `test swap to a non-pool address is impossible to exploit`() {
    val ctx = setupSwaps();
    val attacker = testing.treasury("attacker");
    // attacker claims to be a pool and asks the vault to pay out
    val res = ctx
        .dex
        .tonVault
        .sendPayoutFromPool(
            attacker.address,
            ctx.a.vault.address,
            grams("5"),
            attacker.address,
            null,
            { value: grams("0.1") },
        );
    expect(res).toHaveFailedTx({ to: ctx
            .dex
            .tonVault
            .address, exitCode: SENDER_SHOULD_BE_AMM_POOL });

    val res2 = ctx
        .a
        .vault
        .sendPayoutFromPool(
            attacker.address,
            ctx.dex.tonVault.address,
            grams("5"),
            attacker.address,
            null,
            { value: grams("0.1") },
        );
    expect(res2).toHaveFailedTx({ to: ctx.a.vault.address, exitCode: SENDER_SHOULD_BE_AMM_POOL });

    // and a direct SwapIn to a pool from a non-vault
    val res3 = ctx
        .poolTonA
        .sendSwapIn(
            attacker.address,
            grams("5"),
            attacker.address,
            Swap {
                swapInfo: exactIn(0),
                parameters: swapParams(),
            },
            null,
            { value: grams("0.3") },
        );
    expect(res3).toHaveFailedTx({ to: ctx.poolTonA.address, exitCode: SWAP_SENDER_MUST_BE_VAULT });
}

get fun `test multihop ton to A to B`() {
    val ctx = setupSwaps();
    val amountIn = grams("1");
    val step1 = ctx.poolTonA.expectedOut(ctx.dex.tonVault.address, amountIn);
    val step2 = ctx.poolAb.expectedOut(ctx.a.vault.address, step1);
    val bBefore = jettonBalance(ctx.b.minter, ctx.user.address);

    val next = SwapStep {
        pool: ctx.poolAb.address,
        minAmountOut: step2,
        nextStep: null,
    };
    val res = swapTon(
        ctx.dex,
        ctx.user,
        ctx.poolTonA.address,
        amountIn,
        exactIn(step1, next.toCell()),
        null,
        null,
        amountIn + SWAP_FORWARD_TON * 2,
    );
    expect(res).toHaveSuccessfulTx<SwapIn>({ from: ctx.poolTonA.address, to: ctx.poolAb.address });
    expect(jettonBalance(ctx.b.minter, ctx.user.address)).toEqual(bBefore + step2);
    expect(ctx.poolAb.protocolFeeOf(ctx.a.vault.address)).toEqual(protocolFee(step1));
}

get fun `test multihop over three pools ton A B ton`() {
    val ctx = setupSwaps();
    val amountIn = grams("1");
    val s1 = ctx.poolTonA.expectedOut(ctx.dex.tonVault.address, amountIn);
    val s2 = ctx.poolAb.expectedOut(ctx.a.vault.address, s1);
    val s3 = ctx.poolTonB.expectedOut(ctx.b.vault.address, s2);
    val tonReserveB = ctx.poolTonB.reserveOf(ctx.dex.tonVault.address);

    val last = SwapStep {
        pool: ctx.poolTonB.address,
        minAmountOut: s3,
        nextStep: null,
    };
    val mid = SwapStep {
        pool: ctx.poolAb.address,
        minAmountOut: s2,
        nextStep: last.toCell(),
    };
    val res = swapTon(
        ctx.dex,
        ctx.user,
        ctx.poolTonA.address,
        amountIn,
        exactIn(s1, mid.toCell()),
        null,
        null,
        amountIn + SWAP_FORWARD_TON * 3,
    );
    expect(res).toHaveTx<PayoutFromTonVault>({ from: ctx.dex.tonVault.address, to: ctx
            .user
            .address });
    expect(ctx.poolTonB.reserveOf(ctx.dex.tonVault.address)).toEqual(tonReserveB - s3);
}

get fun `test multihop failure pays out the asset of the last successful step`() {
    val ctx = setupSwaps();
    val amountIn = grams("1");
    val step1 = ctx.poolTonA.expectedOut(ctx.dex.tonVault.address, amountIn);
    val aBefore = jettonBalance(ctx.a.minter, ctx.user.address);
    val bBefore = jettonBalance(ctx.b.minter, ctx.user.address);
    val abBefore = ctx.poolAb.poolData();

    val next = SwapStep {
        pool: ctx.poolAb.address,
        minAmountOut: grams("1000000"),
        nextStep: null,
    };
    val res = swapTon(
        ctx.dex,
        ctx.user,
        ctx.poolTonA.address,
        amountIn,
        exactIn(0, next.toCell()),
        null,
        null,
        amountIn + SWAP_FORWARD_TON * 2,
    );
    expect(res).toHaveTx({ to: ctx.poolAb.address, exitCode: AMOUNT_OUT_IS_LESS_THAN_LIMIT });
    expect(jettonBalance(ctx.a.minter, ctx.user.address)).toEqual(aBefore + step1);
    expect(jettonBalance(ctx.b.minter, ctx.user.address)).toEqual(bBefore);
    val abAfter = ctx.poolAb.poolData();
    expect(abAfter.lowerReserve).toEqual(abBefore.lowerReserve);
    expect(abAfter.higherReserve).toEqual(abBefore.higherReserve);
}

get fun `test multihop through a fake pool is rejected`() {
    val ctx = setupSwaps();
    val attacker = testing.treasury("attacker");
    // attacker pretends to be a pool of (A, B) forwarding A into poolTonA
    val res = ctx
        .poolTonA
        .sendSwapIn(
            attacker.address,
            grams("100"),
            attacker.address,
            Swap {
                swapInfo: exactIn(0),
                parameters: swapParams(),
            },
            MultihopInfo {
                lowerVault: ctx.a.vault.address,
                higherVault: ctx.b.vault.address,
                outVault: ctx.a.vault.address,
            }.toCell(),
            { value: grams("0.3") },
        );
    expect(res).toHaveFailedTx({ to: ctx
            .poolTonA
            .address, exitCode: MULTIHOP_SWAP_SENDER_MUST_BE_POOL });
}

get fun `test k never decreases over many swaps`() {
    val ctx = setupSwaps();
    var prevK = ctx.poolTonA.poolData().lowerReserve * ctx.poolTonA.poolData().higherReserve;
    var i = 0;
    while (i < 6) {
        if (i % 2 == 0) {
            swapTon(ctx.dex, ctx.user, ctx.poolTonA.address, grams("0.7") + i, exactIn(0));
        } else {
            swapJetton(ctx.a, ctx.user, ctx.poolTonA.address, grams("33") + i, exactIn(0));
        }
        val d = ctx.poolTonA.poolData();
        val k = d.lowerReserve * d.higherReserve;
        expect(k).toBeGreaterOrEqual(prevK);
        prevK = k;
        i += 1;
    }
}

// ---------------------------------------------------------------------------
// Gas checks on entry
// ---------------------------------------------------------------------------

get fun `test ton swap without enough value bounces back`() {
    val ctx = setupSwaps();
    val before = ctx.poolTonA.poolData();
    val res = swapTon(
        ctx.dex,
        ctx.user,
        ctx.poolTonA.address,
        grams("1"),
        exactIn(0),
        null,
        null,
        grams("1") + grams("0.01"),
    );
    expect(res).toHaveFailedTx({ to: ctx
            .dex
            .tonVault
            .address, exitCode: NOT_ENOUGH_VALUE_FOR_FEES });
    expect(res).toHaveBouncedTx({ to: ctx.user.address });
    expect(ctx.poolTonA.poolData().lowerReserve).toEqual(before.lowerReserve);
}

get fun `test jetton swap without enough forward ton is refunded`() {
    val ctx = setupSwaps();
    val aBefore = jettonBalance(ctx.a.minter, ctx.user.address);
    val res = swapJetton(
        ctx.a,
        ctx.user,
        ctx.poolTonA.address,
        grams("10"),
        exactIn(0),
        null,
        null,
        grams("0.02"),
    );
    expect(res).toHaveTx({ to: ctx.a.vault.address, exitCode: GAS_LOW_FOR_ACTION });
    expect(jettonBalance(ctx.a.minter, ctx.user.address)).toEqual(aBefore);
}

get fun `test ton liquidity part without enough value bounces back`() {
    val ctx = setupSwaps();
    val res = addLiquidityTonPart(
        ctx.dex,
        ctx.user,
        grams("1"),
        ctx.a.vault.address,
        grams("100"),
        77,
        null,
        grams("1") + grams("0.02"),
    );
    expect(res).toHaveFailedTx({ to: ctx
            .dex
            .tonVault
            .address, exitCode: NOT_ENOUGH_VALUE_FOR_FEES });
}

get fun `test jetton liquidity part without enough forward ton is refunded`() {
    val ctx = setupSwaps();
    val aBefore = jettonBalance(ctx.a.minter, ctx.user.address);
    val res = addLiquidityJettonPart(
        ctx.a,
        ctx.user,
        grams("100"),
        ctx.dex.tonVault.address,
        grams("1"),
        78,
        null,
        grams("0.03"),
    );
    expect(res).toHaveTx({ to: ctx.a.vault.address, exitCode: GAS_LOW_FOR_ACTION });
    expect(jettonBalance(ctx.a.minter, ctx.user.address)).toEqual(aBefore);
}

get fun `test withdraw without enough value is rejected by the lp wallet`() {
    val ctx = setupSwaps();
    val lp = lpBalance(ctx.poolTonA, ctx.user.address);
    val wallet = ctx.poolTonA.lpWallet(ctx.user.address);
    val res = wallet.sendLpWithdrawViaJettonBurn(
        ctx.user.address,
        0,
        lp / 2,
        ctx.user.address,
        {
            lowerAmountMin: 0,
            higherAmountMin: 0,
            timeout: 0,
            receiver: ctx.user.address,
            liquidityWithdrawPayload: null,
        },
        { value: grams("0.05") },
    );
    expect(res).toHaveFailedTx({ to: wallet.address, exitCode: ERROR_NOT_ENOUGH_GAS });
    expect(res).toNotHaveTx({ to: ctx.poolTonA.address });
    expect(lpBalance(ctx.poolTonA, ctx.user.address)).toEqual(lp);
}
