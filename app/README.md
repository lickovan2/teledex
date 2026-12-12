# Teledex web app

Swap, liquidity and pools UI for the Teledex contracts (Vite + React + TonConnect).

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static files in dist/
```

- `src/config.ts` — Factory address per network (empty until deployed), toncenter endpoints, attached gas values.
  `?net=testnet` switches the network, `?factory=<address>` overrides the Factory for testing.
- `src/teledex.ts` — addresses and quotes via get-methods, message bodies for swaps, liquidity and withdrawals.
- `src/wrappers/*.gen.ts` — generated from the contracts: `acton wrapper <Contract> --ts`. Do not edit by hand.

Routing: direct pool, otherwise two hops through GRAM. Only deployed pools are used — a swap sent to a
pool that does not exist stays in the vault (see the root README).
