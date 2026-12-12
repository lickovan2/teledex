import "@acton/build"
import "@acton/emulation/network"
import "@acton/emulation/testing"
import "@acton/testing/expect"
import "@wrappers/AmmPool.gen"
import "@wrappers/Factory.gen"
import "@wrappers/JettonVault.gen"
import "@wrappers/LiquidityDeposit.gen"
import "@wrappers/LpJettonWallet.gen"
import "@wrappers/TonVault.gen"
import "@contracts/common/config"
import "@contracts/common/errors"
import "@contracts/common/math"
import "@contracts/common/messages"
import "test-utils"

struct LpCtx {
    dex: Dex
    admin: Treasury
    user: Treasury
    jetton: TestJetton
    pool: AmmPool
}

fun setupLp(): LpCtx {
    val dex = deployDex();
    val admin = testing.treasury("admin");
    val user = testing.treasury("user");
    val jetton = dex.addJetton(admin, "JETA");
    mintTestJetton(jetton.minter, admin, user.address, grams("100000"));
    return {
        dex,
        admin,
        user,
        jetton,
        pool: dex.pool(dex.tonVault.address, jetton.vault.address),
    };
}

get fun `test first deposit ton+jetton mints sqrt minus locked liquidity`() {
    val ctx = setupLp();
    val res = provideTonJetton(ctx.dex, ctx.jetton, ctx.user, grams("10"), grams("1000"));
    expect(res).toHaveSuccessfulDeploy({ to: ctx.pool.address });

    val liquidity = sqrt(grams("10") * grams("1000"));
    expect(lpBalance(ctx.pool, ctx.user.address)).toEqual(liquidity - MINIMUM_LIQUIDITY);
    val data = ctx.pool.poolData();
    expect(data.totalSupply).toEqual(liquidity);
    expect(ctx.pool.reserveOf(ctx.dex.tonVault.address)).toEqual(grams("10"));
    expect(ctx.pool.reserveOf(ctx.jetton.vault.address)).toEqual(grams("1000"));
    expect(data.protocolFeeBps).toEqual(DEFAULT_PROTOCOL_FEE_BPS);
    expect(jettonBalance(ctx.jetton.minter, ctx.jetton.vault.address)).toEqual(grams("1000"));

    // the one-shot deposit contract is destroyed
    val depositAddr = ctx
        .dex
        .factory
        .liquidityDepositAddress(
            ctx.dex.tonVault.address,
            ctx.jetton.vault.address,
            grams("10"),
            grams("1000"),
            ctx.user.address,
            1,
        );
    expect(testing.isDeployed(depositAddr)).toBeFalse();
}

get fun `test first deposit jetton+jetton`() {
    val ctx = setupLp();
    val jettonB = ctx.dex.addJetton(ctx.admin, "JETB");
    mintTestJetton(jettonB.minter, ctx.admin, ctx.user.address, grams("100000"));

    provideJettonJetton(ctx.jetton, jettonB, ctx.user, grams("500"), grams("2000"));
    val pool = ctx.dex.pool(ctx.jetton.vault.address, jettonB.vault.address);
    expect(lpBalance(pool, ctx.user.address)).toEqual(
        sqrt(grams("500") * grams("2000")) - MINIMUM_LIQUIDITY,
    );
    expect(pool.reserveOf(ctx.jetton.vault.address)).toEqual(grams("500"));
    expect(pool.reserveOf(jettonB.vault.address)).toEqual(grams("2000"));
}

get fun `test second deposit with skewed ratio refunds the excess`() {
    val ctx = setupLp();
    provideTonJetton(ctx.dex, ctx.jetton, ctx.user, grams("10"), grams("1000"));
    val supplyBefore = ctx.pool.poolData().totalSupply;
    val lpBefore = lpBalance(ctx.pool, ctx.user.address);
    val jettonsBefore = jettonBalance(ctx.jetton.minter, ctx.user.address);

    // 5 TON + 1000 jettons, the pool takes only 500 jettons
    provideTonJetton(
        ctx.dex,
        ctx.jetton,
        ctx.user,
        grams("5"),
        grams("1000"),
        2,
    );

    expect(ctx.pool.reserveOf(ctx.dex.tonVault.address)).toEqual(grams("15"));
    expect(ctx.pool.reserveOf(ctx.jetton.vault.address)).toEqual(grams("1500"));
    expect(jettonBalance(ctx.jetton.minter, ctx.user.address)).toEqual(
        jettonsBefore - grams("500"),
    );
    val minted = lpBalance(ctx.pool, ctx.user.address) - lpBefore;
    expect(minted).toEqual(mulDivFloor(grams("5"), supplyBefore, grams("10")));
    expect(ctx.pool.poolData().totalSupply).toEqual(supplyBefore + minted);
}

get fun `test deposit slippage returns both parts`() {
    val ctx = setupLp();
    provideTonJetton(ctx.dex, ctx.jetton, ctx.user, grams("10"), grams("1000"));
    val before = ctx.pool.poolData();
    val jettonsBefore = jettonBalance(ctx.jetton.minter, ctx.user.address);
    val tonBefore = tonBalance(ctx.user.address);

    // the jetton side demands at least 900 accepted, but only 500 fit the ratio
    addLiquidityTonPart(
        ctx.dex,
        ctx.user,
        grams("5"),
        ctx.jetton.vault.address,
        grams("1000"),
        5,
    );
    val res = addLiquidityJettonPart(
        ctx.jetton,
        ctx.user,
        grams("1000"),
        ctx.dex.tonVault.address,
        grams("5"),
        5,
        lpParams(grams("900")),
    );
    expect(res).toHaveTx({ to: ctx
            .pool
            .address, exitCode: LIQUIDITY_PROVISIONING_SLIPPAGE_FAILED });

    val after = ctx.pool.poolData();
    expect(after.lowerReserve).toEqual(before.lowerReserve);
    expect(after.higherReserve).toEqual(before.higherReserve);
    expect(after.totalSupply).toEqual(before.totalSupply);
    expect(jettonBalance(ctx.jetton.minter, ctx.user.address)).toEqual(jettonsBefore);
    // TON came back minus fees
    expect(tonBalance(ctx.user.address)).toBeGreater(tonBefore - grams("1.2"));
}

get fun `test deposit timeout returns both parts`() {
    val ctx = setupLp();
    val jettonsBefore = jettonBalance(ctx.jetton.minter, ctx.user.address);
    val deadline: uint32 = TEST_NOW + 10;
    addLiquidityTonPart(
        ctx.dex,
        ctx.user,
        grams("10"),
        ctx.jetton.vault.address,
        grams("1000"),
        1,
        lpParams(0, deadline),
    );
    testing.setNow(TEST_NOW + 100);
    val res = addLiquidityJettonPart(
        ctx.jetton,
        ctx.user,
        grams("1000"),
        ctx.dex.tonVault.address,
        grams("10"),
        1,
        lpParams(0, deadline),
    );
    expect(res).toHaveTx({ to: ctx
            .pool
            .address, exitCode: LIQUIDITY_PROVISIONING_TIMEOUT_EXCEEDED });
    expect(ctx.pool.poolData().totalSupply).toEqual(0);
    expect(jettonBalance(ctx.jetton.minter, ctx.user.address)).toEqual(jettonsBefore);
    expect(lpBalance(ctx.pool, ctx.user.address)).toEqual(0);
}

get fun `test too small first deposit is refunded`() {
    val ctx = setupLp();
    val jettonsBefore = jettonBalance(ctx.jetton.minter, ctx.user.address);
    addLiquidityTonPart(
        ctx.dex,
        ctx.user,
        100,
        ctx.jetton.vault.address,
        100,
        1,
    );
    val res = addLiquidityJettonPart(
        ctx.jetton,
        ctx.user,
        100,
        ctx.dex.tonVault.address,
        100,
        1,
    );
    expect(res).toHaveTx({ to: ctx.pool.address, exitCode: INSUFFICIENT_INITIAL_LIQUIDITY });
    expect(jettonBalance(ctx.jetton.minter, ctx.user.address)).toEqual(jettonsBefore);
}

fun depositOf(
    ctx: LpCtx,
    tonAmount: coins,
    jettonAmount: coins,
    contractId: uint64,
): LiquidityDeposit {
    return LiquidityDeposit.fromAddress(
        ctx
            .dex
            .factory
            .liquidityDepositAddress(
                ctx.dex.tonVault.address,
                ctx.jetton.vault.address,
                tonAmount,
                jettonAmount,
                ctx.user.address,
                contractId,
            ),
    );
}

get fun `test owner cancels half-filled deposit, outsider cannot before timeout`() {
    val ctx = setupLp();
    val outsider = testing.treasury("outsider");
    val jettonsBefore = jettonBalance(ctx.jetton.minter, ctx.user.address);

    addLiquidityJettonPart(
        ctx.jetton,
        ctx.user,
        grams("1000"),
        ctx.dex.tonVault.address,
        grams("10"),
        3,
        lpParams(0, TEST_NOW + 1000),
    );
    val deposit = depositOf(ctx, grams("10"), grams("1000"), 3);
    expect(deposit.status().isHigherSideFilled || deposit.status().isLowerSideFilled).toBeTrue();
    expect(jettonBalance(ctx.jetton.minter, ctx.user.address)).toEqual(
        jettonsBefore - grams("1000"),
    );

    val bad = deposit.sendCancelLiquidityDeposit(outsider.address, 0, { value: grams("0.3") });
    expect(bad).toHaveFailedTx({ to: deposit.address, exitCode: CANCEL_NOT_ALLOWED });

    val ok = deposit.sendCancelLiquidityDeposit(ctx.user.address, 0, { value: grams("0.3") });
    expect(ok).toHaveTx<RefundLiquidityPart>({ from: deposit.address, to: ctx.pool.address });
    expect(testing.isDeployed(deposit.address)).toBeFalse();
    expect(jettonBalance(ctx.jetton.minter, ctx.user.address)).toEqual(jettonsBefore);
    expect(ctx.pool.poolData().totalSupply).toEqual(0);
}

get fun `test outsider can cancel after timeout`() {
    val ctx = setupLp();
    val outsider = testing.treasury("outsider");
    val tonBefore = tonBalance(ctx.user.address);

    addLiquidityTonPart(
        ctx.dex,
        ctx.user,
        grams("10"),
        ctx.jetton.vault.address,
        grams("1000"),
        4,
        lpParams(0, TEST_NOW + 10),
    );
    val deposit = depositOf(ctx, grams("10"), grams("1000"), 4);
    testing.setNow(TEST_NOW + 20);
    val res = deposit.sendCancelLiquidityDeposit(outsider.address, 0, { value: grams("0.3") });
    expect(res).toHaveTx<PayoutFromTonVault>({ from: ctx.dex.tonVault.address, to: ctx
            .user
            .address });
    // the 10 TON came back (fees are small)
    expect(tonBalance(ctx.user.address)).toBeGreater(tonBefore - grams("0.6"));
}

get fun `test duplicate part is refunded and deposit still completes`() {
    val ctx = setupLp();
    val tonBefore = tonBalance(ctx.user.address);
    addLiquidityTonPart(
        ctx.dex,
        ctx.user,
        grams("10"),
        ctx.jetton.vault.address,
        grams("1000"),
        9,
    );
    val dup = addLiquidityTonPart(
        ctx.dex,
        ctx.user,
        grams("10"),
        ctx.jetton.vault.address,
        grams("1000"),
        9,
    );
    expect(dup).toHaveTx<RefundLiquidityPart>({ to: ctx.pool.address });
    expect(dup).toHaveTx<PayoutFromTonVault>({ from: ctx.dex.tonVault.address, to: ctx
            .user
            .address });
    // only ~10 TON (+fees) is locked, not 20
    expect(tonBalance(ctx.user.address)).toBeGreater(tonBefore - grams("11.5"));

    addLiquidityJettonPart(
        ctx.jetton,
        ctx.user,
        grams("1000"),
        ctx.dex.tonVault.address,
        grams("10"),
        9,
    );
    expect(ctx.pool.reserveOf(ctx.dex.tonVault.address)).toEqual(grams("10"));
    expect(lpBalance(ctx.pool, ctx.user.address)).toBeGreater(0);
}

get fun `test withdraw liquidity via burn`() {
    val ctx = setupLp();
    provideTonJetton(ctx.dex, ctx.jetton, ctx.user, grams("10"), grams("1000"));
    val lp = lpBalance(ctx.pool, ctx.user.address);
    val supply = ctx.pool.poolData().totalSupply;
    val jettonsBefore = jettonBalance(ctx.jetton.minter, ctx.user.address);
    val tonBefore = tonBalance(ctx.user.address);

    val burn = lp / 2;
    val expectedTon = mulDivFloor(burn, grams("10"), supply);
    val expectedJetton = mulDivFloor(burn, grams("1000"), supply);

    val res = ctx
        .pool
        .lpWallet(ctx.user.address)
        .sendLpWithdrawViaJettonBurn(
            ctx.user.address,
            0,
            burn,
            ctx.user.address,
            {
                lowerAmountMin: 0,
                higherAmountMin: 0,
                timeout: 0,
                receiver: ctx.user.address,
                liquidityWithdrawPayload: null,
            },
            { value: grams("0.5") },
        );
    expect(res).toHaveTx<PayoutFromTonVault>({ from: ctx.dex.tonVault.address, to: ctx
            .user
            .address });
    expect(lpBalance(ctx.pool, ctx.user.address)).toEqual(lp - burn);
    expect(ctx.pool.poolData().totalSupply).toEqual(supply - burn);
    expect(jettonBalance(ctx.jetton.minter, ctx.user.address)).toEqual(
        jettonsBefore + expectedJetton,
    );
    expect(ctx.pool.reserveOf(ctx.dex.tonVault.address)).toEqual(grams("10") - expectedTon);
    expect(tonBalance(ctx.user.address)).toBeGreater(tonBefore + expectedTon - grams("0.5"));
}

get fun `test withdraw below minimum bounces back to lp wallet`() {
    val ctx = setupLp();
    provideTonJetton(ctx.dex, ctx.jetton, ctx.user, grams("10"), grams("1000"));
    val lp = lpBalance(ctx.pool, ctx.user.address);
    val before = ctx.pool.poolData();

    val res = ctx
        .pool
        .lpWallet(ctx.user.address)
        .sendLpWithdrawViaJettonBurn(
            ctx.user.address,
            0,
            lp,
            ctx.user.address,
            {
                lowerAmountMin: grams("100000"),
                higherAmountMin: 0,
                timeout: 0,
                receiver: ctx.user.address,
                liquidityWithdrawPayload: null,
            },
            { value: grams("0.5") },
        );
    expect(res).toHaveFailedTx({ to: ctx
            .pool
            .address, exitCode: WITHDRAWN_LIQUIDITY_AMOUNT_IS_LESS_THAN_LIMIT });
    expect(res).toHaveBouncedTx({ to: ctx.pool.lpWallet(ctx.user.address).address });
    expect(lpBalance(ctx.pool, ctx.user.address)).toEqual(lp);
    expect(ctx.pool.poolData().totalSupply).toEqual(before.totalSupply);
}

get fun `test withdraw after timeout bounces back`() {
    val ctx = setupLp();
    provideTonJetton(ctx.dex, ctx.jetton, ctx.user, grams("10"), grams("1000"));
    val lp = lpBalance(ctx.pool, ctx.user.address);
    testing.setNow(TEST_NOW + 100);
    val res = ctx
        .pool
        .lpWallet(ctx.user.address)
        .sendLpWithdrawViaJettonBurn(
            ctx.user.address,
            0,
            lp,
            ctx.user.address,
            {
                lowerAmountMin: 0,
                higherAmountMin: 0,
                timeout: TEST_NOW + 50,
                receiver: ctx.user.address,
                liquidityWithdrawPayload: null,
            },
            { value: grams("0.5") },
        );
    expect(res).toHaveFailedTx({ to: ctx
            .pool
            .address, exitCode: LIQUIDITY_WITHDRAWAL_TIMEOUT_EXCEEDED });
    expect(lpBalance(ctx.pool, ctx.user.address)).toEqual(lp);
}

get fun `test lp jetton metadata and wallet discovery`() {
    val ctx = setupLp();
    provideTonJetton(ctx.dex, ctx.jetton, ctx.user, grams("10"), grams("1000"));
    val data = ctx.pool.getJettonData();
    expect(data.totalSupply).toEqual(ctx.pool.poolData().totalSupply);
    expect(data.jettonWalletCode.hash()).toEqual(build("LpJettonWallet").hash());

    val res = ctx
        .pool
        .sendRequestWalletAddress(
            ctx.user.address,
            1,
            ctx.user.address,
            true,
            { value: grams("0.1") },
        );
    val tx = res.findTransaction<ResponseWalletAddress>({ from: ctx.pool.address, to: ctx
            .user
            .address });
    expect(tx).toBeNotNull();
}

get fun `test lp tokens are transferable`() {
    val ctx = setupLp();
    val friend = testing.treasury("friend");
    provideTonJetton(ctx.dex, ctx.jetton, ctx.user, grams("10"), grams("1000"));
    val lp = lpBalance(ctx.pool, ctx.user.address);

    val res = ctx
        .pool
        .lpWallet(ctx.user.address)
        .sendAskToTransfer(
            ctx.user.address,
            0,
            lp / 4,
            friend.address,
            ctx.user.address,
            null,
            0,
            createSliceWithOneZeroBit(),
            { value: grams("0.2") },
        );
    expect(res).toHaveAllSuccessfulTxs();
    expect(lpBalance(ctx.pool, friend.address)).toEqual(lp / 4);
    expect(lpBalance(ctx.pool, ctx.user.address)).toEqual(lp - lp / 4);
}
