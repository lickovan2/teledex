import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useTonAddress, useTonConnectUI } from '@tonconnect/ui-react'
import { Address } from '@ton/core'
import { CONFIG, NETWORK } from './config'
import { GRAM, TOKENS, sameToken, type Token } from './tokens'
import * as dex from './teledex'
import { formatUnits, parseUnits, priceStr, shortAddr, unitsToInput } from './format'

// ---------------------------------------------------------------------------
// icons
// ---------------------------------------------------------------------------

function Sprites() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }}>
      <defs>
        <symbol id="logo" viewBox="0 0 28 28">
          <rect width="28" height="28" rx="8" fill="#fff" fillOpacity=".22" />
          <path d="M8.5 11.2h9.3l-2.6-2.6M19.5 16.8h-9.3l2.6 2.6" fill="none" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </symbol>
        <symbol id="chev" viewBox="0 0 7 12">
          <path d="M1 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </symbol>
        <symbol id="down" viewBox="0 0 9 14">
          <path d="M1 5l3.5 3.5L8 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </symbol>
        <symbol id="spark" viewBox="0 0 20 20">
          <path d="M10 0c.6 5.6 4.4 9.4 10 10-5.6.6-9.4 4.4-10 10-.6-5.6-4.4-9.4-10-10C5.6 9.4 9.4 5.6 10 0z" fill="currentColor" />
        </symbol>
        <symbol id="search" viewBox="0 0 16 16">
          <circle cx="7" cy="7" r="5.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M11 11l3.6 3.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </symbol>
      </defs>
    </svg>
  )
}

const Use = ({ id, className }: { id: string; className?: string }) => (
  <svg className={className}>
    <use href={`#${id}`} />
  </svg>
)

// ---------------------------------------------------------------------------
// wallet
// ---------------------------------------------------------------------------

type Ui = ReturnType<typeof useTonConnectUI>[0]

function useWallet() {
  const [ui] = useTonConnectUI()
  const friendly = useTonAddress()
  const raw = useTonAddress(false)
  const address = useMemo(() => (raw ? Address.parse(raw) : null), [raw])
  return { ui, friendly, address }
}

function WalletButton() {
  const { ui, friendly } = useWallet()
  const [open, setOpen] = useState(false)
  if (!friendly)
    return (
      <button className="btn-link" onClick={() => ui.openModal()}>
        Подключить кошелёк
      </button>
    )
  return (
    <div className="wallet">
      <button className="btn-link" onClick={() => setOpen(!open)}>
        {shortAddr(friendly)}
      </button>
      {open && (
        <div className="wallet-menu" onMouseLeave={() => setOpen(false)}>
          <button onClick={() => (navigator.clipboard.writeText(friendly), setOpen(false))}>Скопировать адрес</button>
          <button className="danger" onClick={() => (ui.disconnect(), setOpen(false))}>
            Отключить кошелёк
          </button>
        </div>
      )}
    </div>
  )
}

function useBalance(token: Token, owner: Address | null, nonce: number) {
  const [balance, setBalance] = useState<bigint | null>(null)
  useEffect(() => {
    setBalance(null)
    if (!owner) return
    let alive = true
    dex.balanceOf(token, owner).then(
      (b) => alive && setBalance(b),
      () => alive && setBalance(null),
    )
    return () => {
      alive = false
    }
  }, [token, owner, nonce])
  return balance
}

async function send(ui: Ui, messages: dex.TxMessage[]) {
  await ui.sendTransaction({ validUntil: Math.floor(Date.now() / 1000) + 300, messages })
}

const txError = (e: unknown) =>
  String((e as Error)?.message ?? e).toLowerCase().includes('reject') ? 'Транзакция отменена' : 'Не удалось отправить транзакцию'

// ---------------------------------------------------------------------------
// token picker
// ---------------------------------------------------------------------------

async function loadJetton(master: Address): Promise<Token | null> {
  const base = CONFIG.toncenter.replace('/api/v2/jsonRPC', '')
  const r = await fetch(`${base}/api/v3/jetton/masters?address=${master.toString()}&limit=1`)
  if (!r.ok) return null
  const j = await r.json()
  const m = j.jetton_masters?.[0]
  if (!m) return null
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const info: any = Object.values(j.metadata ?? {})
    .flatMap((x: any) => x.token_info ?? [])
    .find((t: any) => t.type === 'jetton_masters')
  const content = m.jetton_content ?? {}
  const symbol = info?.symbol ?? content.symbol
  if (!symbol) return null
  return {
    symbol,
    name: info?.name ?? content.name ?? symbol,
    decimals: Number(info?.extra?.decimals ?? content.decimals ?? 9),
    icon: info?.image ?? content.image ?? './favicon.svg',
    master: master.toString(),
  }
}

function TokenPicker({ onPick, onClose }: { onPick: (t: Token) => void; onClose: () => void }) {
  const [q, setQ] = useState('')
  const [custom, setCustom] = useState<Token | null | 'loading' | 'none'>(null)
  const ql = q.trim().toLowerCase()
  const list = TOKENS.filter((t) => !ql || t.symbol.toLowerCase().includes(ql) || t.name.toLowerCase().includes(ql))

  useEffect(() => {
    setCustom(null)
    let addr: Address
    try {
      addr = Address.parse(q.trim())
    } catch {
      return
    }
    const known = TOKENS.find((t) => t.master && Address.parse(t.master).equals(addr))
    if (known) return setCustom(known)
    setCustom('loading')
    let alive = true
    loadJetton(addr).then(
      (t) => alive && setCustom(t ?? 'none'),
      () => alive && setCustom('none'),
    )
    return () => {
      alive = false
    }
  }, [q])

  const row = (t: Token) => (
    <button key={t.master ?? 'gram'} className="item tok" onClick={() => onPick(t)}>
      <img className="tokimg" src={t.icon} alt="" />
      <div className="t">
        <b>{t.symbol}</b>
        <span>{t.name}</span>
      </div>
    </button>
  )

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span style={{ width: 60 }} />
          <b>Выбор токена</b>
          <button className="btn-link" style={{ width: 60, textAlign: 'right', fontSize: 17 }} onClick={onClose}>
            Готово
          </button>
        </div>
        <label className="search">
          <Use id="search" />
          <input autoFocus placeholder="Название или адрес жетона" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <div className="modal-list">
          {custom === 'loading' && <p className="status">Ищем жетон…</p>}
          {custom === 'none' && <p className="status">По этому адресу жетон не найден</p>}
          {custom && typeof custom === 'object' && <div className="group">{row(custom)}</div>}
          {!custom && (list.length ? <div className="group">{list.map(row)}</div> : <p className="status">Ничего не найдено</p>)}
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// swap
// ---------------------------------------------------------------------------

const SLIPPAGES = [50, 100, 300] // bps
const pct = (bps: number) => (bps / 100).toLocaleString('ru-RU') + '%'

function SideBox(props: {
  label: string
  token: Token
  value: string
  onChange?: (v: string) => void
  balance: bigint | null
  onMax?: () => void
  onPick: () => void
  loading?: boolean
}) {
  const bal = props.balance !== null ? `Баланс: ${formatUnits(props.balance, props.token.decimals)}` : null
  return (
    <div className="side">
      <div className="side-top">
        <span>{props.label}</span>
        {bal && (props.onMax ? <button onClick={props.onMax}>{bal}</button> : <span>{bal}</span>)}
      </div>
      <div className="side-main">
        <input
          className={'amount' + (props.loading ? ' loading' : '')}
          inputMode="decimal"
          placeholder="0"
          value={props.value}
          readOnly={!props.onChange}
          onChange={(e) => props.onChange?.(e.target.value.replace(/[^\d.,]/g, ''))}
        />
        <button className="token" onClick={props.onPick}>
          <img src={props.token.icon} alt="" />
          <span>{props.token.symbol}</span>
          <Use id="down" />
        </button>
      </div>
    </div>
  )
}

type Status = { kind: 'ok' | 'err'; text: string } | null

function SwapTab() {
  const { ui, address } = useWallet()
  const [tokenIn, setTokenIn] = useState<Token>(GRAM)
  const [tokenOut, setTokenOut] = useState<Token>(TOKENS[1] ?? GRAM)
  const [amount, setAmount] = useState('')
  const [slippage, setSlippage] = useState(SLIPPAGES[0])
  const [showSlip, setShowSlip] = useState(false)
  const [picking, setPicking] = useState<'in' | 'out' | null>(null)
  const [route, setRoute] = useState<dex.Route | null | 'none' | 'loading' | 'error'>(null)
  const [status, setStatus] = useState<Status>(null)
  const [nonce, setNonce] = useState(0)
  const balIn = useBalance(tokenIn, address, nonce)
  const balOut = useBalance(tokenOut, address, nonce)
  const amountIn = parseUnits(amount, tokenIn.decimals)

  useEffect(() => {
    setRoute(null)
    if (!dex.isLaunched() || !amountIn || sameToken(tokenIn, tokenOut)) return
    setRoute('loading')
    let alive = true
    const t = setTimeout(() => {
      dex.findRoute(tokenIn, tokenOut, amountIn, GRAM).then(
        (r) => alive && setRoute(r ?? 'none'),
        () => alive && setRoute('error'),
      )
    }, 400)
    return () => {
      alive = false
      clearTimeout(t)
    }
  }, [tokenIn, tokenOut, amountIn])

  const routeOk = route && typeof route === 'object' ? route : null
  const out = routeOk ? routeOk.amountsOut[routeOk.amountsOut.length - 1] : null

  const flip = () => {
    setTokenIn(tokenOut)
    setTokenOut(tokenIn)
    setAmount(out ? unitsToInput(out, tokenOut.decimals) : '')
  }
  const pick = (t: Token) => {
    if (picking === 'in') sameToken(t, tokenOut) ? flip() : setTokenIn(t)
    else if (picking === 'out') sameToken(t, tokenIn) ? flip() : setTokenOut(t)
    setPicking(null)
  }
  const max = () => {
    if (balIn === null) return
    // keep some GRAM for gas
    const reserve = tokenIn.master === null ? dex.toNano('0.5') : 0n
    setAmount(unitsToInput(balIn > reserve ? balIn - reserve : 0n, tokenIn.decimals))
  }

  let button = { text: 'Обменять', disabled: false }
  if (!dex.isLaunched()) button = { text: 'Teledex ещё не запущен', disabled: true }
  else if (!address) button = { text: 'Подключить кошелёк', disabled: false }
  else if (!amountIn) button = { text: 'Введите сумму', disabled: true }
  else if (route === 'loading') button = { text: 'Считаем курс…', disabled: true }
  else if (route === 'none') button = { text: 'Нет пула для этой пары', disabled: true }
  else if (route === 'error') button = { text: 'Не удалось получить курс', disabled: true }
  else if (balIn !== null && amountIn > balIn) button = { text: `Недостаточно ${tokenIn.symbol}`, disabled: true }
  else if (out === 0n) button = { text: 'Слишком маленькая сумма', disabled: true }

  const submit = async () => {
    if (!address) return ui.openModal()
    if (!routeOk || !amountIn) return
    setStatus(null)
    try {
      const msg = await dex.buildSwap(routeOk, amountIn, address, slippage)
      await send(ui, [msg])
      setStatus({ kind: 'ok', text: 'Транзакция отправлена. Токены придут через несколько секунд.' })
      setAmount('')
      setTimeout(() => setNonce((n) => n + 1), 12000)
    } catch (e) {
      setStatus({ kind: 'err', text: txError(e) })
    }
  }

  const rate =
    routeOk && amountIn && out
      ? `1 ${tokenIn.symbol} ≈ ${formatUnits((out * 10n ** BigInt(tokenIn.decimals)) / amountIn, tokenOut.decimals, 6)} ${tokenOut.symbol}`
      : '—'

  return (
    <>
      <SideBox label="Вы отдаёте" token={tokenIn} value={amount} onChange={setAmount} balance={balIn} onMax={max} onPick={() => setPicking('in')} />
      <div className="flip-wrap">
        <button className="flip" onClick={flip} aria-label="Поменять местами">
          <svg viewBox="0 0 15 15">
            <path d="M7.5 1.5v12M3 9l4.5 4.5L12 9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
      <SideBox
        label="Вы получаете"
        token={tokenOut}
        value={out ? formatUnits(out, tokenOut.decimals, 6) : ''}
        balance={balOut}
        loading={route === 'loading'}
        onPick={() => setPicking('out')}
      />
      <div className="details">
        <div className="row">
          <span className="k">Курс</span>
          <span className="v">{rate}</span>
        </div>
        <div className="row">
          <span className="k">Маршрут</span>
          <span className="v">{routeOk && routeOk.path.length > 2 ? routeOk.path.map((t) => t.symbol).join(' → ') : 'Teledex'}</span>
        </div>
        <div className="row">
          <span className="k">Проскальзывание</span>
          {showSlip ? (
            <span className="slip">
              {SLIPPAGES.map((s) => (
                <button key={s} className={s === slippage ? 'on' : ''} onClick={() => (setSlippage(s), setShowSlip(false))}>
                  {pct(s)}
                </button>
              ))}
            </span>
          ) : (
            <button className="v" onClick={() => setShowSlip(true)}>
              {pct(slippage)}
              <Use id="chev" />
            </button>
          )}
        </div>
      </div>
      <button className="btn wide" disabled={button.disabled} onClick={submit}>
        {button.text}
      </button>
      {status && <p className={'status ' + status.kind}>{status.text}</p>}
      {picking && <TokenPicker onPick={pick} onClose={() => setPicking(null)} />}
    </>
  )
}

// ---------------------------------------------------------------------------
// liquidity
// ---------------------------------------------------------------------------

function LiquidityTab({ pair, setPair }: { pair: [Token, Token]; setPair: (p: [Token, Token]) => void }) {
  const { ui, address } = useWallet()
  const [a, b] = pair
  const [amountA, setAmountA] = useState('')
  const [amountB, setAmountB] = useState('')
  const [picking, setPicking] = useState<'a' | 'b' | null>(null)
  const [pool, setPool] = useState<dex.PoolInfo | null | 'loading' | 'error'>('loading')
  const [reserves, setReserves] = useState<[bigint, bigint] | null>(null)
  const [lp, setLp] = useState<{ wallet: Address; balance: bigint } | null>(null)
  const [status, setStatus] = useState<Status>(null)
  const [nonce, setNonce] = useState(0)
  const balA = useBalance(a, address, nonce)
  const balB = useBalance(b, address, nonce)

  useEffect(() => {
    setPool('loading')
    setReserves(null)
    setLp(null)
    if (!dex.isLaunched()) return setPool(null)
    let alive = true
    ;(async () => {
      const p = await dex.poolInfo(a, b)
      if (!alive) return
      setPool(p)
      if (!p) return
      const r = await dex.reservesOf(a, b, p)
      if (alive) setReserves(r)
      if (address) {
        const l = await dex.lpBalance(p.address, address)
        if (alive) setLp(l)
      }
    })().catch(() => alive && setPool('error'))
    return () => {
      alive = false
    }
  }, [a, b, address, nonce])

  const live = reserves && reserves[0] > 0n && reserves[1] > 0n ? reserves : null
  const onA = (v: string) => {
    setAmountA(v)
    const x = parseUnits(v, a.decimals)
    if (live && x !== null) setAmountB(unitsToInput((x * live[1]) / live[0], b.decimals))
  }
  const onB = (v: string) => {
    setAmountB(v)
    const y = parseUnits(v, b.decimals)
    if (live && y !== null) setAmountA(unitsToInput((y * live[0]) / live[1], a.decimals))
  }
  const pick = (t: Token) => {
    if (picking === 'a') setPair(sameToken(t, b) ? [b, a] : [t, b])
    else setPair(sameToken(t, a) ? [b, a] : [a, t])
    setPicking(null)
    setAmountA('')
    setAmountB('')
  }

  const xa = parseUnits(amountA, a.decimals)
  const xb = parseUnits(amountB, b.decimals)
  let button = { text: 'Добавить ликвидность', disabled: false }
  if (!dex.isLaunched()) button = { text: 'Teledex ещё не запущен', disabled: true }
  else if (!address) button = { text: 'Подключить кошелёк', disabled: false }
  else if (pool === 'loading') button = { text: 'Загружаем пул…', disabled: true }
  else if (pool === 'error') button = { text: 'Не удалось загрузить пул', disabled: true }
  else if (!xa || !xb) button = { text: 'Введите суммы', disabled: true }
  else if (balA !== null && xa > balA) button = { text: `Недостаточно ${a.symbol}`, disabled: true }
  else if (balB !== null && xb > balB) button = { text: `Недостаточно ${b.symbol}`, disabled: true }

  const submit = async () => {
    if (!address) return ui.openModal()
    if (!xa || !xb) return
    setStatus(null)
    try {
      // a new pool takes the amounts as is; an existing one may refund a small excess on one side
      const min = (x: bigint) => (live ? (x * 99n) / 100n : x)
      const msgs = await dex.buildAddLiquidity(a, b, xa, xb, address, min(xa), min(xb))
      await send(ui, msgs)
      setStatus({ kind: 'ok', text: 'Транзакция отправлена. LP-токены придут после зачисления обеих частей.' })
      setAmountA('')
      setAmountB('')
      setTimeout(() => setNonce((n) => n + 1), 15000)
    } catch (e) {
      setStatus({ kind: 'err', text: txError(e) })
    }
  }

  const poolObj = pool && typeof pool === 'object' ? pool : null
  const share = poolObj && lp && lp.balance > 0n && poolObj.totalSupply > 0n ? lp : null

  const withdraw = async () => {
    if (!address || !share || !poolObj) return
    setStatus(null)
    try {
      const minLower = (poolObj.lowerReserve * share.balance * 99n) / (poolObj.totalSupply * 100n)
      const minHigher = (poolObj.higherReserve * share.balance * 99n) / (poolObj.totalSupply * 100n)
      await send(ui, [dex.buildWithdraw(share.wallet, share.balance, address, minLower, minHigher)])
      setStatus({ kind: 'ok', text: 'Транзакция отправлена. Токены вернутся на кошелёк через несколько секунд.' })
      setTimeout(() => setNonce((n) => n + 1), 12000)
    } catch (e) {
      setStatus({ kind: 'err', text: txError(e) })
    }
  }

  return (
    <>
      {dex.isLaunched() && pool === null && (
        <div className="notice">
          <b>Новый пул</b>
          Вы первый поставщик ликвидности для {a.symbol} / {b.symbol}. Соотношение сумм задаст начальный курс.
        </div>
      )}
      <SideBox label="Первый токен" token={a} value={amountA} onChange={onA} balance={balA} onPick={() => setPicking('a')} />
      <div className="flip-wrap">
        <span className="plus">+</span>
      </div>
      <SideBox label="Второй токен" token={b} value={amountB} onChange={onB} balance={balB} onPick={() => setPicking('b')} />
      <div className="details">
        <div className="row">
          <span className="k">Курс пула</span>
          <span className="v">{live ? `1 ${a.symbol} = ${priceStr(live[0], a.decimals, live[1], b.decimals)} ${b.symbol}` : '—'}</span>
        </div>
        <div className="row">
          <span className="k">В пуле</span>
          <span className="v">
            {reserves ? `${formatUnits(reserves[0], a.decimals, 2)} ${a.symbol} · ${formatUnits(reserves[1], b.decimals, 2)} ${b.symbol}` : '—'}
          </span>
        </div>
        <div className="row">
          <span className="k">Доход</span>
          <span className="v">0,25% с каждого обмена</span>
        </div>
        {share && poolObj && (
          <div className="row">
            <span className="k">Ваша доля</span>
            <button className="v" onClick={withdraw} style={{ color: 'var(--accent)' }}>
              {(Number((share.balance * 10000n) / poolObj.totalSupply) / 100).toLocaleString('ru-RU')}% · Вывести
            </button>
          </div>
        )}
      </div>
      <button className="btn wide" disabled={button.disabled} onClick={submit}>
        {button.text}
      </button>
      {status && <p className={'status ' + status.kind}>{status.text}</p>}
      {picking && <TokenPicker onPick={pick} onClose={() => setPicking(null)} />}
    </>
  )
}

// ---------------------------------------------------------------------------
// page
// ---------------------------------------------------------------------------

const POOL_TOKENS = TOKENS.filter((t) => t.master !== null)

function Pools({ onOpen }: { onOpen: (t: Token) => void }) {
  const [info, setInfo] = useState<Record<string, [bigint, bigint] | null | 'error'>>({})

  useEffect(() => {
    if (!dex.isLaunched()) return
    let alive = true
    ;(async () => {
      for (const t of POOL_TOKENS) {
        let r: [bigint, bigint] | null | 'error' = null
        try {
          const p = await dex.poolInfo(GRAM, t)
          r = p ? await dex.reservesOf(GRAM, t, p) : null
        } catch {
          r = 'error'
        }
        if (!alive) return
        setInfo((s) => ({ ...s, [t.symbol]: r }))
      }
    })()
    return () => {
      alive = false
    }
  }, [])

  const sub = (t: Token) => {
    if (!dex.isLaunched()) return 'Откроется после запуска'
    if (!(t.symbol in info)) return 'Загружаем…'
    const r = info[t.symbol]
    if (r === 'error') return 'Не удалось загрузить'
    if (!r) return 'Пула пока нет — можно создать первым'
    return `${formatUnits(r[0], 9, 0)} GRAM · ${formatUnits(r[1], t.decimals, 0)} ${t.symbol}`
  }

  return (
    <section className="section" id="pools">
      <h2>Пулы</h2>
      <p className="note">Добавьте ликвидность и получайте 0,25% с каждого обмена в пуле.</p>
      <div className="group-h">Популярные</div>
      <div className="group">
        {POOL_TOKENS.map((t) => (
          <button key={t.symbol} className="item pair" onClick={() => onOpen(t)}>
            <div className="duo">
              <img src={GRAM.icon} alt="" />
              <img src={t.icon} alt="" />
            </div>
            <div className="t">
              <b>GRAM / {t.symbol}</b>
              <span>{sub(t)}</span>
            </div>
            <Use id="chev" className="chev" />
          </button>
        ))}
      </div>
    </section>
  )
}

const HOW: [string, string, string, ReactNode][] = [
  ['#007aff', 'Обмен в одну транзакцию', 'Отправляете токен в хранилище Teledex, пул считает курс и сразу отдаёт другой токен. Не прошло по цене — токен возвращается.',
    <path d="M4 7h9.5l-2.7-2.7M14 11H4.5l2.7 2.7" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />],
  ['#34c759', 'Хранилища для каждого актива', 'GRAM и каждый жетон лежат в отдельном контракте. Пулы только считают курс и не могут вывести чужие средства.',
    <><rect x="3.5" y="8" width="11" height="7.5" rx="2" fill="none" stroke="#fff" strokeWidth="1.7" /><path d="M6 8V6a3 3 0 0 1 6 0v2" fill="none" stroke="#fff" strokeWidth="1.7" /></>],
  ['#ff9500', 'Через несколько пулов', 'Если прямого пула нет, обмен идёт цепочкой, например NOT → GRAM → USDT, в одной транзакции.',
    <path d="M3 13l4-4 3 3 5-6" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />],
  ['#af52de', 'Открытый код', 'Контракты на Tolk, лицензия MIT. Код без возможности обновления: правила не изменятся после запуска.',
    <path d="M5 5.5h8M5 9h8M5 12.5h5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />],
]

function How() {
  return (
    <section className="section" id="how">
      <h2>Как это работает</h2>
      <p className="note">Всё происходит в контрактах. У Teledex нет сервера, который держит ваши деньги.</p>
      <div className="group">
        {HOW.map(([color, title, text, icon]) => (
          <div className="item" key={title}>
            <div className="ico" style={{ background: color }}>
              <svg viewBox="0 0 18 18">{icon}</svg>
            </div>
            <div className="t">
              <b>{title}</b>
              <span>{text}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

export default function App() {
  const [tab, setTab] = useState<'swap' | 'liquidity'>('swap')
  const [pair, setPair] = useState<[Token, Token]>([GRAM, TOKENS[1] ?? GRAM])
  const sheetRef = useRef<HTMLDivElement>(null)

  const openPool = (t: Token) => {
    setPair([GRAM, t])
    setTab('liquidity')
    document.getElementById('swap')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <>
      <Sprites />
      <div className="brandhero">
        <svg className="ghost" viewBox="0 0 28 28">
          <path d="M8.5 11.2h9.3l-2.6-2.6M19.5 16.8h-9.3l2.6 2.6" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <svg className="spark" style={{ left: '7%', top: 140 }}><use href="#spark" /></svg>
        <svg className="spark" style={{ left: '44%', top: 96, width: 12, height: 12 }}><use href="#spark" /></svg>
        <svg className="spark" style={{ left: '38%', top: 430, width: 22, height: 22 }}><use href="#spark" /></svg>
        <svg className="spark" style={{ right: '6%', top: 520, width: 13, height: 13 }}><use href="#spark" /></svg>

        <header className="bar">
          <div className="bar-in">
            <a className="brand" href="#">
              <Use id="logo" />
              Teledex
            </a>
            <nav className="nav">
              <a href="#swap">Обмен</a>
              <a href="#pools">Пулы</a>
              <a href="#how">Как это работает</a>
            </nav>
            <div className="spacer" />
            <WalletButton />
          </div>
        </header>

        <section className="hero" id="swap">
          <div>
            <h1>
              Обмен токенов
              <br />в TON
            </h1>
            <p className="lead">
              GRAM и жетоны меняются напрямую через контракты Teledex — из браузера или прямо в Telegram. Комиссия 0,3%.
            </p>
            <div className="actions">
              <button className="btn" onClick={() => sheetRef.current?.querySelector('input')?.focus()}>
                Открыть обмен
              </button>
              <a className="btn-link" href="#how">
                Как это работает →
              </a>
            </div>
          </div>

          <div className="sheet" ref={sheetRef}>
            <div className="seg">
              <button className={tab === 'swap' ? 'on' : ''} onClick={() => setTab('swap')}>
                Обмен
              </button>
              <button className={tab === 'liquidity' ? 'on' : ''} onClick={() => setTab('liquidity')}>
                Ликвидность
              </button>
            </div>
            {!dex.isLaunched() && (
              <div className="notice">
                <b>Скоро запуск{NETWORK === 'testnet' ? ' в тестовой сети' : ''}</b>
                Контракты Teledex готовятся к выпуску. Курсы и обмен появятся здесь сразу после запуска.
              </div>
            )}
            {tab === 'swap' ? <SwapTab /> : <LiquidityTab pair={pair} setPair={setPair} />}
          </div>
        </section>
      </div>

      <main>
        <Pools onOpen={openPool} />
        <How />
        <footer>
          Teledex · <a href="https://github.com/lickovan2/teledex">Исходный код на GitHub →</a>
          <br />
          Комиссия обмена 0,3%: 0,25% получают поставщики ликвидности, 0,05% — протокол.
        </footer>
      </main>
    </>
  )
}
