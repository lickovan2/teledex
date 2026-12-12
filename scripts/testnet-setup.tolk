import "@acton/build"
import "@acton/io"
import "@acton/emulation/network"
import "@acton/emulation/scripts"

import "@contracts/Factory"
import "@wrappers/Factory.gen"
import "@wrappers/TonVault.gen"
import "@wrappers/AmmPool.gen"
import "@contracts/common/config"
import "@contracts/common/messages"

// Test liquidity for testnet: two reference jettons (contracts/test-jetton), their vaults and
// GRAM/jetton pools. Run after scripts/deploy.tolk with the same "deployer" wallet:
//   acton script scripts/testnet-setup.tolk --net testnet
// Pool price: 1 GRAM = JETTONS_PER_GRAM test tokens.

const GRAM_PER_POOL = grams("1")
const JETTONS_PER_GRAM = 100
const MINT_AMOUNT = grams("1000000") // 9 decimals
const LP_FORWARD_TON = grams("0.15")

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

// TEP-64 on-chain content: 0x00 + dict sha256(key) -> ^(0x00 + snake string)
struct OnchainContent {
    prefix: uint8
    data: map<uint256, cell>
}

fun snake(s: string): cell {
    return beginCell().storeUint(0, 8).storeString(s).endCell();
}

fun jettonMetadata(name: string, symbol: string, image: string): cell {
    var data: map<uint256, cell> = [];
    data.set("name".sha256(), snake(name));
    data.set("symbol".sha256(), snake(symbol));
    data.set("decimals".sha256(), snake("9"));
    data.set("image".sha256(), snake(image));
    data.set("description".sha256(), snake("Teledex testnet token"));
    return OnchainContent { prefix: 0, data }.toCell();
}

fun deployTestJetton(admin: address, name: string, symbol: string, image: string): address {
    val stateInit = ContractState {
        code: build("JettonMinter"),
        data: TjMinterStorage {
            totalSupply: 0,
            adminAddress: admin,
            nextAdminAddress: null,
            metadata: jettonMetadata(name, symbol, image),
        }.toCell(),
    };
    val minter = AutoDeployAddress { workchain: BASECHAIN, stateInit }.calculateAddress();
    println("Jetton {} -> {}", symbol, minter);
    val res = net.send(
        admin,
        createMessage({ bounce: false, value: grams("0.1"), dest: { workchain: BASECHAIN, stateInit }, body: TopUpTons {} }),
    );
    res.waitForTrace();
    return minter;
}

fun mint(minter: address, admin: address, amount: coins) {
    val res = net.send(
        admin,
        createMessage({
            bounce: false,
            value: grams("0.15"),
            dest: minter,
            body: TjMint {
                queryId: 0,
                mintRecipient: admin,
                tonAmount: grams("0.05"),
                internalTransferMsg: TjInternalTransfer {
                    queryId: 0,
                    jettonAmount: amount,
                    transferInitiator: null,
                    sendExcessesTo: admin,
                    forwardTonAmount: 0,
                    forwardPayload: createSliceWithOneZeroBit(),
                }.toCell(),
            },
        }),
    );
    res.waitForTrace();
}

fun setupPool(factory: Factory, tonVault: TonVault, owner: address, minter: address, contractId: uint64) {
    val jettonVault = factory.jettonVaultAddress(minter);
    println("  vault {}", jettonVault);
    factory.sendDeployJettonVault(owner, 0, minter, { value: grams("0.1") }).waitForTrace();

    val jettonAmount = GRAM_PER_POOL * JETTONS_PER_GRAM;
    val params = LpAdditionalParams { minAmountToDeposit: 0, lpTimeout: 0, payloadOnSuccess: null, payloadOnFailure: null };

    tonVault
        .sendAddLiquidityPartTon(
            owner,
            GRAM_PER_POOL,
            { otherVault: jettonVault, otherAmount: jettonAmount, contractId },
            params,
            null,
            { value: GRAM_PER_POOL + LP_FORWARD_TON, bounce: true },
        )
        .waitForTrace();

    val action = LpDepositPartAction {
        destination: { otherVault: tonVault.address, otherAmount: GRAM_PER_POOL, contractId },
        additionalParams: params.toCell(),
        lpTokensReceiver: null,
    };
    val wallet: address = net.runGetMethod(minter, "get_wallet_address", [owner]);
    net.send(
        owner,
        createMessage({
            bounce: true,
            value: LP_FORWARD_TON + grams("0.05"),
            dest: wallet,
            body: AskToTransfer {
                queryId: 0,
                jettonAmount,
                transferRecipient: jettonVault,
                sendExcessesTo: owner,
                customPayload: null,
                forwardTonAmount: LP_FORWARD_TON,
                forwardPayload: beginCell().storeBool(true).storeRef(action.toCell()).endCell().beginParse(),
            },
        }),
    ).waitForTrace();

    val pool = AmmPool.fromAddress(factory.poolAddress(tonVault.address, jettonVault));
    val data = pool.poolData();
    println("  pool {}: reserves {} / {}, LP supply {}", pool.address, data.lowerReserve, data.higherReserve, data.totalSupply);
}

// deployFactory = true also deploys the Factory and the TON vault (needed for emulation runs)
fun main(deployFactory: bool) {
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
    println("Factory {}", factory.address);
    if (deployFactory) {
        factory.deploy(deployer.address, { value: grams("0.1") }).waitForTrace();
        factory.sendDeployTonVault(deployer.address, 0, { value: grams("0.1") }).waitForTrace();
    }
    val tonVault = TonVault.fromAddress(factory.tonVaultAddress());

    val tusd = deployTestJetton(deployer.address, "Teledex Test USD", "TUSD", "https://raw.githubusercontent.com/lickovan2/teledex/main/app/public/tokens/tusd.png");
    mint(tusd, deployer.address, MINT_AMOUNT);
    setupPool(factory, tonVault, deployer.address, tusd, 1);

    val tcat = deployTestJetton(deployer.address, "Teledex Test Cat", "TCAT", "https://raw.githubusercontent.com/lickovan2/teledex/main/app/public/tokens/tcat.png");
    mint(tcat, deployer.address, MINT_AMOUNT);
    setupPool(factory, tonVault, deployer.address, tcat, 2);

    println("");
    println("TUSD: {}", tusd);
    println("TCAT: {}", tcat);
}
