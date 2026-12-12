import "@acton/emulation/network"
import "@acton/emulation/testing"
import "@acton/testing/expect"
import "@wrappers/AmmPool.gen"
import "@wrappers/Factory.gen"
import "@wrappers/JettonVault.gen"
import "@wrappers/TonVault.gen"
import "@contracts/common/errors"
import "@contracts/common/messages"
import "@contracts/common/storage"
import "test-utils"

get fun `test factory deploys ton vault and jetton vault via TEP-89`() {
    val dex = deployDex();
    val admin = testing.treasury("admin");
    val jetton = dex.addJetton(admin, "JETA");

    expect(dex.factory.owner()).toEqual(dex.owner.address);
    expect(testing.isDeployed(dex.tonVault.address)).toBeTrue();
    expect(jetton.vault.vaultInfo().jettonMaster).toEqual(jetton.minter);
}

get fun `test second init of jetton vault returns value`() {
    val dex = deployDex();
    val admin = testing.treasury("admin");
    val jetton = dex.addJetton(admin, "JETA");

    val res = jetton.vault.sendInitJettonVault(admin.address, 7, { value: grams("0.2") });
    expect(res).toHaveTx<ReturnExcessesBack>({ from: jetton.vault.address, to: admin.address });
    expect(res).toNotHaveTx({ from: jetton.vault.address, to: jetton.minter });
}

get fun `test wallet response not from master is rejected`() {
    val dex = deployDex();
    val admin = testing.treasury("admin");
    val attacker = testing.treasury("attacker");
    val minter = deployTestJetton(admin, "JETA");

    val vault = JettonVault.fromStorage({ jettonMaster: minter, jettonWallet: null, config: dex.config });
    vault.deploy(admin.address, { value: grams("0.1") });

    // the attacker tries to register its own address as the vault jetton wallet
    val res = vault.sendResponseWalletAddress(
        attacker.address,
        0,
        attacker.address as any_address,
        null,
        { value: grams("0.1") },
    );
    expect(res).toHaveTx({
        from: attacker.address,
        to: vault.address,
        exitCode: SENDER_IS_NOT_JETTON_MASTER,
    });
    expect(vault.isInitialized()).toBeFalse();

    // the real init still works afterwards
    vault.sendInitJettonVault(admin.address, 0, { value: grams("0.2") });
    expect(vault.vaultInfo().jettonWallet!).toEqual(jettonWalletOf(minter, vault.address));
}

get fun `test jettons sent to uninitialized vault are refunded`() {
    val dex = deployDex();
    val admin = testing.treasury("admin");
    val user = testing.treasury("user");
    val minter = deployTestJetton(admin, "JETB");
    mintTestJetton(minter, admin, user.address, grams("100"));

    // deploy the vault without the TEP-89 init message (same address as via factory)
    val vault = JettonVault.fromStorage({ jettonMaster: minter, jettonWallet: null, config: dex.config });
    expect(vault.address).toEqual(dex.factory.jettonVaultAddress(minter));
    expect(
        vault.deploy(admin.address, { value: grams("0.1") }),
    ).toHaveSuccessfulDeploy({ to: vault.address });
    expect(vault.isInitialized()).toBeFalse();

    val swap = SwapRequestAction {
        request: {
            pool: vault.address,
            receiver: null,
            swap: { swapInfo: exactIn(0), parameters: swapParams() },
        },
    };
    val res = sendJettons(
        minter,
        user,
        vault.address,
        grams("10"),
        grams("0.3"),
        swap.toCell(),
    );
    expect(res).toHaveTx({ to: vault.address, exitCode: VAULT_NOT_INITIALIZED });
    expect(jettonBalance(minter, user.address)).toEqual(grams("100"));
    expect(jettonBalance(minter, vault.address)).toEqual(0);
}

get fun `test fake jetton notification gives nothing`() {
    val dex = deployDex();
    val admin = testing.treasury("admin");
    val attacker = testing.treasury("attacker");
    val user = testing.treasury("user");
    val jetton = dex.addJetton(admin, "JETA");
    mintTestJetton(jetton.minter, admin, user.address, grams("1000"));
    provideTonJetton(dex, jetton, user, grams("10"), grams("100"));

    val pool = dex.pool(dex.tonVault.address, jetton.vault.address);
    val reservesBefore = pool.poolData();

    // attacker pretends to be the vault's jetton wallet
    val action = SwapRequestAction {
        request: {
            pool: pool.address,
            receiver: null,
            swap: { swapInfo: exactIn(0), parameters: swapParams() },
        },
    };
    val res = jetton
        .vault
        .sendJettonNotifyToVault(
            attacker.address,
            0,
            grams("100"),
            attacker.address,
            beginCell().storeBool(true).storeRef(action.toCell()).endCell().beginParse(),
            { value: grams("0.5") },
        );
    expect(res).toHaveTx({
        from: attacker.address,
        to: jetton.vault.address,
        exitCode: SENDER_IS_NOT_THE_VAULT_JETTON_WALLET,
    });
    expect(res).toNotHaveTx<SwapIn>({ from: jetton.vault.address });

    val reservesAfter = pool.poolData();
    expect(reservesAfter.lowerReserve).toEqual(reservesBefore.lowerReserve);
    expect(reservesAfter.higherReserve).toEqual(reservesBefore.higherReserve);
}

get fun `test jettons sent to ton vault are refunded`() {
    val dex = deployDex();
    val admin = testing.treasury("admin");
    val user = testing.treasury("user");
    val jetton = dex.addJetton(admin, "JETA");
    mintTestJetton(jetton.minter, admin, user.address, grams("100"));

    val res = sendJettons(
        jetton.minter,
        user,
        dex.tonVault.address,
        grams("10"),
        grams("0.1"),
        null,
    );
    expect(res).toHaveTx({ to: dex.tonVault.address, exitCode: JETTONS_SENT_TO_TON_VAULT });
    expect(jettonBalance(jetton.minter, user.address)).toEqual(grams("100"));
}

get fun `test malformed vault payload is refunded`() {
    val dex = deployDex();
    val admin = testing.treasury("admin");
    val user = testing.treasury("user");
    val jetton = dex.addJetton(admin, "JETA");
    mintTestJetton(jetton.minter, admin, user.address, grams("100"));

    val garbage = beginCell().storeUint(0xdeadbeef, 32).endCell();
    val res = sendJettons(
        jetton.minter,
        user,
        jetton.vault.address,
        grams("10"),
        grams("0.3"),
        garbage,
    );
    expect(res).toHaveTx({ to: jetton.vault.address, exitCode: INVALID_JETTON_VAULT_PAYLOAD });
    expect(jettonBalance(jetton.minter, user.address)).toEqual(grams("100"));
}
