# Liquidity management

The TL-B of every message is in the [README](../README.md#messages-tl-b).

## Providing liquidity

A deposit has two parts, one per asset. Each part is sent to its vault with the same
`(otherVault, otherAmount, contractId)` and the same LP receiver:

- GRAM part: `AddLiquidityPartTon` to the TON vault, value `amountIn + liquidityPartFeeValue()`.
- Jetton part: a jetton transfer to the jetton vault, with forward payload `LpDepositPartAction`
  (`0x64c08bfc`) and `forward_ton_amount >= liquidityPartFeeValue()`.

Each vault deploys or notifies the `LiquidityDeposit` contract with `PartHasBeenDeposited`. Its
address is `Factory.liquidityDepositAddress(...)`, determined by the sorted vaults, both amounts,
the LP receiver and `contractId`. Use a new `contractId` for parallel deposits. When both sides
are filled, the deposit sends `NotifyPoolAboutLiquidityDeposit` to the pool (deploying the pool on
first use) and destroys itself.

The pool then does one of the following:

- **First deposit**: mints `sqrt(a * b) - 1000` LP. 1000 units (`MINIMUM_LIQUIDITY`) are locked
  forever. If `sqrt(a * b) <= 1000`, both parts are refunded (`INSUFFICIENT_INITIAL_LIQUIDITY`).
- **Later deposits**: takes the amounts in the pool ratio. The side in excess is refunded, and
  LP is minted in proportion to what was taken.
- Fails with a refund of both parts and `payload_on_failure` when `lpTimeout` has passed or the
  amount taken from a side would be below that side's `minAmountToDeposit` (slippage).

LP is minted to the receiver's `LpJettonWallet` (bounceable mint; on bounce the pool rolls back
`totalSupply`). The fee value left over goes with the mint as excesses.

### Cancel and duplicates

- `CancelLiquidityDeposit` to the deposit contract refunds the filled parts. The LP receiver can
  cancel at any time. Anyone else can cancel only after the latest `lpTimeout` of the filled
  parts (`CANCEL_NOT_ALLOWED` before that).
- If the same side is sent twice, the second part is refunded at once and the deposit carries on.

## Withdrawing

The LP owner sends `LpWithdrawViaJettonBurn` (`0x595f07bc`) to its own LP wallet with value
`>= Factory.withdrawFeeValue()`. If the value is too low, the wallet rejects the burn and nothing
changes. Otherwise the wallet burns the LP and sends a bounceable
`LiquidityWithdrawViaBurnNotification` to the pool. The pool pays out
`jettonAmount * reserve / totalSupply` of each side through the vaults to
`parameters.receiver`. The checks are the timeout, `lowerAmountMin` and `higherAmountMin`. When a
check fails, the notification bounces and the LP wallet restores the balance.

## LP jetton

The pool is a TEP-74 minter: `get_jetton_data()` (non-mintable, on-chain metadata "Teledex LP",
`TDX-LP`, 9 decimals) and `get_wallet_address(owner)`. LP wallets support standard `transfer`, so
LP tokens can be moved and traded.
