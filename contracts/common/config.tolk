// Teledex global configuration.
//
// One cell that every protocol contract carries in its storage. All deterministic
// addresses (pools, liquidity deposits, LP wallets, vaults) are derived from it,
// so contracts can authenticate each other purely by recomputing StateInit.
struct DexConfig {
    // Teledex Factory: protocol admin (collects protocol fee, can only lower it)
    factory: address
    ammPoolCode: cell
    liquidityDepositCode: cell
    lpWalletCode: cell
}

// Swap fee: 30 bps total, of which `protocolFeeBps` (5 by default) is accumulated
// for the protocol, and the rest stays in reserves for liquidity providers.
const TOTAL_FEE_BPS = 30
const DEFAULT_PROTOCOL_FEE_BPS = 5
const FEE_PRECISION = 10000

// LP tokens locked forever on the first deposit (Uniswap v2 MINIMUM_LIQUIDITY)
const MINIMUM_LIQUIDITY = 1000
