# Swaps

The TL-B of every message is in the [README](../README.md#messages-tl-b). This page covers the
flow and what happens on failure.

## Flow

1. The user sends the input asset to its vault:
   - GRAM: `SwapRequestTon { amount, ^SwapRequest }` to the TON vault, with value
     `amount + Factory.swapFeeValue(hops, exactOut)`.
   - Jetton: a TEP-74 transfer to the jetton vault, with `forward_ton_amount >= swapFeeValue(...)`.
     The forward payload is `SwapRequestAction` (`0xbfa68001`), either inline (`0` bit) or in a
     ref (`1` bit + ref).
2. The vault checks the value (`NOT_ENOUGH_VALUE_FOR_FEES` / `GAS_LOW_FOR_ACTION`). It keeps the
   asset and sends `SwapIn` to `SwapRequest.pool`.
3. The pool checks that the sender is one of its vaults, or the previous pool of a multihop route
   with the right out-vault. Then it checks the timeout and computes the result:
   - exact-in: `out = R_out - ceil(R_out * R_in / (R_in + in * 0.997))`
   - exact-out: `in = ceil(R_in * out * 10000 / ((R_out - out) * 9970))`
   - protocol fee `floor(in * protocolFeeBps / 10000)` goes to the protocol counter. The reserves
     grow by `in - protocolFee`, so `k` never decreases.
4. The pool sends `PayoutFromPool` to the out-vault, or `SwapIn` to the next pool. The vault pays
   the receiver: GRAM as `PayoutFromTonVault { body }`, jettons as a transfer with
   `forward_ton_amount = 1` and the payload when there is one. Unused fee value goes to the
   receiver along with the payout.

`receiver = addr_none` means the receiver is the asset sender: the jetton `transfer_initiator`, or
the sender of `SwapRequestTon`.

## Failures

| Situation | Result |
|---|---|
| GRAM request with too little value | the vault throws, the message bounces back in full |
| jetton request with too little forward value, or an unparsable payload | the vault returns the jettons to the `transfer_initiator` |
| jettons sent to the TON vault, or to an uninitialized jetton vault | jettons returned |
| pool not deployed | **asset stays in the vault**: check the pool account before swapping |
| timeout passed, `min_amount_out` not met, exact-out above reserves or too little input | the pool pays the input back to the receiver with `payload_on_failure` |
| a later multihop hop fails | the receiver gets the asset of the last successful hop with `payload_on_failure`; earlier hops stay executed |

Refunds go to the `receiver` (the asset sender by default), not to a third party.

## Exact-out

Exact-out is single-hop. The pool takes `expectedIn(inVault, out)`. The rest of the input goes
back to `cashback_address` (the receiver if null) as a second payout. That is why
`swapFeeValue(1, true)` covers two payouts.

## Multihop

```
SwapRequest.pool = P1, swap = exact_in(min1, ^SwapStep{ P2, min2, ^SwapStep{ P3, min3, null } })
```

Each hop is an ordinary `SwapIn` from the previous pool. It carries
`MultihopInfo { lowerVault, higherVault, outVault }`, so the next pool can verify the sender by
recomputing its address. One fee value pays for all hops:
`swapFeeValue(N, false) = vault gas + N * (pool gas + forward fee) + 1 payout`.
