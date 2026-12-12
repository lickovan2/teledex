import { NETWORK } from './config'

export interface Token {
  symbol: string
  name: string
  decimals: number
  icon: string
  // null = native GRAM
  master: string | null
}

export const GRAM: Token = {
  symbol: 'GRAM',
  name: 'Gram',
  decimals: 9,
  icon: './tokens/gram.svg',
  master: null,
}

const MAINNET_TOKENS: Token[] = [
  GRAM,
  {
    symbol: 'USDT',
    name: 'Tether USD',
    decimals: 6,
    icon: './tokens/usdt.webp',
    master: 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs',
  },
  {
    symbol: 'NOT',
    name: 'Notcoin',
    decimals: 9,
    icon: './tokens/not.webp',
    master: 'EQAvlWFDxGF2lXm67y4yzC17wYKD9A0guwPkMs1gOsM__NOT',
  },
  {
    symbol: 'DOGS',
    name: 'Dogs',
    decimals: 9,
    icon: './tokens/dogs.webp',
    master: 'EQCvxJy4eG8hyHBFsZ7eePxrRsUQSFE_jpptRAYBmcG_DOGS',
  },
  {
    symbol: 'UTYA',
    name: 'Utya',
    decimals: 9,
    icon: './tokens/utya.webp',
    master: 'EQBaCgUwOoc6gHCNln_oJzb0mVs79YG7wYoavh-o1ItaneLA',
  },
]

// testnet jettons are added after the testnet deploy
const TESTNET_TOKENS: Token[] = [GRAM]

export const TOKENS: Token[] = NETWORK === 'testnet' ? TESTNET_TOKENS : MAINNET_TOKENS

export const sameToken = (a: Token, b: Token) => a.master === b.master
