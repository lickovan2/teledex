# Teledex

Teledex is a constant-product AMM (Uniswap V2 math) on TON, written in Tolk and tested with
[Acton](https://github.com/ton-blockchain/acton). It swaps GRAM (the native TON coin) and any TEP-74
jetton. It supports exact-in and exact-out swaps and multihop routes through several pools in one
transaction chain.

The design follows [T-Dex](https://github.com/tact-lang/dex) and its Tolk port. Teledex adds a
protocol fee, a factory with admin functions, TEP-89 jetton vault initialization, get-methods for
clients and calibrated gas checks.

- Swap fee: **0.30%** of the input. **0.25%** goes to LPs (stays in the reserves). **0.05%** is the
  protocol fee (kept outside the reserves, collected by the factory owner).
- The protocol fee can only be **lowered**, per pool (down to 0). It can never go up.
- No upgrades: contract code is fixed at deploy time.
- `MINIMUM_LIQUIDITY = 1000` LP units are locked on the first deposit of every pool.

## Architecture

```
            user                                    user
             |  SwapRequestTon / AddLiquidityPartTon   |  jetton transfer + forward payload
             v                                          v
        +----------+                             +-------------+
        | TonVault |                             | JettonVault |  (one per jetton, TEP-89 init)
        +----------+                             +-------------+
             |  SwapIn                                  |  SwapIn / PartHasBeenDeposited
             v                                          v
        +---------+   SwapIn (multihop)    +---------+      +------------------+
        | AmmPool | ---------------------> | AmmPool |      | LiquidityDeposit | (one per deposit,
        +---------+                        +---------+      +------------------+  self-destructs)
             |  PayoutFromPool                                   | NotifyPoolAboutLiquidityDeposit
             v                                                   v
        vault -> receiver (GRAM or jetton transfer)          AmmPool -> LpJettonWallet (mint)
```

| Contract | Role |
|---|---|
| `Factory` | Holds the code of every contract. Deploys vaults. Owner collects protocol fees, lowers pool fees and transfers ownership in two steps. Address-computing and fee get-methods. |
| `TonVault` | Holds the GRAM of all pools. Entry point for GRAM swaps and GRAM liquidity parts. Pays out GRAM. |
| `JettonVault` | One per jetton. Holds that jetton for all pools. Entry point through jetton transfer notifications. It learns its own jetton wallet through TEP-89 `provide_wallet_address`, and the reply is accepted only from the jetton master. |
| `AmmPool` | One per vault pair, with vaults sorted by address hash. Keeps reserves and protocol fees and does the swap math. It is also the LP jetton minter (TEP-74 getters, metadata "Teledex LP" / `TDX-LP`). Holds no assets, only accounting. |
| `LiquidityDeposit` | Temporary contract that collects both parts of a deposit, then notifies the pool and destroys itself. Can be cancelled. |
| `LpJettonWallet` | TEP-74 wallet for LP tokens. Burning LP withdraws liquidity. |

All addresses are deterministic from the shared `DexConfig` cell (factory address + pool, deposit
and LP wallet codes). Every contract verifies its sender by recomputing the address. Protocol
messages are non-bounceable. The only bounceable ones are LP mint (the pool rolls back supply) and
LP burn notification (the wallet restores the balance).

## Using it as a client

### Addresses (Factory get-methods)

| Get-method | Returns |
|---|---|
| `tonVaultAddress()` | TON vault |
| `jettonVaultAddress(jettonMaster)` | jetton vault (deploy it with `DeployJettonVault` if not active) |
| `poolAddress(vaultA, vaultB)` | pool, vaults in any order |
| `liquidityDepositAddress(vaultA, vaultB, amountA, amountB, lpReceiver, contractId)` | deposit contract |
| `dexConfig()` | the `DexConfig` cell |
| `owner()`, `pendingOwner()` | admin |
| `swapFeeValue(hops, exactOut)` | minimal fee value for a swap (see below) |
| `liquidityPartFeeValue()` | minimal fee value for one liquidity part |
| `withdrawFeeValue()` | minimal value for an LP burn |

The pool get-methods are `poolData()`, `expectedOut(inVault, inAmount)` and
`expectedIn(inVault, exactOutAmount)`, plus TEP-74 `get_jetton_data()` and
`get_wallet_address(owner)`. `poolData()` returns the lower/higher vault and reserve, `totalSupply`,
`protocolFeeBps` and the lower/higher protocol fee. `expectedOut` and `expectedIn` return exactly
what a swap gets or needs at the current reserves, rounded in favor of the pool.

The jetton vault get-methods are `vaultInfo()` (jettonMaster, jettonWallet) and `isInitialized()`.
The `LiquidityDeposit` get-method is `status()` (which side is filled). LP wallets have TEP-74
`get_wallet_data()`.

**Check that the pool is deployed before swapping.** A vault cannot validate a pool address
without its init data. A `SwapIn` to a non-existent pool is non-bounceable, so the asset stays in
the vault.

### How much GRAM to attach

The vaults check the value against the live gas config and refund anything unused to the
receiver. These are exact thresholds: the tests prove the value is enough and one nanogram less is
rejected. Read them from the factory get-methods. The values below come from the current basechain
config (December 2026) and carry about 20% gas headroom:

| Operation | Minimum (get-method) | Recommended |
|---|---|---|
| GRAM swap, exact-in, N hops | `amount + swapFeeValue(N, false)` = amount + 0.0528 (N=1), +0.00137 per extra hop | amount + 0.1 |
| GRAM swap, exact-out | `amount + swapFeeValue(1, true)` = amount + 0.1036 | amount + 0.15 |
| Jetton swap, exact-in, N hops | `forward_ton_amount >= swapFeeValue(N, false)`; message value = forward_ton_amount + ~0.05 for the jetton wallets | forward 0.1, value 0.15 |
| Jetton swap, exact-out | `forward_ton_amount >= swapFeeValue(1, true)` | forward 0.15, value 0.2 |
| Liquidity part (each of the two) | GRAM: `amountIn + liquidityPartFeeValue()` = amountIn + 0.1157; jetton: forward_ton_amount ≥ 0.1157 | GRAM amountIn + 0.15; jetton forward 0.15, value 0.2 |
| Withdraw (LP burn) | `withdrawFeeValue()` = 0.1033 | 0.15 |
| Deploy jetton vault | — | 0.1 (tests use 0.3) |

If a GRAM message has too little value, the vault throws and the message bounces back in full. If
a jetton transfer has too little `forward_ton_amount`, the vault returns the jettons. If a burn has
too little value, the LP wallet rejects it and the balance is unchanged.

### Messages (TL-B)

Tolk serialization: `coins` = `Grams`. `address` = `MsgAddressInt`. `address?` is stored as
`addr_none` (`00`) when null. `cell?` = `(Maybe ^Cell)`. `Cell<T>` = `^T`.

```tlb
// ---- swaps ----
swap_step#_ pool:MsgAddressInt min_amount_out:Grams next_step:(Maybe ^SwapStep) = SwapStep;
exact_in$0  min_amount_out:Grams next_step:(Maybe ^SwapStep) = SwapInfo;
exact_out$1 cashback_address:MsgAddress exact_out_amount:Grams = SwapInfo;
swap_parameters#_ timeout:uint32 payload_on_success:(Maybe ^Cell) payload_on_failure:(Maybe ^Cell)
    = SwapParameters;                               // timeout: unix time, 0 = no deadline
swap#_ swap_info:SwapInfo parameters:SwapParameters = Swap;
swap_request#_ pool:MsgAddressInt receiver:MsgAddress swap:Swap = SwapRequest;
                                                    // receiver addr_none = asset sender

// GRAM swap: user -> TonVault, value = amount + fees
swap_request_ton#698cba08 amount:Grams action:^SwapRequest = InMsgBody;

// Jetton swap: user's jetton transfer to the JettonVault with forward_payload
//   (Either JettonVaultAction ^JettonVaultAction)
swap_request_action#bfa68001 request:SwapRequest = JettonVaultAction;

// ---- liquidity ----
liquidity_deposit_with_init_data#_ other_vault:MsgAddressInt other_amount:Grams contract_id:uint64
    = LiquidityDepositWithInitData;
lp_additional_params#_ min_amount_to_deposit:Grams lp_timeout:uint32
    payload_on_success:(Maybe ^Cell) payload_on_failure:(Maybe ^Cell) = LpAdditionalParams;

// GRAM part: user -> TonVault, value = amount_in + fees
add_liquidity_part_ton#1b434676 amount_in:Grams destination:LiquidityDepositWithInitData
    additional_params:^LpAdditionalParams lp_tokens_receiver:MsgAddress = InMsgBody;

// Jetton part: forward_payload of a jetton transfer to the JettonVault
lp_deposit_part_action#64c08bfc destination:LiquidityDepositWithInitData
    additional_params:^LpAdditionalParams lp_tokens_receiver:MsgAddress = JettonVaultAction;

// lp receiver (any time) or anyone (after lp_timeout) -> LiquidityDeposit
cancel_liquidity_deposit#6b8a4c19 query_id:uint64 = InMsgBody;

// ---- withdraw: owner -> own LpJettonWallet ----
liquidity_withdraw_parameters#_ lower_amount_min:Grams higher_amount_min:Grams timeout:uint32
    receiver:MsgAddressInt liquidity_withdraw_payload:(Maybe ^Cell) = LiquidityWithdrawParameters;
lp_withdraw_via_jetton_burn#595f07bc query_id:uint64 jetton_amount:Grams
    send_excesses_to:MsgAddress parameters:^LiquidityWithdrawParameters = InMsgBody;

// ---- vault payouts (what the receiver gets) ----
payout_from_ton_vault#2d8b123a body:(Maybe ^Cell) = InMsgBody;   // GRAM payout, body = payload
// jetton payouts are standard TEP-74 transfers; payload in the transfer notification

// ---- factory ----
deploy_jetton_vault#45d2a7c3 query_id:uint64 jetton_master:MsgAddressInt = InMsgBody;  // anyone
deploy_ton_vault#45d2a7c4 query_id:uint64 = InMsgBody;                                 // anyone
factory_collect_fees#5a1f3c88 query_id:uint64 pool:MsgAddressInt receiver:MsgAddressInt
    = InMsgBody;                                                                      // owner
factory_set_pool_fee#7e2b4d96 query_id:uint64 pool:MsgAddressInt new_protocol_fee_bps:uint16
    = InMsgBody;                                                         // owner, only lower
change_factory_owner#0c4e8a27 query_id:uint64 new_owner:MsgAddressInt = InMsgBody;  // owner
claim_factory_ownership#9b3f1d65 query_id:uint64 = InMsgBody;               // pending owner
```

For multihop, put the first pool in `SwapRequest.pool` and chain the next pools in
`exact_in.next_step`. Each `min_amount_out` is checked at its own hop. If a hop fails, the receiver
gets the asset of the last successful hop together with `payload_on_failure`. Exact-out is
single-hop: the unused input goes back to `cashback_address`, or to the receiver if that is null.

### Internal opcodes

| Opcode | Message | Path |
|---|---|---|
| `0xac2f5a38` | `SwapIn` | vault → pool, pool → pool (multihop) |
| `0x074f7a60` | `PayoutFromPool` | pool → vault |
| `0xe7a3475f` | `PartHasBeenDeposited` | vault → LiquidityDeposit |
| `0x642b7d07` | `NotifyPoolAboutLiquidityDeposit` | LiquidityDeposit → pool |
| `0x3e9d7a54` | `RefundLiquidityPart` | LiquidityDeposit → pool (cancel/refund) |
| `0x178d4519` | LP `internal_transfer` | pool → LP wallet (mint), LP wallet → LP wallet |
| `0x7bdd97de` | `LiquidityWithdrawViaBurnNotification` | LP wallet → pool |
| `0x2fa7b5e1` | `InitJettonVault` | factory → jetton vault |
| `0x4c5b9e32` | `CollectProtocolFees` | factory → pool |
| `0x1d2e6f73` | `SetProtocolFee` | factory → pool |

Error codes are in `contracts/common/errors.tolk`.

## Development

Acton has no Windows build. `tools/sync.sh` mirrors the tree to a Linux host and runs Acton there,
and `tools/pull.sh` brings back the files that `fmt`, `check --fix` or `wrapper` rewrote.

```shell
acton build
acton test                                      # 55 tests
acton test --snapshot build/gas-baseline.json   # gas snapshot
acton check                                     # 0 warnings
acton fmt
acton wrapper --all
acton script scripts/deploy.tolk                # emulated deploy of Factory + TON vault
acton script scripts/deploy.tolk --net testnet  # real deploy (wallet "deployer")
```

Test suites in `tests/` (shared fixture `tests/test-utils.tolk`, test jetton from
acton-contracts jetton-v2.1):

- `vault.test.tolk`: TEP-89 init, rejecting a wallet reply that is not from the master, refunds
  from an uninitialized vault, fake notifications, malformed payloads.
- `liquidity.test.tolk`: GRAM+jetton and jetton+jetton deposits, `MINIMUM_LIQUIDITY`, skewed
  ratio, slippage, timeout, cancel, duplicate part, withdraw via burn, bounce on failed withdraw,
  LP metadata and transfers.
- `swap.test.tolk`: exact-in in all directions, inline and ref payloads, exact-out with
  cashback, `min_amount_out`, timeout, 2- and 3-pool multihop and a failure in the middle, fake
  pools and vaults, the invariant that k never decreases, and too-little-value checks on every
  entry.
- `admin.test.tolk`: protocol fee is exactly `floor(amountIn * 5 / 10000)` and kept outside the
  reserves, fee collection, fee only decreases, two-step ownership.
- `gas.test.tolk`: worst-case gas of every step stays below its budget in
  `contracts/common/fees.tolk`, and the factory fee getters are exact thresholds.

More detail on flows and failure semantics: [dev-docs/swap.md](dev-docs/swap.md),
[dev-docs/liquidity.md](dev-docs/liquidity.md), [dev-docs/SPEC.md](dev-docs/SPEC.md).

## License

MIT
