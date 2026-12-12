import { Address, toNano } from '@ton/core'

export type Network = 'mainnet' | 'testnet'

export interface NetworkConfig {
  // Teledex Factory; empty until the contracts are deployed in this network
  factory: string
  toncenter: string
  explorer: string
}

export const NETWORKS: Record<Network, NetworkConfig> = {
  mainnet: {
    factory: '',
    toncenter: 'https://toncenter.com/api/v2/jsonRPC',
    explorer: 'https://tonviewer.com',
  },
  testnet: {
    factory: '',
    toncenter: 'https://testnet.toncenter.com/api/v2/jsonRPC',
    explorer: 'https://testnet.tonviewer.com',
  },
}

// ?net=testnet switches the whole app; ?factory=<addr> overrides the factory (for testing)
const params = new URLSearchParams(location.search)
export const NETWORK: Network = params.get('net') === 'testnet' ? 'testnet' : 'mainnet'
export const CONFIG: NetworkConfig = {
  ...NETWORKS[NETWORK],
  factory: params.get('factory') ?? NETWORKS[NETWORK].factory,
}

export const FACTORY: Address | null = CONFIG.factory ? Address.parse(CONFIG.factory) : null

// GRAM attached to protocol messages for gas; the unused part returns to the user.
// Measured thresholds (Factory get-methods swapFeeValue / liquidityPartFeeValue / withdrawFeeValue)
// plus a margin: swap 0.0528, extra hop +0.0014, liquidity part 0.1157, withdraw 0.1033.
export const GAS = {
  tonSwapExtra: toNano('0.1'), // on top of the swapped amount
  jettonSwapForward: toNano('0.1'), // forward_ton_amount of the jetton transfer
  jettonSwapValue: toNano('0.15'), // total value of the jetton transfer message
  hopExtra: toNano('0.01'), // per additional multihop step
  liquidityPartExtra: toNano('0.15'), // GRAM part: on top of the amount; jetton part: forward_ton_amount
  liquidityJettonValue: toNano('0.2'),
  withdrawValue: toNano('0.15'),
}

export const SWAP_DEADLINE_SEC = 5 * 60
