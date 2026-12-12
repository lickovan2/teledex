// End-to-end check of the app's message builders on testnet: signs with a mnemonic from $MNEMONIC
;(globalThis as any).location = { search: '?net=testnet', href: 'http://localhost/?net=testnet' }
import { Address, Cell, internal, SendMode, toNano } from '@ton/core'
import { WalletContractV5R1 } from '@ton/ton'
import { mnemonicToPrivateKey } from '@ton/crypto'

const dex = await import('../src/teledex')
const { TOKENS, GRAM } = await import('../src/tokens')
const { formatUnits } = await import('../src/format')
const TUSD = TOKENS.find((t) => t.symbol === 'TUSD')!
const TCAT = TOKENS.find((t) => t.symbol === 'TCAT')!

const key = await mnemonicToPrivateKey(process.env.MNEMONIC!.trim().split(/\s+/))
const wallet = dex.client.open(WalletContractV5R1.create({ workChain: 0, publicKey: key.publicKey, walletId: { networkGlobalId: -3 } }))
const me = wallet.address
console.log('wallet', me.toString({ testOnly: true }))
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function send(msg: dex.TxMessage) {
  const seqno = await wallet.getSeqno()
  await sleep(1200)
  await wallet.sendTransfer({
    seqno,
    secretKey: key.secretKey,
    sendMode: SendMode.PAY_GAS_SEPARATELY | SendMode.IGNORE_ERRORS,
    messages: [internal({ to: Address.parse(msg.address), value: BigInt(msg.amount), body: Cell.fromBase64(msg.payload), bounce: true })],
  })
  for (let i = 0; i < 40; i++) {
    await sleep(3000)
    if ((await wallet.getSeqno()) > seqno) break
  }
  await sleep(15000) // let the swap chain settle
}

async function swap(a: typeof GRAM, b: typeof GRAM, amount: string) {
  const amountIn = toNano(amount)
  const beforeB = await dex.balanceOf(b, me)
  const route = await dex.findRoute(a, b, amountIn, GRAM)
  if (!route) throw new Error('no route')
  const quoted = route.amountsOut[route.amountsOut.length - 1]
  console.log(`${amount} ${a.symbol} -> ${b.symbol} via ${route.path.map((t) => t.symbol).join('>')}: quote ${formatUnits(quoted, b.decimals, 6)}`)
  await send(await dex.buildSwap(route, amountIn, me, 50))
  const afterB = await dex.balanceOf(b, me)
  const got = afterB - beforeB
  console.log(`  received ${formatUnits(got, b.decimals, 6)} ${b.symbol}` + (b.master === null ? ' (net of gas)' : ''))
}

async function sendMany(msgs: dex.TxMessage[]) {
  for (const m of msgs) await send(m)
}

if (process.argv[2] !== 'lp') {
  await swap(GRAM, TUSD, '0.1')
  await swap(TUSD, TCAT, '5')
} else {
  const pool = (await dex.poolInfo(GRAM, TUSD))!
  const [rg, rt] = await dex.reservesOf(GRAM, TUSD, pool)
  const g = toNano('0.2')
  const t = (g * rt) / rg
  const before = await dex.lpBalance(pool.address, me)
  console.log(`add ${formatUnits(g, 9)} GRAM + ${formatUnits(t, 9)} TUSD, LP before ${formatUnits(before.balance, 9)}`)
  await sendMany(await dex.buildAddLiquidity(GRAM, TUSD, g, t, me, (g * 99n) / 100n, (t * 99n) / 100n))
  await sleep(10000)
  const after = await dex.lpBalance(pool.address, me)
  const minted = after.balance - before.balance
  console.log(`  LP minted ${formatUnits(minted, 9)}`)
  const p2 = (await dex.poolInfo(GRAM, TUSD))!
  const tusdBefore = await dex.balanceOf(TUSD, me)
  const minL = (p2.lowerReserve * minted * 99n) / (p2.totalSupply * 100n)
  const minH = (p2.higherReserve * minted * 99n) / (p2.totalSupply * 100n)
  await send(dex.buildWithdraw(after.wallet, minted, me, minL, minH))
  const fin = await dex.lpBalance(pool.address, me)
  console.log(`  withdrew: LP now ${formatUnits(fin.balance, 9)}, TUSD back ${formatUnits((await dex.balanceOf(TUSD, me)) - tusdBefore, 9)}`)
}
