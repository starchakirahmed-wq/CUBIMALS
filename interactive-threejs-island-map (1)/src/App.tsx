import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, ReactNode, Ref } from 'react'
import {
  ChevronLeft, ChevronRight, Focus, Languages, Map as MapIcon, Maximize, Minimize,
  Mouse, MousePointerClick, Rotate3D, X,
} from 'lucide-react'
import { Spark } from './Ornaments'
import mascot from './art/cubimal.png'
import icon from './art/icon.png'
import shopImg from './art/buttons/shop.png'
import roundsImg from './art/buttons/rounds.png'
import levelsImg from './art/buttons/levels.png'
import rewardsImg from './art/buttons/rewards.png'
import settingsImg from './art/buttons/settings-gear.png'
import { worlds } from './worlds'
import { createSound } from './sound'
import { ui, type Locale, type Ui } from './i18n'

type Select = (index: number | null) => void
type PanelKey = 'shop' | 'rounds' | 'levels' | 'rewards' | 'settings'

interface WalletData {
  coins: number; gems: number; day: string; streak: number; lastDay: string; wins: number
  inv: Record<string, number>
  daily?: { wins?: number; matches?: number; stars?: number }
  dailyDay?: string; dailyClaim?: boolean
  [key: string]: unknown
}
interface SaveData {
  unlocked: number; stars: Record<string, number>; totalMatches: number
  achievements: Record<string, { unlocked?: boolean; claimed?: boolean }>
  [key: string]: unknown
}

const SAVE_KEY = 'CUBIMALS_save_en_v4'
const BOOSTERS = [
  { key: 'shuffle', icon: 'shuffle', price: 40 },
  { key: 'hammer', icon: 'hammer', price: 60 },
  { key: 'rocket', icon: 'rocket', price: 80 },
  { key: 'bomb', icon: 'bomb', price: 100 },
  { key: 'star', icon: 'wand', price: 150 },
] as const
const GEM_PACKS = [
  { gems: 5, price: 200 },
  { gems: 15, price: 500 },
  { gems: 40, price: 1200 },
] as const
const ACHIEVEMENT_META = [
  { id: 'first_win', target: 1, reward: 50 },
  { id: 'ten_wins', target: 10, reward: 150 },
  { id: 'matches_100', target: 100, reward: 100 },
  { id: 'stars_25', target: 25, reward: 200 },
] as const
const DAILY_GOALS = [
  { key: 'wins', target: 3, reward: 75 },
  { key: 'matches', target: 50, reward: 75 },
  { key: 'stars', target: 6, reward: 75 },
] as const

function loadWallet(): WalletData {
  const base: WalletData = { coins: 0, gems: 0, day: '', streak: 0, lastDay: '', wins: 0, inv: {}, daily: {}, dailyClaim: false }
  try { return { ...base, ...JSON.parse(localStorage.getItem('cub_wallet') || '{}') as WalletData } }
  catch { return base }
}
function loadSaveData(): SaveData {
  const base: SaveData = { unlocked: 1, stars: {}, totalMatches: 0, achievements: {} }
  try { return { ...base, ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') as SaveData } }
  catch { return base }
}
function dateKey(offset = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
function starsTotal(save: SaveData): number {
  return Object.values(save.stars || {}).reduce((sum, value) => sum + (Number(value) || 0), 0)
}
function achievementProgress(wallet: WalletData, save: SaveData, id: string): number {
  if (id === 'first_win' || id === 'ten_wins') return wallet.wins || 0
  if (id === 'matches_100') return save.totalMatches || 0
  return starsTotal(save)
}
function goLevel(level: number) {
  window.location.assign(`./game.html?level=${level}`)
}

const islandArtGlob = import.meta.glob<string>('./art/preview/*-on.webp', { eager: true, import: 'default' })
const islandArt = Array.from({ length: 10 }, (_, i) =>
  islandArtGlob[`./art/preview/${i}-on.webp`] ?? '')

function worldRange(index: number): [number, number] {
  const groups = worlds[index].en.levels || []
  return [groups[0]?.start ?? 1, groups[groups.length - 1]?.end ?? 1]
}
function islandForLevel(level: number): number {
  const found = worlds.findIndex((_, i) => { const [s, e] = worldRange(i); return level >= s && level <= e })
  if (found >= 0) return found
  let current = 0
  worlds.forEach((_, i) => { if (worldRange(i)[1] < level) current = i })
  return Math.min(current + (level > worldRange(current)[1] ? 1 : 0), worlds.length - 1)
}
function sagaPoint(index: number): [number, number] {
  const row = Math.floor(index / 3)
  const col = index % 3
  const xs = row % 2 === 0 ? [30, 50, 70] : [70, 50, 30]
  return [xs[col], 87 - row * 13]
}
function levelGroupName(index: number, level: number, locale: Locale): string {
  const group = (worlds[index][locale].levels || []).find(g => level >= g.start && level <= g.end)
  return group?.name ?? worlds[index][locale].name
}

function Coin() {
  return (
    <svg className="coin-ic" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#ffcf4d" stroke="#b97a1e" strokeWidth="2" />
      <circle cx="12" cy="12" r="6" fill="none" stroke="#b97a1e" strokeWidth="1.6" />
    </svg>
  )
}

function Control({ children, label, onClick, extra = '', disabled = false }: {
  children: ReactNode; label: string; onClick: () => void; extra?: string; disabled?: boolean
}) {
  return (
    <button type="button" className={`control ${extra}`} title={label} aria-label={label} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  )
}

function Heading({ t }: { t: Ui }) {
  return (
    <div className="valley-title flex flex-col items-center">
      <div className="flex items-center">
        <h1 className="raised" data-text={t.title} aria-label={t.title}>{t.title}</h1>
      </div>
      <div className="title-rule flex items-center justify-center" aria-hidden="true"><i /><i /></div>
    </div>
  )
}

function WorldCard({ index, select, card, locale, t, save }: { index: number; select: Select; card: Ref<HTMLElement>; locale: Locale; t: Ui; save: SaveData }) {
  const world = worlds[index]
  const text = world[locale]
  const next = index + 1 < worlds.length ? index + 1 : null
  const prev = index > 0 ? index - 1 : null
  const nextText = next === null ? null : worlds[next][locale]
  const prevText = prev === null ? null : worlds[prev][locale]
  return (
    <aside className="panel info-panel" aria-labelledby="world-name" tabIndex={-1} ref={card}
      style={{ '--accent': world.accent } as CSSProperties}>
      <Control label={t.closeDetails} extra="close" onClick={() => select(null)}><X /></Control>
      <div key={`${index}-${locale}`} className="world-copy" aria-live="polite">
        <div className="world-count flex items-center justify-center"><Spark />{t.world} {String(index + 1).padStart(2, '0')}<Spark /></div>
        <h2 id="world-name">{text.name}</h2>
        <div className="divider"><Spark /></div>
        <img className="world-island-art" src={islandArt[index]} alt="" draggable={false} />
        <p>{text.story}</p>
        {text.character && (
          <div className="world-details">
            <div className="detail-row"><b>{t.character}</b><span>{text.character}</span></div>
            {text.companions && <div className="detail-row"><b>{t.companions}</b><span>{text.companions.join(locale === 'ar' ? '، ' : ', ')}</span></div>}
            {text.props && <div className="detail-row"><b>{t.props}</b><span>{text.props.join(locale === 'ar' ? '، ' : ', ')}</span></div>}
          </div>
        )}
        {text.levels && (
          <div className="world-stages">
            {text.levels.map(group => (
              <section className="stage-group" key={group.name}>
                <h3>{group.name}</h3>
                {group.images && (
                  <div className="stage-art-strip" aria-hidden="true">
                    {group.images.map(image => <img key={image} src={image} alt="" draggable={false} />)}
                  </div>
                )}
                {group.effect && <p className="stage-effect"><Spark />{group.effect}</p>}
                <div className="stage-grid">
                  {Array.from({ length: group.end - group.start + 1 }, (_, offset) => group.start + offset).map(level => {
                    const locked = level > save.unlocked
                    return (
                      <button
                        key={level}
                        type="button"
                        className={`stage-button${locked ? ' locked' : ''}`}
                        disabled={locked}
                        onClick={() => { window.location.assign(`./game.html?level=${level}`) }}
                      >
                        <span>{locale === 'ar' ? 'مرحلة' : 'Level'}</span>
                        <strong>{locked ? '🔒' : level}</strong>
                      </button>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
      <div className="world-nav flex items-center justify-between">
        <Control onClick={() => prev !== null && select(prev)} label={prevText ? `${t.previousWorld}: ${prevText.name}` : t.previousWorld} disabled={prev === null}><ChevronLeft /></Control>
        <button onClick={() => select(null)} className="gold-button"><MapIcon /> {t.backToMap}</button>
        <Control onClick={() => next !== null && select(next)} label={nextText ? `${t.nextWorld}: ${nextText.name}` : t.nextWorld} disabled={next === null}><ChevronRight /></Control>
      </div>
    </aside>
  )
}

function Help({ dialog, t }: { dialog: Ref<HTMLDialogElement>; t: Ui }) {
  const icons = [MousePointerClick, Rotate3D, Mouse, Focus]
  return (
    <dialog className="panel help-panel" ref={dialog} aria-labelledby="guide-title"
      onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
      <form method="dialog">
        <button className="control close" aria-label={t.closeDetails}><X /></button>
        <div className="divider"><Spark /></div>
        <h2 id="guide-title">{t.guideTitle}</h2>
        <ul>
          {t.guide.map((item, i) => {
            const Icon = icons[i]
            return <li key={item.title}><Icon /><span><b>{item.title}</b>{item.text}</span></li>
          })}
        </ul>
        <p>{t.guideNote}</p>
        <button className="gold-button">{t.explore}</button>
      </form>
    </dialog>
  )
}

interface MenuProps {
  t: Ui; locale: Locale; wallet: WalletData; save: SaveData
  persistWallet: (next: WalletData) => void
  persistSave: (next: SaveData) => void
}

function ShopPanel({ t, wallet, persistWallet }: MenuProps) {
  const buyBooster = (key: string, price: number) => {
    if (wallet.coins < price) return
    persistWallet({ ...wallet, coins: wallet.coins - price, inv: { ...wallet.inv, [key]: (wallet.inv[key] || 0) + 1 } })
  }
  const buyGems = (gems: number, price: number) => {
    if (wallet.coins < price) return
    persistWallet({ ...wallet, coins: wallet.coins - price, gems: (wallet.gems || 0) + gems })
  }
  const boosterName = (icon: string) =>
    icon === 'hammer' ? t.hammer : icon === 'rocket' ? t.rocket : icon === 'bomb' ? t.bomb : icon === 'wand' ? t.wand : t.shuffle
  return (
    <div className="menu-body">
      <p className="menu-hint">{t.shopHint}</p>
      <div className="menu-section">{t.gems} 💎</div>
      <div className="shop-grid">
        {GEM_PACKS.map(pack => (
          <div className="shop-item" key={pack.gems}>
            <div className="shop-art gem-art">💎</div>
            <b>{pack.gems} {t.gems}</b>
            <span>{t.gemPack}</span>
            <button className="gold-button mini" disabled={wallet.coins < pack.price} onClick={() => buyGems(pack.gems, pack.price)}>
              {pack.price} <Coin />
            </button>
            {wallet.coins < pack.price && <small>{t.notEnoughCoins}</small>}
          </div>
        ))}
      </div>
      <div className="menu-section">{t.shop}</div>
      <div className="shop-grid">
        {BOOSTERS.map(item => (
          <div className="shop-item" key={item.key}>
            <img className="shop-art" src={`assets/icons/${item.icon}.png`} alt="" draggable={false} />
            <b>{boosterName(item.icon)}</b>
            <span>{t.owned}: {wallet.inv[item.key] || 0}</span>
            <button className="gold-button mini" disabled={wallet.coins < item.price} onClick={() => buyBooster(item.key, item.price)}>
              {item.price} <Coin />
            </button>
            {wallet.coins < item.price && <small>{t.notEnoughCoins}</small>}
          </div>
        ))}
      </div>
    </div>
  )
}

function RoundsPanel({ t, locale, save }: MenuProps) {
  return (
    <div className="menu-body">
      {worlds.map((world, index) => {
        const groups = world[locale].levels || []
        const start = groups[0]?.start ?? 1
        const end = groups[groups.length - 1]?.end ?? start
        const range = Array.from({ length: end - start + 1 }, (_, i) => start + i)
        const done = range.filter(level => (save.stars[level] || 0) > 0).length
        const stars = range.reduce((sum, level) => sum + (save.stars[level] || 0), 0)
        const locked = start > save.unlocked
        const firstOpen = range.find(level => !(save.stars[level] > 0))
        const target = locked ? start : Math.min((firstOpen ?? start), save.unlocked)
        return (
          <div className="tour-row" key={world.en.name} style={{ '--accent': world.accent } as CSSProperties}>
            <div className="tour-info">
              <b>{t.tourWord} {index + 1}: {world[locale].name}</b>
              <span>{done}/{range.length} {t.completedWord} · ★ {stars} · {start}–{end}</span>
              <div className="progress"><i style={{ width: `${range.length ? done / range.length * 100 : 0}%` }} /></div>
            </div>
            <button className="gold-button mini" disabled={locked} onClick={() => goLevel(target)}>
              {locked ? `🔒 ${t.lockedWord}` : `${t.play} ${target}`}
            </button>
          </div>
        )
      })}
    </div>
  )
}

function LevelsPanel({ t, locale, save }: MenuProps) {
  return (
    <div className="menu-body">
      {worlds.map((world, index) => (
        <div key={world.en.name}>
          <div className="menu-section">{world[locale].name}</div>
          {(world[locale].levels || []).map(group => (
            <div className="level-group" key={group.name}>
              <h3>{group.name}</h3>
              <div className="level-grid">
                {Array.from({ length: group.end - group.start + 1 }, (_, i) => group.start + i).map(level => {
                  const locked = level > save.unlocked
                  const stars = save.stars[level] || 0
                  return (
                    <button key={level} type="button" className="level-cell" disabled={locked} onClick={() => goLevel(level)}
                      title={locked ? t.lockedWord : `${t.levelsMenu} ${level}`}>
                      <strong>{locked ? '🔒' : level}</strong>
                      <span>{'★'.repeat(stars) || ' '}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

function RewardsPanel({ t, wallet, save, persistWallet, persistSave }: MenuProps) {
  const today = dateKey()
  const dailyClaimed = wallet.day === today
  const dailyAmount = 100 + Math.min(wallet.streak || 0, 7) * 20
  const claimDaily = () => {
    if (dailyClaimed) return
    const streak =
      wallet.lastDay === dateKey(-1) ? (wallet.streak || 0) + 1 : 1
    persistWallet({ ...wallet, streak, lastDay: today, day: today, coins: (wallet.coins || 0) + 100 + Math.min(streak, 7) * 20 })
  }
  const isToday = wallet.dailyDay === today
  const dailyValues = {
    wins: isToday ? wallet.daily?.wins || 0 : 0,
    matches: isToday ? wallet.daily?.matches || 0 : 0,
    stars: isToday ? wallet.daily?.stars || 0 : 0,
  }
  const goalLabels = [t.winsGoal, t.matchesGoal, t.starsGoal]
  const goalsDone = DAILY_GOALS.every(goal => dailyValues[goal.key] >= goal.target)
  const chestAmount = 225
  const claimChest = () => {
    if (!goalsDone || wallet.dailyClaim) return
    persistWallet({ ...wallet, dailyClaim: true, coins: (wallet.coins || 0) + chestAmount })
  }
  const claimAchievement = (id: string, reward: number) => {
    persistSave({ ...save, achievements: { ...save.achievements, [id]: { unlocked: true, claimed: true } } })
    persistWallet({ ...wallet, coins: (wallet.coins || 0) + reward })
  }
  return (
    <div className="menu-body">
      <div className="reward-card">
        <div className="reward-art">🎁</div>
        <div>
          <b>{t.dailyBonus}</b>
          <span>{dailyClaimed ? `🔥 ${t.streak}: ${wallet.streak || 0}` : <>+{dailyAmount} <Coin /></>}</span>
        </div>
        <button className="gold-button mini" disabled={dailyClaimed} onClick={claimDaily}>
          {dailyClaimed ? t.claimed : t.claim}
        </button>
      </div>
      <div className="menu-section">{t.dailyGoals}</div>
      {DAILY_GOALS.map((goal, i) => (
        <div className="goal-row" key={goal.key}>
          <span>{goalLabels[i]}</span>
          <div className="progress"><i style={{ width: `${Math.min(100, dailyValues[goal.key] / goal.target * 100)}%` }} /></div>
          <b>{Math.min(dailyValues[goal.key], goal.target)}/{goal.target}</b>
        </div>
      ))}
      <div className="reward-card">
        <div className="reward-art">🧰</div>
        <div>
          <b>{t.chestBonus}</b>
          <span>+{chestAmount} <Coin /></span>
        </div>
        <button className="gold-button mini" disabled={!goalsDone || wallet.dailyClaim} onClick={claimChest}>
          {wallet.dailyClaim ? t.claimed : t.claim}
        </button>
      </div>
      <div className="menu-section">{t.achievements}</div>
      {ACHIEVEMENT_META.map((meta, i) => {
        const state = save.achievements[meta.id]
        const progress = Math.min(achievementProgress(wallet, save, meta.id), meta.target)
        const ready = progress >= meta.target && !state?.claimed
        return (
          <div className="reward-card" key={meta.id}>
            <div className="reward-art">{['🏆', '⭐', '🎯', '🌟'][i]}</div>
            <div>
              <b>{t.achievementList[i].name}</b>
              <span>{t.achievementList[i].desc} · {progress}/{meta.target} · {meta.reward} <Coin /></span>
            </div>
            <button className="gold-button mini" disabled={!ready} onClick={() => claimAchievement(meta.id, meta.reward)}>
              {state?.claimed ? t.claimed : t.claim}
            </button>
          </div>
        )
      })}
    </div>
  )
}

function SettingsPanel({ t, audioOn, volume, brightness, full, onSound, onVolume, onBrightness, onLanguage, onFullscreen, onHelp }: {
  t: Ui; audioOn: boolean; volume: number; brightness: number; full: boolean
  onSound: () => void; onVolume: (v: number) => void; onBrightness: (v: number) => void
  onLanguage: () => void; onFullscreen: () => void; onHelp: () => void
}) {
  return (
    <div className="menu-body settings-body">
      <div className="setting-row">
        <span>🔊 {t.soundWord}</span>
        <button className="gold-button mini" onClick={onSound}>{audioOn ? t.soundOn : t.soundOff}</button>
      </div>
      <div className="setting-row">
        <span>🎵 {t.volume} <b>{volume}</b></span>
        <input type="range" min={0} max={10} step={1} value={volume} aria-label={t.volume}
          onChange={e => onVolume(Number(e.target.value))} />
      </div>
      <div className="setting-row">
        <span>☀️ {t.brightness} <b>{brightness}</b></span>
        <input type="range" min={0} max={10} step={1} value={brightness} aria-label={t.brightness}
          onChange={e => onBrightness(Number(e.target.value))} />
      </div>
      <div className="setting-row">
        <span>🌐 {t.language}</span>
        <button className="gold-button mini" onClick={onLanguage}>{t.languageCode}</button>
      </div>
      <div className="setting-row">
        <span>{t.fullscreenOff}</span>
        <button className="gold-button mini" onClick={onFullscreen}>{full ? t.fullscreenOn : t.fullscreenOff}</button>
      </div>
      <div className="setting-row">
        <span>❓ {t.help}</span>
        <button className="gold-button mini" onClick={onHelp}>{t.openWord}</button>
      </div>
      <p className="menu-hint">{t.settingsSync}</p>
    </div>
  )
}

function SagaMap({ island, t, locale, save, onLevel, onBridge, onOpenIsland }: {
  island: number; t: Ui; locale: Locale; save: SaveData
  onLevel: (level: number) => void; onBridge: () => void; onOpenIsland: () => void
}) {
  const world = worlds[island]
  const [start, end] = worldRange(island)
  const levels = Array.from({ length: end - start + 1 }, (_, i) => start + i)
  const unlocked = save.unlocked
  const hasNext = island + 1 < worlds.length
  const nextUnlocked = hasNext && worldRange(island + 1)[0] <= unlocked
  const bridge = sagaPoint(levels.length)
  const bridgePoint: [number, number] = levels.length >= 15 ? [50, 20] : bridge
  const avatarLevel = unlocked >= start && unlocked <= end ? unlocked : unlocked > end ? null : null
  const points = [...levels.map((_, i) => sagaPoint(i)), bridgePoint]
  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0]} ${p[1]}`).join(' ')
  return (
    <section className="saga-stage" aria-label={world[locale].name} style={{ '--accent': world.accent } as CSSProperties}>
      <button type="button" className="saga-art" onClick={onOpenIsland} aria-label={`${world[locale].name} — ${t.islandDetails}`}>
        <img src={islandArt[island]} alt="" draggable={false} />
      </button>
      <svg className="saga-path-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d={pathD} fill="none" stroke="#0d1c3f" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" opacity=".65" vectorEffect="non-scaling-stroke" />
        <path d={pathD} fill="none" stroke="#ffdf7e" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="3 2.4" opacity=".95" vectorEffect="non-scaling-stroke" />
      </svg>
      {levels.map((level, i) => {
        const [x, y] = sagaPoint(i)
        const locked = level > unlocked
        const stars = save.stars[level] || 0
        const isCurrent = level === unlocked
        return (
          <span key={level} className="saga-node-wrap" style={{ left: `${x}%`, top: `${y}%` }}>
            {isCurrent && <img className="saga-avatar" src={mascot} alt="" draggable={false} />}
            <button type="button"
              className={`saga-node${locked ? ' locked' : ''}${stars > 0 ? ' done' : ''}${isCurrent ? ' current' : ''}`}
              style={{ '--accent': world.accent } as CSSProperties}
              onClick={() => onLevel(level)} aria-label={`${t.levelsMenu} ${level}${locked ? ` — ${t.lockedWord}` : ''}`}
              aria-current={isCurrent ? 'step' : undefined}>
              {locked ? '🔒' : level}
            </button>
            {stars > 0 && <span className="saga-stars">{'★'.repeat(stars)}</span>}
          </span>
        )
      })}
      {hasNext && (
        <span className="saga-node-wrap" style={{ left: `${bridgePoint[0]}%`, top: `${bridgePoint[1]}%` }}>
          <button type="button" className={`saga-bridge${nextUnlocked ? '' : ' locked'}`} onClick={onBridge}
            aria-label={nextUnlocked ? `${t.nextIsland}: ${worlds[island + 1][locale].name}` : `${t.lockedWord} — ${worlds[island + 1][locale].name}`}>
            ➜
          </button>
          <span className="saga-bridge-label">{nextUnlocked ? worlds[island + 1][locale].name : `🔒 ${worlds[island + 1][locale].name}`}</span>
        </span>
      )}
      {avatarLevel === null && unlocked > end && hasNext && (
        <img className="saga-avatar bridge-avatar" src={mascot} alt="" draggable={false} style={{ left: `${bridgePoint[0]}%`, top: `${bridgePoint[1]}%` }} />
      )}
    </section>
  )
}

export default function App() {
  const card = useRef<HTMLElement>(null)
  const help = useRef<HTMLDialogElement>(null)
  const menu = useRef<HTMLDialogElement>(null)
  const sound = useRef<ReturnType<typeof createSound> | null>(null)
  const [audio, setAudio] = useState(false)
  const [full, setFull] = useState(false)
  const [current, setCurrent] = useState<number | null>(null)
  const [saga, setSaga] = useState<number>(() => islandForLevel(loadSaveData().unlocked))
  const [sagaLevel, setSagaLevel] = useState<number | null>(null)
  const [panel, setPanel] = useState<PanelKey | null>(null)
  const [wallet, setWallet] = useState<WalletData>(loadWallet)
  const [save, setSave] = useState<SaveData>(loadSaveData)
  const [volume, setVolumeState] = useState(() => Math.max(0, Math.min(10, Number(localStorage.getItem('cub_volume') || '5') || 0)))
  const [brightness, setBrightnessState] = useState(() => Math.max(0, Math.min(10, Number(localStorage.getItem('cub_brightness') || '5') || 0)))
  const [locale, setLocale] = useState<Locale>(() => localStorage.getItem('cub_locale') === 'ar' ? 'ar' : 'en')
  const selected = useRef<number | null>(null)
  const t = ui[locale]

  const persistWallet = useCallback((next: WalletData) => {
    setWallet(next)
    try { localStorage.setItem('cub_wallet', JSON.stringify(next)) } catch { /* ignore */ }
  }, [])
  const persistSave = useCallback((next: SaveData) => {
    setSave(next)
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(next)) } catch { /* ignore */ }
  }, [])
  const refreshData = useCallback(() => {
    setWallet(loadWallet())
    setSave(loadSaveData())
  }, [])
  const claimable = useMemo(() => {
    const today = dateKey()
    const daily = wallet.day === today ? 0 : 1
    const goals = wallet.dailyDay === today &&
      (wallet.daily?.wins || 0) >= 3 && (wallet.daily?.matches || 0) >= 50 && (wallet.daily?.stars || 0) >= 6 && !wallet.dailyClaim ? 1 : 0
    const achievements = ACHIEVEMENT_META.filter(meta =>
      !save.achievements[meta.id]?.claimed && achievementProgress(wallet, save, meta.id) >= meta.target).length
    return daily + goals + achievements
  }, [wallet, save])

  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
    document.title = t.documentTitle
    try { localStorage.setItem('cub_locale', locale) } catch { /* ignore */ }
  }, [locale, t.documentTitle])

  useEffect(() => {
    document.documentElement.style.filter = `brightness(${0.55 + (brightness / 10) * 0.9})`
  }, [brightness])

  const setBrightness = useCallback((value: number) => {
    const next = Math.max(0, Math.min(10, Math.round(value) || 0))
    setBrightnessState(next)
    try { localStorage.setItem('cub_brightness', String(next)) } catch { /* ignore */ }
  }, [])

  const setVolume = useCallback((value: number) => {
    const next = sound.current?.setVolume(value) ?? Math.max(0, Math.min(10, Math.round(value) || 0))
    if (!sound.current) { try { localStorage.setItem('cub_volume', String(next)) } catch { /* ignore */ } }
    setVolumeState(next)
  }, [])

  const toggleSound = useCallback(() => setAudio(sound.current?.toggle() ?? false), [])

  const openPanel = useCallback((key: PanelKey) => {
    refreshData()
    setPanel(key)
    sound.current?.chime(null)
    if (!menu.current?.open) menu.current?.showModal()
  }, [refreshData])

  const closePanel = useCallback(() => menu.current?.close(), [])

  const select = useCallback<Select>(id => {
    selected.current = id
    setCurrent(id)
    setSagaLevel(null)
    if (id !== null) setSaga(id)
    sound.current?.chime(id)
  }, [])

  useLayoutEffect(() => {
    if (current !== null) {
      card.current?.scrollTo(0, 0)
      if (!card.current?.contains(document.activeElement)) card.current?.focus({ preventScroll: true })
    }
  }, [current])

  useEffect(() => {
    sound.current = createSound()
    const updateFull = () => setFull(!!document.fullscreenElement)
    const keys = (e: KeyboardEvent) => {
      if (help.current?.open || menu.current?.open || e.altKey || e.metaKey || e.ctrlKey) return
      if (e.key === 'Escape') { select(null); setSagaLevel(null) }
      if (e.key === '?') help.current?.showModal()
      if (/^[0-9]$/.test(e.key)) {
        const target = e.key === '0' ? 9 : Number(e.key) - 1
        if (selected.current !== null) select(target)
        else setSaga(target)
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const dir = e.key === 'ArrowLeft' ? -1 : 1
        if (selected.current !== null) select(Math.max(0, Math.min(worlds.length - 1, selected.current + dir)))
        else setSaga(value => Math.max(0, Math.min(worlds.length - 1, value + dir)))
      }
    }
    document.addEventListener('fullscreenchange', updateFull)
    window.addEventListener('keydown', keys)
    return () => {
      window.removeEventListener('keydown', keys)
      document.removeEventListener('fullscreenchange', updateFull)
      sound.current?.dispose()
    }
  }, [select])

  const home = () => { select(null); setSaga(islandForLevel(save.unlocked)) }
  const goSaga = (index: number) => {
    setSaga(Math.max(0, Math.min(worlds.length - 1, index)))
    setSagaLevel(null)
    sound.current?.chime(Math.max(0, Math.min(worlds.length - 1, index)))
  }
  const goIsland = (index: number) => {
    const target = Math.max(0, Math.min(worlds.length - 1, index))
    if (current !== null) select(target)
    else goSaga(target)
  }
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void document.documentElement.requestFullscreen().catch(() => setFull(false))
  }
  const toggleLocale = () => setLocale(value => value === 'en' ? 'ar' : 'en')

  return (
    <main className={`valley relative isolate h-dvh w-screen overflow-hidden select-none${current !== null ? ' focused' : ''}`}>
      <link rel="icon" type="image/png" href={icon} />
      <div className="sky absolute inset-0 pointer-events-none" />
      <SagaMap island={saga} t={t} locale={locale} save={save}
        onLevel={(level) => { setSagaLevel(level); sound.current?.chime(saga) }}
        onBridge={() => { if (worldRange(saga + 1)?.[0] <= save.unlocked) goSaga(saga + 1); else setSagaLevel(worldRange(saga + 1)[0]) }}
        onOpenIsland={() => select(saga)} />
      <header className="hud pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between">
        <Heading t={t} />
        <div className="tools pointer-events-auto flex items-center">
          <Control label={t.language} onClick={toggleLocale} extra="language"><Languages /><span>{t.languageCode}</span></Control>
          {document.fullscreenEnabled && (
            <Control label={full ? t.fullscreenOn : t.fullscreenOff} onClick={toggleFull}>
              {full ? <Minimize /> : <Maximize />}
            </Control>
          )}
        </div>
      </header>
      <nav className="home-dock pointer-events-auto" aria-label={t.menu}>
        <button type="button" className="wallet-chip" onClick={() => openPanel('shop')} aria-label={t.balance}>
          <span><Coin /> {wallet.coins || 0}</span>
          <span>💎 {wallet.gems || 0}</span>
        </button>
        {([
          { key: 'shop' as PanelKey, img: shopImg, label: t.shop, badge: 0 },
          { key: 'rounds' as PanelKey, img: roundsImg, label: t.rounds, badge: 0 },
          { key: 'levels' as PanelKey, img: levelsImg, label: t.levelsMenu, badge: 0 },
          { key: 'rewards' as PanelKey, img: rewardsImg, label: t.rewards, badge: claimable },
          { key: 'settings' as PanelKey, img: settingsImg, label: t.settings, badge: 0 },
        ]).map(item => (
          <button key={item.key} type="button" className="home-btn" onClick={() => openPanel(item.key)} aria-label={item.label} title={item.label}>
            <img src={item.img} alt="" draggable={false} />
            <span>{item.label}</span>
            {item.badge > 0 && <i className="home-badge">{item.badge}</i>}
          </button>
        ))}
      </nav>
      <footer className="map-footer saga-footer absolute inset-x-0 bottom-0 flex items-end justify-between pointer-events-none">
        <nav className="saga-nav pointer-events-auto" aria-label={t.worlds}>
          <Control label={`${t.prevIsland}: ${saga > 0 ? worlds[saga - 1][locale].name : ''}`} onClick={() => goIsland(saga - 1)} disabled={saga === 0}><ChevronLeft /></Control>
          <div className="saga-dots">
            {worlds.map((world, i) => (
              <button key={world.en.name} type="button"
                className={`saga-dot${i === saga ? ' active' : ''}${worldRange(i)[0] > save.unlocked ? ' locked' : ''}`}
                style={{ '--accent': world.accent } as CSSProperties}
                onClick={() => goIsland(i)} aria-label={`${t.world} ${i + 1}: ${world[locale].name}`} aria-current={i === saga ? 'true' : undefined}>
                {worldRange(i)[0] > save.unlocked ? '🔒' : i + 1}
              </button>
            ))}
          </div>
          <Control label={`${t.nextIsland}: ${saga + 1 < worlds.length ? worlds[saga + 1][locale].name : ''}`} onClick={() => goIsland(saga + 1)} disabled={saga === worlds.length - 1}><ChevronRight /></Control>
        </nav>
      </footer>
      {sagaLevel !== null && current === null && (
        <div className="panel saga-level-card" role="dialog" aria-labelledby="saga-level-title">
          <button type="button" className="control close" onClick={() => setSagaLevel(null)} aria-label={t.closeWord}><X /></button>
          <div className="saga-level-num">{sagaLevel}</div>
          <h2 id="saga-level-title">{levelGroupName(saga, sagaLevel, locale)}</h2>
          <div className="saga-level-stars">{'★'.repeat(save.stars[sagaLevel] || 0) || '☆☆☆'}</div>
          {sagaLevel > save.unlocked
            ? <p>{t.lockedLevel}</p>
            : <button type="button" className="gold-button" onClick={() => goLevel(sagaLevel)}><MousePointerClick /> {t.playLevel} {sagaLevel}</button>}
        </div>
      )}
      {current !== null && <WorldCard index={current} select={select} card={card} locale={locale} t={t} save={save} />}
      <Help dialog={help} t={t} />
      <dialog className="panel menu-panel" ref={menu} aria-labelledby="menu-title"
        onClose={() => setPanel(null)}
        onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
        {panel !== null && (
          <>
            <button type="button" className="control close" onClick={closePanel} aria-label={t.closeWord}><X /></button>
            <div className="divider"><Spark /></div>
            <h2 id="menu-title">{panel === 'shop' ? t.shop : panel === 'rounds' ? t.rounds : panel === 'levels' ? t.levelsMenu : panel === 'rewards' ? t.rewards : t.settings}</h2>
            <div className="menu-balance" aria-label={t.balance}>
              <span><Coin /> {wallet.coins || 0} {t.coins}</span>
              <span>💎 {wallet.gems || 0} {t.gems}</span>
            </div>
            {panel === 'shop' && <ShopPanel t={t} locale={locale} wallet={wallet} save={save} persistWallet={persistWallet} persistSave={persistSave} />}
            {panel === 'rounds' && <RoundsPanel t={t} locale={locale} wallet={wallet} save={save} persistWallet={persistWallet} persistSave={persistSave} />}
            {panel === 'levels' && <LevelsPanel t={t} locale={locale} wallet={wallet} save={save} persistWallet={persistWallet} persistSave={persistSave} />}
            {panel === 'rewards' && <RewardsPanel t={t} locale={locale} wallet={wallet} save={save} persistWallet={persistWallet} persistSave={persistSave} />}
            {panel === 'settings' && (
              <SettingsPanel t={t} audioOn={audio} volume={volume} brightness={brightness} full={full}
                onSound={toggleSound} onVolume={setVolume} onBrightness={setBrightness}
                onLanguage={toggleLocale} onFullscreen={toggleFull}
                onHelp={() => { closePanel(); help.current?.showModal() }} />
            )}
          </>
        )}
      </dialog>
    </main>
  )
}
