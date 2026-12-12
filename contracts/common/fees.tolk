import "@stdlib/gas-payments"

// Compute gas budgets per protocol step, calibrated by tests/gas.test.tolk:
// measured worst case (in comments) + ~20% headroom.
const GAS_VAULT_SWAP_REQUEST = 9000 // 7086
const GAS_POOL_SWAP = 14500 // 11785
const GAS_VAULT_PAYOUT = 6500 // 5428
const GAS_VAULT_LP_PART = 9000 // 7423
const GAS_LP_DEPOSIT = 8000 // 6469
const GAS_POOL_LIQUIDITY = 16500 // 13610
const GAS_LP_WALLET_RECEIVE = 9000 // 7492
const GAS_LP_WALLET_BURN = 5500 // 4561
const GAS_POOL_WITHDRAW = 13000 // 10704 (also covers protocol fee collection)

// Conservative upper bound of an internal protocol message size
const PROTOCOL_MSG_BITS = 4000
const PROTOCOL_MSG_CELLS = 10

// TON that must arrive at a jetton wallet to complete a payout transfer
// (wallet -> receiver wallet deploy + excesses). Unused part returns to the receiver.
const JETTON_TRANSFER_VALUE = grams("0.05")

// Storage reserve kept on an LP jetton wallet when it is deployed
const LP_WALLET_STORAGE_VALUE = grams("0.01")

@inline
fun protocolFwdFee(): coins {
    return calculateForwardFee(BASECHAIN, PROTOCOL_MSG_BITS, PROTOCOL_MSG_CELLS);
}

// Value needed by one vault payout (TON or jetton; jetton is the most expensive)
@inline
fun payoutCost(): coins {
    return calculateGasFee(BASECHAIN, GAS_VAULT_PAYOUT) + protocolFwdFee() + JETTON_TRANSFER_VALUE;
}

// Value needed after the vault for `hops` pool steps and `payouts` vault payouts
fun swapCost(hops: int, payouts: int): coins {
    return hops * (calculateGasFee(BASECHAIN, GAS_POOL_SWAP) + protocolFwdFee()) +
        payouts * payoutCost();
}

// Value needed after the vault for one liquidity part. Each part must be able to pay for
// the whole flow alone (deposit contract -> pool -> LP mint, or two refunds on failure).
fun liquidityPartCost(): coins {
    return calculateGasFee(BASECHAIN, GAS_LP_DEPOSIT) +
        calculateGasFee(BASECHAIN, GAS_POOL_LIQUIDITY) +
        calculateGasFee(BASECHAIN, GAS_LP_WALLET_RECEIVE) +
        3 * protocolFwdFee() +
        LP_WALLET_STORAGE_VALUE +
        2 * payoutCost();
}

// Value a burn notification must bring to the pool: its own gas and two payouts
fun withdrawCost(): coins {
    return calculateGasFee(BASECHAIN, GAS_POOL_WITHDRAW) + 2 * payoutCost();
}

// Keep a little balance on pools so they never run into storage debt
const MIN_POOL_BALANCE = grams("0.01")

@inline
fun keepPoolBalance() {
    reserveGramsOnBalance(MIN_POOL_BALANCE, RESERVE_MODE_AT_MOST);
}
