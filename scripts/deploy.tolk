import "@acton/build"
import "@acton/io"
import "@acton/emulation/network"
import "@acton/emulation/scripts"

import "@contracts/Factory"
import "@wrappers/Factory.gen"
import "@contracts/common/config"

// Deploys the Teledex Factory (with the code of every contract) and the TON vault.
// Emulation: `acton script scripts/deploy.tolk`
// Testnet:   `acton script scripts/deploy.tolk --net testnet` (wallet "deployer" from wallets.toml)
// The deployer wallet becomes the factory owner (protocol fee receiver / admin).
fun main() {
    val deployer = scripts.wallet("deployer");

    val factory = Factory.fromStorage({
        owner: deployer.address,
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

    println("Deploying Teledex Factory to {}", factory.address);
    val deployRes = factory.deploy(deployer.address, { value: grams("0.1") });
    if (deployRes.waitForFirstTransaction() == null) {
        println("Factory deploy was not confirmed");
        return;
    }

    val tonVaultAddress = factory.tonVaultAddress();
    println("Deploying TON vault to {}", tonVaultAddress);
    val vaultRes = factory.sendDeployTonVault(deployer.address, 0, { value: grams("0.1") });
    if (vaultRes.waitForTrace() == null) {
        println("TON vault deploy was not confirmed");
        return;
    }

    val configCell = factory.dexConfig();
    val config = DexConfig.fromCell(configCell);
    println("");
    println("Factory:   {}", factory.address);
    println("Owner:     {}", factory.owner());
    println("TON vault: {}", tonVaultAddress);
    println("DexConfig hash: {}", configCell.hash());
    println("  factory:              {}", config.factory);
    println("  ammPoolCode hash:     {}", config.ammPoolCode.hash());
    println("  liquidityDeposit hash: {}", config.liquidityDepositCode.hash());
    println("  lpWalletCode hash:    {}", config.lpWalletCode.hash());
}
