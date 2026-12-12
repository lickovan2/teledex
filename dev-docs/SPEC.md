# Teledex development notes

## Message handling

### Non-bounceable protocol messages

Internal protocol messages (vault → pool, pool → pool, pool → vault, vault → deposit,
deposit → pool, factory → pool) are **non-bounceable**:

1. A bounced body keeps only 256 bits, too few to hold the recipient of the funds.
2. Every receiver authenticates its sender by recomputing the address from `DexConfig`, so a
   valid protocol message can fail only for business reasons. Those cases are handled
   explicitly, by refunding through the vaults.
3. With non-bounceable incoming value, storage fees are simply paid from it.

There are two exceptions, both carrying a jetton amount that has to be restored on failure:

- LP mint (`pool → LpJettonWallet`, `internal_transfer`): on bounce the pool lowers
  `totalSupply` back.
- LP burn notification (`LpJettonWallet → pool`): on bounce the wallet restores its balance.

### Value accounting

- Vaults check the incoming value against `contracts/common/fees.tolk`. The budgets there are the
  measured worst-case gas plus ~20%, verified by `tests/gas.test.tolk`. The cost of all later
  steps is collected upfront, so nothing can stop halfway for lack of gas.
- Mode 64 (`CARRY_ALL_REMAINING_MESSAGE_VALUE`) does **not** subtract value already sent by earlier
  actions in the same transaction. When a handler sends two messages, the first one sends a fixed
  value (`halfOfValue(inValue)`, REGULAR mode). The last one uses `keepPoolBalance()`
  (`RESERVE_AT_MOST MIN_POOL_BALANCE`) followed by `SEND_MODE_CARRY_ALL_BALANCE`. Pools hold no
  assets, so their whole balance is fee value.
- The TON vault reserves `original_balance + amount` before forwarding, so swapped or deposited
  GRAM never leaves with the fee value.
- `LiquidityDeposit` sends its last message with `CARRY_ALL_BALANCE | DESTROY`. It is single-use.

### Jetton vault initialization (TEP-89)

`Factory.DeployJettonVault` deploys the vault with `InitJettonVault`. The vault sends
`provide_wallet_address` to the jetton master and accepts `take_wallet_address` only from that
master. Until then, every incoming transfer is refunded (`VAULT_NOT_INITIALIZED`). A second init
just returns the value.

### Payload parsing

The forward payload of a jetton notification is `(Either JettonVaultAction ^JettonVaultAction)`.
Parsing runs inside `try/catch`. Any malformed payload, including an unknown opcode, refunds the
jettons (`INVALID_JETTON_VAULT_PAYLOAD`) instead of keeping them.

## Admin

- `Factory` owner: `FactoryCollectFees` (pool pays both protocol fee counters to a receiver),
  `FactorySetPoolFee` (pool accepts only `new <= current`) and `ChangeFactoryOwner` followed by
  `ClaimFactoryOwnership` from the new owner.
- Pools accept admin messages only from the factory (`SENDER_IS_NOT_FACTORY`).
- There is no code upgrade path and no way to touch reserves.
