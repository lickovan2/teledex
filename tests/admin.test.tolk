import "@acton/emulation/network"
import "@acton/emulation/testing"
import "@acton/testing/expect"
import "@wrappers/AmmPool.gen"
import "@wrappers/Factory.gen"
import "@wrappers/JettonVault.gen"
import "@wrappers/TonVault.gen"
import "@contracts/common/config"
import "@contracts/common/errors"
import "@contracts/common/messages"
import "test-utils"

struct AdminCtx {
    dex: Dex
    user: Treasury
    a: TestJetton
    pool: AmmPool
}

fun setupAdmin(): AdminCtx {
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
    return {
        dex,
        user,
        a,
        pool: dex.pool(dex.tonVault.address, a.vault.address),
    };
}

// swaps both ways, returns (tonFee, jettonFee) expected to be accrued
fun swapBothWays(ctx: AdminCtx): (coins, coins) {
    swapTon(ctx.dex, ctx.user, ctx.pool.address, grams("2"), exactIn(0));
    swapJetton(ctx.a, ctx.user, ctx.pool.address, grams("77"), exactIn(0));
    return (
        mulDivFloor(grams("2"), DEFAULT_PROTOCOL_FEE_BPS, FEE_PRECISION),
        mulDivFloor(grams("77"), DEFAULT_PROTOCOL_FEE_BPS, FEE_PRECISION),
    );
}

get fun `test protocol fee is exactly 5 bps and kept outside reserves`() {
    val ctx = setupAdmin();
    val tonVault = ctx.dex.tonVault.address;
    val r0 = ctx.pool.reserveOf(tonVault);
    val (tonFee, jettonFee) = swapBothWays(ctx);
    expect(ctx.pool.protocolFeeOf(tonVault)).toEqual(tonFee);
    expect(ctx.pool.protocolFeeOf(ctx.a.vault.address)).toEqual(jettonFee);
    expect(tonFee).toEqual(grams("0.001"));

    // reserves never include the protocol share: the TON vault holds reserves + fees + its own gas
    val vaultBalance = tonBalance(tonVault);
    expect(vaultBalance).toBeGreaterOrEqual(ctx.pool.reserveOf(tonVault) + tonFee);
    expect(ctx.pool.reserveOf(tonVault)).toBeGreater(r0);
}

get fun `test owner collects fees to a receiver and they are zeroed`() {
    val ctx = setupAdmin();
    val (tonFee, jettonFee) = swapBothWays(ctx);
    val treasury = testing.treasury("feeReceiver");
    val tonBefore = tonBalance(treasury.address);
    val reservesBefore = ctx.pool.poolData();

    val res = ctx
        .dex
        .factory
        .sendFactoryCollectFees(
            ctx.dex.owner.address,
            1,
            ctx.pool.address,
            treasury.address,
            { value: grams("0.3") },
        );
    expect(res).toHaveSuccessfulTx<CollectProtocolFees>({ from: ctx.dex.factory.address, to: ctx
            .pool
            .address });
    expect(jettonBalance(ctx.a.minter, treasury.address)).toEqual(jettonFee);
    expect(tonBalance(treasury.address)).toBeGreater(tonBefore + tonFee);
    expect(ctx.pool.protocolFeeOf(ctx.dex.tonVault.address)).toEqual(0);
    expect(ctx.pool.protocolFeeOf(ctx.a.vault.address)).toEqual(0);

    val reservesAfter = ctx.pool.poolData();
    expect(reservesAfter.lowerReserve).toEqual(reservesBefore.lowerReserve);
    expect(reservesAfter.higherReserve).toEqual(reservesBefore.higherReserve);
}

get fun `test collect with no fees returns value`() {
    val ctx = setupAdmin();
    val res = ctx
        .dex
        .factory
        .sendFactoryCollectFees(
            ctx.dex.owner.address,
            1,
            ctx.pool.address,
            ctx.dex.owner.address,
            { value: grams("0.3") },
        );
    expect(res).toHaveTx<ReturnExcessesBack>({ from: ctx.pool.address, to: ctx.dex.owner.address });
}

get fun `test only owner can collect fees`() {
    val ctx = setupAdmin();
    val attacker = testing.treasury("attacker");
    val (tonFee, _) = swapBothWays(ctx);
    val res = ctx
        .dex
        .factory
        .sendFactoryCollectFees(
            attacker.address,
            1,
            ctx.pool.address,
            attacker.address,
            { value: grams("0.3") },
        );
    expect(res).toHaveFailedTx({ to: ctx.dex.factory.address, exitCode: NOT_FACTORY_OWNER });
    expect(ctx.pool.protocolFeeOf(ctx.dex.tonVault.address)).toEqual(tonFee);
}

get fun `test pool rejects admin messages not from factory`() {
    val ctx = setupAdmin();
    val attacker = testing.treasury("attacker");
    swapBothWays(ctx);
    val res = ctx
        .pool
        .sendCollectProtocolFees(attacker.address, 1, attacker.address, { value: grams("0.3") });
    expect(res).toHaveFailedTx({ to: ctx.pool.address, exitCode: SENDER_IS_NOT_FACTORY });
    val res2 = ctx.pool.sendSetProtocolFee(attacker.address, 1, 0, { value: grams("0.1") });
    expect(res2).toHaveFailedTx({ to: ctx.pool.address, exitCode: SENDER_IS_NOT_FACTORY });
}

get fun `test protocol fee can only decrease`() {
    val ctx = setupAdmin();
    val owner = ctx.dex.owner.address;
    val res = ctx
        .dex
        .factory
        .sendFactorySetPoolFee(owner, 1, ctx.pool.address, 6, { value: grams("0.1") });
    expect(res).toHaveFailedTx({ to: ctx.pool.address, exitCode: PROTOCOL_FEE_CAN_ONLY_DECREASE });
    expect(ctx.pool.poolData().protocolFeeBps).toEqual(DEFAULT_PROTOCOL_FEE_BPS);

    ctx.dex.factory.sendFactorySetPoolFee(owner, 2, ctx.pool.address, 2, { value: grams("0.1") });
    expect(ctx.pool.poolData().protocolFeeBps).toEqual(2);

    // the new rate is applied to swaps
    swapTon(ctx.dex, ctx.user, ctx.pool.address, grams("1"), exactIn(0));
    expect(ctx.pool.protocolFeeOf(ctx.dex.tonVault.address)).toEqual(
        mulDivFloor(grams("1"), 2, FEE_PRECISION),
    );

    // and it cannot go back up
    val res3 = ctx
        .dex
        .factory
        .sendFactorySetPoolFee(owner, 3, ctx.pool.address, 5, { value: grams("0.1") });
    expect(res3).toHaveFailedTx({ to: ctx.pool.address, exitCode: PROTOCOL_FEE_CAN_ONLY_DECREASE });

    // zero disables the protocol share; LPs still get the whole 0.3%
    ctx.dex.factory.sendFactorySetPoolFee(owner, 4, ctx.pool.address, 0, { value: grams("0.1") });
    val before = ctx.pool.protocolFeeOf(ctx.dex.tonVault.address);
    swapTon(ctx.dex, ctx.user, ctx.pool.address, grams("1"), exactIn(0));
    expect(ctx.pool.protocolFeeOf(ctx.dex.tonVault.address)).toEqual(before);
}

get fun `test only owner can set pool fee`() {
    val ctx = setupAdmin();
    val attacker = testing.treasury("attacker");
    val res = ctx
        .dex
        .factory
        .sendFactorySetPoolFee(attacker.address, 1, ctx.pool.address, 0, { value: grams("0.1") });
    expect(res).toHaveFailedTx({ to: ctx.dex.factory.address, exitCode: NOT_FACTORY_OWNER });
    expect(ctx.pool.poolData().protocolFeeBps).toEqual(DEFAULT_PROTOCOL_FEE_BPS);
}

get fun `test two step ownership transfer`() {
    val ctx = setupAdmin();
    val owner = ctx.dex.owner;
    val next = testing.treasury("nextOwner");
    val attacker = testing.treasury("attacker");

    val r1 = ctx
        .dex
        .factory
        .sendChangeFactoryOwner(attacker.address, 1, attacker.address, { value: grams("0.05") });
    expect(r1).toHaveFailedTx({ to: ctx.dex.factory.address, exitCode: NOT_FACTORY_OWNER });

    val r2 = ctx.dex.factory.sendClaimFactoryOwnership(next.address, 1, { value: grams("0.05") });
    expect(r2).toHaveFailedTx({ to: ctx.dex.factory.address, exitCode: NOT_PENDING_OWNER });

    ctx
        .dex
        .factory
        .sendChangeFactoryOwner(owner.address, 2, next.address, { value: grams("0.05") });
    expect(ctx.dex.factory.owner()).toEqual(owner.address);
    expect(ctx.dex.factory.pendingOwner()!).toEqual(next.address);

    val r3 = ctx
        .dex
        .factory
        .sendClaimFactoryOwnership(attacker.address, 2, { value: grams("0.05") });
    expect(r3).toHaveFailedTx({ to: ctx.dex.factory.address, exitCode: NOT_PENDING_OWNER });

    ctx.dex.factory.sendClaimFactoryOwnership(next.address, 3, { value: grams("0.05") });
    expect(ctx.dex.factory.owner()).toEqual(next.address);
    expect(ctx.dex.factory.pendingOwner() == null).toBeTrue();

    // the old owner lost its rights
    val r4 = ctx
        .dex
        .factory
        .sendFactorySetPoolFee(owner.address, 4, ctx.pool.address, 0, { value: grams("0.1") });
    expect(r4).toHaveFailedTx({ to: ctx.dex.factory.address, exitCode: NOT_FACTORY_OWNER });
    val r5 = ctx
        .dex
        .factory
        .sendFactorySetPoolFee(next.address, 5, ctx.pool.address, 0, { value: grams("0.1") });
    expect(r5).toHaveSuccessfulTx<SetProtocolFee>({ to: ctx.pool.address });
}
