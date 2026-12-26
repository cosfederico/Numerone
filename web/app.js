// UI of the web app. Screens are HTML strings; clicks reach `actions` through data-do / data-arg attributes.
// The user's name is the only free text put in HTML, and cleanName() strips every markup character from it.
import {
  LENGTH, MAX_NAME, cleanName, correct, errors, exportData, fastest, formatDelta, formatTime, generateNumerone, goalsAfter,
  mergeData, ok, parseExport, parseSeconds, validName,
} from './core.js'
import { languages } from './strings.js'

const VERSION = '1.1.1'
const SITE = 'https://vincenzopalmisano.net'
const REVEAL_MS = LENGTH * 40
const CELEBRATION_MS = 6500

const $ = selector => document.querySelector(selector)
const screen = $('#screen'), nav = $('#nav'), overlay = $('#overlay'), tip = $('#tip'), dialog = $('#dialog'), file = $('#file')

// --- Storage: one localStorage key per Android JSON file ---

const load = (key, fallback) => JSON.parse(localStorage.getItem('numerone.' + key)) ?? fallback
function save(key, value) {
  try {
    localStorage.setItem('numerone.' + key, JSON.stringify(value))
  } catch {
    message(S.saveFailed)
  }
}

let runs, goals, settings, S, formats
function loadAll() {
  runs = load('runs', [])
  goals = load('goals', { target: null, reached: [] })
  settings = load('settings', { name: '', lang: navigator.language.startsWith('en') ? 'en' : 'it' })
  settings.name = validName(settings.name) ?? ''
  useLanguage()
}
function useLanguage() {
  S = languages[settings.lang] ?? languages.it
  document.documentElement.lang = settings.lang
  const format = options => new Intl.DateTimeFormat(S.locale, options)
  formats = {
    day: format({ day: 'numeric', month: 'short', year: 'numeric' }),
    shortDay: format({ day: 'numeric', month: 'short' }),
    hour: format({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
    weekday: format({ weekday: 'short' }),
    month: format({ month: 'short' }),
    monthYear: format({ month: 'short', year: '2-digit' }),
  }
}
const saveRuns = value => save('runs', (runs = value))
const saveGoals = value => save('goals', (goals = value))
function saveSettings(change) {
  save('settings', (settings = { ...settings, ...change }))
  useLanguage()
}

// --- Shared pieces ---

const icon = (d, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
const ICONS = {
  back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
  right: 'M8.59 16.59 13.17 12 8.59 7.41 10 6l6 6-6 6z',
  close: 'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
  share: 'M12 2 7.5 6.5l1.4 1.4L11 5.8V15h2V5.8l2.1 2.1 1.4-1.4L12 2zM5 10v12h14V10h-4v2h2v8H7v-8h2v-2H5z',
  eye: 'M12 6c3.79 0 7.17 2.13 8.82 5.5C19.17 14.87 15.79 17 12 17s-7.17-2.13-8.82-5.5C4.83 8.13 8.21 6 12 6m0-2C7 4 2.73 7.11 1 11.5 2.73 15.89 7 19 12 19s9.27-3.11 11-7.5C21.27 7.11 17 4 12 4zm0 5c1.38 0 2.5 1.12 2.5 2.5S13.38 14 12 14s-2.5-1.12-2.5-2.5S10.62 9 12 9m0-2c-2.48 0-4.5 2.02-4.5 4.5S9.52 16 12 16s4.5-2.02 4.5-4.5S14.48 7 12 7z',
  settings: 'M19.43 12.98c.04-.32.07-.64.07-.98s-.03-.66-.07-.98l2.11-1.65c.19-.15.24-.42.12-.64l-2-3.46c-.09-.16-.26-.25-.44-.25-.06 0-.12.01-.17.03l-2.49 1c-.52-.4-1.08-.73-1.69-.98l-.38-2.65C14.46 2.18 14.25 2 14 2h-4c-.25 0-.46.18-.49.42l-.38 2.65c-.61.25-1.17.59-1.69.98l-2.49-1c-.06-.02-.12-.03-.18-.03-.17 0-.34.09-.43.25l-2 3.46c-.13.22-.07.49.12.64l2.11 1.65c-.04.32-.07.65-.07.98s.03.66.07.98l-2.11 1.65c-.19.15-.24.42-.12.64l2 3.46c.09.16.26.25.44.25.06 0 .12-.01.17-.03l2.49-1c.52.4 1.08.73 1.69.98l.38 2.65c.03.24.24.42.49.42h4c.25 0 .46-.18.49-.42l.38-2.65c.61-.25 1.17-.59 1.69-.98l2.49 1c.06.02.12.03.18.03.17 0 .34-.09.43-.25l2-3.46c.12-.22.07-.49-.12-.64l-2.11-1.65zm-1.98-1.71c.04.31.05.52.05.73 0 .21-.02.43-.05.73l-.14 1.13.89.7 1.08.84-.7 1.21-1.27-.51-1.04-.42-.9.68c-.43.32-.84.56-1.25.73l-1.06.43-.16 1.13-.2 1.35h-1.4l-.19-1.35-.16-1.13-1.06-.43c-.43-.18-.83-.41-1.23-.71l-.91-.7-1.06.43-1.27.51-.7-1.21 1.08-.84.89-.7-.14-1.13c-.03-.31-.05-.54-.05-.74s.02-.43.05-.73l.14-1.13-.89-.7-1.08-.84.7-1.21 1.27.51 1.04.42.9-.68c.43-.32.84-.56 1.25-.73l1.06-.43.16-1.13.2-1.35h1.39l.19 1.35.16 1.13 1.06.43c.43.18.83.41 1.23.71l.91.7 1.06-.43 1.27-.51.7 1.21-1.07.85-.89.7.14 1.13zM12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm0 6c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z',
  tabs: [
    'M12.36 6l.4 2H18v6h-3.36l-.4-2H7V6h5.36M14 4H5v17h2v-7h5.6l.4 2h7V6h-5.6L14 4z',
    'M15 1H9v2h6V1zm-4 13h2V8h-2v6zm8.03-6.61 1.42-1.42c-.43-.51-.9-.99-1.41-1.41l-1.42 1.42C16.07 4.74 14.12 4 12 4c-4.97 0-9 4.03-9 9s4.02 9 9 9 9-4.03 9-9c0-2.12-.74-4.07-1.97-5.61zM12 20c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z',
    'M3.5 18.49l6-6.01 4 4L22 6.92l-1.41-1.41-7.09 7.97-4-4L2 16.99z',
  ],
}

const pill = (text, color, action, attrs = '') => `<button class="pill ${color}" data-do="${action}" ${attrs}>${text}</button>`
const digits = (text, cls = () => '', extra = '') =>
  `<div class="digits ${extra}"><span>${[...text].map((c, i) => `<i class="${cls(i)}" style="--i:${i}">${c}</i>`).join('')}</span></div>`
const verdict = run => i => (ok(run, i) ? 'good' : 'bad')
const dateTime = t => `${formats.day.format(t)} · ${formats.hour.format(t)}`

function popup(html) {
  dialog.innerHTML = `<form>${html}</form>`
  if (!dialog.open) dialog.showModal()
}
const message = text => popup(`<p>${text}</p><div class="actions"><button data-do="closeDialog">${S.ok}</button></div>`)

// --- App shell ---

let tab = 1
let later // the one pending timeout of the current screen

function render() {
  clearTimeout(later)
  const known = settings.name !== ''
  nav.hidden = !known
  nav.innerHTML = S.tabs.map((label, i) =>
    `<button data-do="tab" data-arg="${i}" ${i === tab ? 'aria-current="page"' : ''}><span>${icon(ICONS.tabs[i])}</span>${label}</button>`).join('')
  if (!known) renderWelcome()
  else [renderGoal, renderPractice, renderResults][tab]()
  if (known) screen.insertAdjacentHTML('beforeend',
    `<button class="iconButton gear" data-do="settings" aria-label="${S.settings}">${icon(ICONS.settings)}</button>`)
  renderTip()
}

const nameField = value => `
  <input id="name" class="field" value="${value}" aria-label="${S.name}" autocomplete="given-name" autocapitalize="words" spellcheck="false">
  <small class="hint">${S.nameHint(MAX_NAME)} · <span id="nameLength">${value.length}</span>/${MAX_NAME}</small>`
const languageChips = () => `<div class="chips">${[['it', 'Italiano'], ['en', 'English']].map(([code, label]) =>
  `<button type="button" class="chip" data-do="language" data-arg="${code}" aria-pressed="${settings.lang === code}">${label}</button>`).join('')}</div>`

let typedName = ''
function renderWelcome() {
  screen.innerHTML = `<form class="welcome">
    ${languageChips()}
    <h1>${S.welcome}</h1>
    <p>${S.askName}</p>
    ${nameField(typedName)}
    ${pill(S.letsGo, 'ink', 'welcome', validName(typedName) ? '' : 'disabled')}
  </form>`
}

const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const isAndroid = /Android/.test(navigator.userAgent)
const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches

function renderTip() {
  tip.hidden = installed || !(isIos || isAndroid) || load('tipClosed', false)
  if (!tip.hidden) tip.innerHTML = `
    <div><b>${S.installTitle}</b><p>${isIos ? S.installIos(icon(ICONS.share)) : S.installAndroid}</p></div>
    <button class="iconButton" data-do="closeTip" aria-label="${S.close}">${icon(ICONS.close)}</button>`
}

// --- Practice ---

const practice = { phase: 'idle', number: '', input: '', start: 0, millis: 0, time: 0, showTimer: true }

function setPhase(phase) {
  practice.phase = phase
  keepAwake()
  render()
}

function next() {
  practice.number = generateNumerone()
  practice.input = ''
  practice.millis = 0
  setPhase('ready')
}

const cells = ms => [...formatTime(ms)].map(c => `<span class="${/\d/.test(c) ? '' : 'mark'}">${c}</span>`).join('')

function renderPractice() {
  const { phase, number, input, millis, showTimer } = practice
  const { name } = settings
  const run = { time: practice.time, millis, number, input }
  const button = {
    idle: () => pill(S.start, 'ink', 'next'),
    ready: () => pill(S.memorize, 'green', 'memorize'),
    memorizing: () => pill(S.stop, 'ink', 'stop'),
    recall: () => pill(S.send, 'ink', 'send', input.length === LENGTH ? '' : 'disabled'),
    done: () => '',
  }[phase]()
  const body = {
    // Placeholder digits while blurred, so nothing leaks before the timer starts.
    ready: () => `<div id="memorize" class="blurred">${digits('0'.repeat(LENGTH))}<p>${S.readyHint(name)}</p></div>`,
    memorizing: () => `<div id="memorize">${digits(number)}<p>${S.memorizeHint}</p></div>`,
    recall: () => `<div class="slide"><label class="label" for="answer">${S.writeNumber}</label><div class="answer">
      <div id="typed">${typedDigits()}</div>
      <input id="answer" inputmode="numeric" autocomplete="off" value="${input}"></div></div>`,
    done: () => `<div class="slide"><div class="label">Numerone</div>${digits(number, verdict(run), 'reveal')}
      <div class="label">${S.yourAnswer}</div>${digits(input, verdict(run), 'judge')}<div id="verdict"></div></div>`,
  }[phase]

  screen.innerHTML = `<div class="practice">
    ${phase === 'ready' ? `<button class="iconButton arrow" data-do="undo" aria-label="${S.back}">${icon(ICONS.back)}</button>` : ''}
    <div class="motto">“${S.motto}”</div>
    <div class="stage"><div class="${phase === 'idle' || phase === 'ready' ? 'rise' : ''}">${phase === 'idle'
      ? `<h1 class="title">Numerone</h1><p>${S.idleSubtitle(name)}</p>`
      : `${phase === 'done'
        ? `<div class="label">${S.timer}</div>`
        : `<button id="eye" class="label" data-do="toggleTimer"></button>`}
        <div id="timer" role="timer">${cells(millis)}</div>${body()}`}</div></div>
    <div class="bar">${button}</div>
  </div>`

  if ($('#eye')) updateEye()
  if (phase === 'memorizing') tick()
  if (phase === 'recall' && overlay.hidden) focusAnswer()
  if (phase === 'done') later = setTimeout(() => showVerdict(run), REVEAL_MS)
}

const typedDigits = () => digits(practice.input.padEnd(LENGTH, '0'), i => (i < practice.input.length ? '' : 'empty'))
const focusAnswer = () => $('#answer')?.focus({ preventScroll: true })

function updateEye() {
  const { showTimer } = practice
  $('#eye').innerHTML = `${S.timer} ${icon(ICONS.eye, showTimer ? '' : 'off')}`
  $('#eye').setAttribute('aria-label', showTimer ? S.hideTimer : S.showTimer)
  $('#timer').classList.toggle('hiddenTimer', !showTimer)
}

let frame
function tick() {
  cancelAnimationFrame(frame)
  const timer = $('#timer')
  if (practice.phase !== 'memorizing' || !timer) return
  const text = formatTime(elapsed())
  ;[...text].forEach((c, i) => { if (timer.children[i].textContent !== c) timer.children[i].textContent = c })
  frame = requestAnimationFrame(tick)
}
// Date.now and not performance.now, which stops while an iPhone sleeps.
const elapsed = () => Math.max(0, Date.now() - practice.start)

function showVerdict(run) {
  const { name } = settings
  const prior = runs.filter(r => r.time < run.time)
  const best = fastest(prior)
  const last = prior.at(-1)
  const right = correct(run)
  const record = right && (!best || run.millis < best.millis)
  const stat = (label, r, extra = '') => `<div class="stat"><div><div class="label">${label}</div>
    <span class="serif">${r ? formatTime(r.millis) : '—'}</span>${extra}</div>
    ${r ? `<b class="${run.millis < r.millis ? 'good' : 'bad'}">${formatDelta(run.millis - r.millis)}</b>` : ''}</div>`
  $('#verdict').innerHTML = `<div class="rise">
    <h2 class="${right ? 'good' : 'bad'}">${right ? S.bravo(name) : S.peccato(name)}</h2>
    <p>${record ? S.newRecord : right ? S.allCorrect : S.wrongDigits(errors(run))}</p>
    ${stat(S.lastAttempt, last, last ? S.errorsShort(errors(last)) : '')}${stat(S.record, best)}</div>`
  $('.bar').innerHTML = pill(right ? S.goOn : S.retry, right ? 'green' : 'ink', 'next')
  const goal = goals.reached.find(g => g.time === run.time)
  if (goal) celebrate(goal)
  else if (record) confetti(screen, ['#4C8A5A', '#C0503F', '#2A2623', '#C9A646', '#DDD3C1'], 120)
}

/** The biggest celebration: golden overlay, gold confetti and rising claps. Tap or wait to continue. */
function celebrate(goal) {
  const claps = Array.from({ length: 28 }, () =>
    `<span class="clap" style="left:${Math.random() * 85}%;font-size:${28 + Math.random() * 32}px;animation-delay:${Math.random() * 0.65 * CELEBRATION_MS}ms">👏</span>`)
  screen.insertAdjacentHTML('beforeend', `<div class="celebration" data-do="celebrated" role="button" tabindex="0">${claps.join('')}
    <div class="prize"><div class="trophy gold"></div>
    <h2 class="goldText">${S.goalReached(settings.name)}</h2>
    <div class="goldText serif prizeTime">${formatTime(goal.target)}</div>
    <p>${S.punto7(settings.name)}</p></div></div>`)
  confetti($('.celebration'), ['#C9A646', '#F1DE8F', '#9A7621', '#FFF4C9'], 240)
  later = setTimeout(actions.celebrated, CELEBRATION_MS)
}

const calm = matchMedia('(prefers-reduced-motion: reduce)')
function confetti(parent, colors, count) {
  if (calm.matches) return
  const canvas = parent.appendChild(Object.assign(document.createElement('canvas'), { className: 'confetti' }))
  const { ctx, width } = canvas2d(canvas)
  const pieces = Array.from({ length: count }, () => ({
    x: Math.random() * width, vx: Math.random() * 160 - 80, vy: Math.random() * 300 + 60, spin: Math.random() * 720 - 360,
    color: colors[Math.floor(Math.random() * colors.length)],
  }))
  const begin = performance.now()
  requestAnimationFrame(function draw(now) {
    const s = Math.max(0, now - begin) / 1000
    if (s > 3.5 || !canvas.isConnected) return canvas.remove()
    ctx.clearRect(0, 0, width, canvas.clientHeight)
    for (const p of pieces) {
      ctx.save()
      ctx.translate(p.x + p.vx * s, p.vy * s + 140 * s * s - 20)
      ctx.rotate((p.spin * s * Math.PI) / 180)
      ctx.fillStyle = p.color
      ctx.fillRect(-6, -3, 12, 6)
      ctx.restore()
    }
    requestAnimationFrame(draw)
  })
}

function canvas2d(canvas) {
  const { clientWidth: width, clientHeight: height } = canvas
  canvas.width = width * devicePixelRatio
  canvas.height = height * devicePixelRatio
  const ctx = canvas.getContext('2d')
  ctx.scale(devicePixelRatio, devicePixelRatio)
  return { ctx, width, height }
}

/** Memorizing takes minutes without touching the screen, longer than an iPhone's auto-lock. */
let lock
async function keepAwake() {
  const busy = ['ready', 'memorizing', 'recall'].includes(practice.phase)
  if (!busy) return lock?.release()
  if (document.visibilityState !== 'visible' || (lock && !lock.released)) return
  lock = await navigator.wakeLock?.request('screen').catch(() => null) // refused e.g. in low power mode
}

// --- Goal ---

function renderGoal() {
  const best = fastest(runs)
  const { target, reached } = goals
  screen.innerHTML = `<div class="page"><h1>${S.goal}</h1>
    <section class="slot"><div class="label gold">🎯 ${S.goal}</div>${target == null
      ? `<p>${S.noGoal}</p>${pill(S.setGoal, 'golden', 'editGoal')}`
      : `<div class="bigTime hollow">${formatTime(target)}</div>
        ${best ? `<p>${best.millis >= target ? S.missing(formatDelta(best.millis - target).slice(1)) : S.recordAlreadyBelow}</p>` : ''}
        <div class="actions center"><button data-do="editGoal">${S.edit}</button><button class="muted" data-do="removeGoal">${S.remove}</button></div>`}
    </section>
    <section class="card"><div class="label">🏁 ${S.record}</div>
      <div class="bigTime">${best ? formatTime(best.millis) : '—'}</div>
      ${best ? `<p>${dateTime(best.time)}</p><p class="strong">${S.beatIt(settings.name)}</p>` : `<p>${S.firstStep}</p>`}
    </section>
    <div class="row"><span class="label">${S.reachedGoals}</span><small>${reached.length}</small></div>
    ${reached.length ? '' : `<p>${S.noReached}</p>`}
    ${reached.toReversed().map(g => `<div class="item goldLine"><div class="trophy gold"></div>
      <div class="grow"><span class="goldText serif itemTime">${formatTime(g.target)}</span><small>${S.reachedWith(formatTime(g.millis))}</small></div>
      <small>${dateTime(g.time)}</small></div>`).join('')}
  </div>`
}

function editGoal() {
  popup(`<h2>${S.goal}</h2><p>${S.goalMottos[Math.floor(Math.random() * S.goalMottos.length)]}</p>
    <div class="suffix"><input id="goal" class="field" inputmode="decimal" autocomplete="off" aria-label="${S.goal}"
      value="${goals.target == null ? '' : (goals.target / 1000).toFixed(2)}"><span>s</span></div>
    <small class="hint" id="goalHint"></small>
    <div class="actions"><button type="button" data-do="closeDialog">${S.cancel}</button><button id="saveGoal" data-do="saveGoal">${S.save}</button></div>`)
  $('#goal').focus()
  updateGoal()
}

/** A goal slower than the record would already be beaten, so it can't be saved. */
function updateGoal() {
  const ms = parseSeconds($('#goal').value)
  const best = fastest(runs)
  const beaten = ms != null && best != null && ms > best.millis
  $('#goalHint').textContent = beaten ? S.goalAlreadyBeaten(formatTime(best.millis)) : ms ? formatTime(ms) : ''
  $('#goalHint').classList.toggle('bad', beaten)
  $('#saveGoal').disabled = ms == null || beaten
}

// --- Results ---

const PERIOD_DAYS = [1, 3, 7, 30, 91, 182, 365, null] // calendar days back from today (inclusive); null = all data
const filters = { period: null, metric: 0, from: '', to: '', timeMode: 0, seconds: '', outcome: 0 }

const dayKey = t => {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
/** Local midnight, `days` calendar days before today. */
const midnight = days => {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - days).getTime()
}

function renderResults() {
  const menu = (key, options) => `<label class="chip menu"><span></span>▾<select data-filter="${key}" aria-label="${S[key === 'outcome' ? 'outcomeChip' : 'timeChip'][0]}">
    ${options.map((o, i) => `<option value="${i}" ${filters[key] === i ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`
  screen.innerHTML = `<div class="page"><h1>${S.resultsTitle}</h1>
    <div class="chips">${S.periods.map((l, i) => `<button class="chip" data-do="period" data-arg="${i}">${l}</button>`).join('')}</div>
    <div class="metrics">${[S.time, S.errors].map((l, i) => `<button data-do="metric" data-arg="${i}">${l}</button>`).join('')}</div>
    <canvas id="chart" role="img"></canvas><small id="noData">${S.noData}</small>
    <div class="row"><span class="label">${S.filters}</span><small id="count"></small></div>
    <div class="chips"><button class="chip menu" id="dates" data-do="dates"></button>
      ${menu('outcome', S.outcomeMenu)}${menu('timeMode', S.timeMenu)}
      <span id="seconds" class="chip"><input data-filter="seconds" inputmode="decimal" placeholder="sec" aria-label="${S.time} (s)" value="${filters.seconds}">s</span></div>
    <div id="list"></div></div>`
  updateResults()
}

function updateResults() {
  // Default: smallest period covering all data, capped at a week.
  const automatic = runs.length ? Math.min(2, PERIOD_DAYS.findIndex(d => d == null || runs[0].time >= midnight(d - 1))) : 0
  const period = filters.period ?? automatic
  document.querySelectorAll('[data-do=period]').forEach((b, i) => b.setAttribute('aria-pressed', i === period))
  document.querySelectorAll('[data-do=metric]').forEach((b, i) => b.setAttribute('aria-pressed', i === filters.metric))
  drawChart(period)

  const { from, to, timeMode, outcome } = filters
  const label = key => (key ? formats.shortDay.format(new Date(key + 'T12:00')) : '…')
  $('#dates').innerHTML = `<span>${from || to ? `${label(from)} – ${label(to)}` : S.dates}</span>▾`
  $('#dates').setAttribute('aria-pressed', !!(from || to))
  for (const [key, chip] of [['outcome', S.outcomeChip], ['timeMode', S.timeChip]]) {
    const el = $(`[data-filter=${key}]`).parentElement
    el.firstChild.textContent = chip[filters[key]]
    el.classList.toggle('on', filters[key] !== 0)
  }
  $('#seconds').hidden = timeMode === 0

  const limit = parseSeconds(filters.seconds)
  const shown = runs.filter(r => {
    const day = dayKey(r.time)
    return (!from || day >= from) && (!to || day <= to) &&
      (limit == null || timeMode === 0 || (timeMode === 1 ? r.millis < limit : r.millis > limit)) &&
      (outcome === 0 || correct(r) === (outcome === 1))
  }).reverse()
  $('#count').textContent = S.results(shown.length)
  $('#list').innerHTML = shown.map(r => `<div class="item"><span class="dot ${correct(r) ? 'good' : 'bad'}"></span>
    <div class="grow"><span class="serif itemTime">${formatTime(r.millis)}</span>${digits(r.number, verdict(r), 'small')}</div>
    <div class="when">${formats.day.format(r.time)}<small>${formats.hour.format(r.time)}</small></div></div>`).join('')
}

function editDates() {
  const field = (id, label) => `<label class="label">${label}<input id="${id}" class="field" type="date" value="${filters[id]}" max="${dayKey(Date.now())}"></label>`
  popup(`${field('from', S.from)}${field('to', S.to)}
    <div class="actions"><button type="button" data-do="resetDates">${S.reset}</button><button data-do="saveDates">${S.ok}</button></div>`)
}

/**
 * Values over time with min/max guides on the y axis and dotted record/goal lines. Few runs in a short period: a stick per
 * run, each labelled with its time. Otherwise: x spans the whole period with sparse calendar ticks.
 */
function drawChart(period) {
  const days = PERIOD_DAYS[period]
  const isTime = filters.metric === 0
  // Times of wrong runs don't count; the error chart is about mistakes, so it keeps every run.
  const data = runs.filter(r => (days == null || r.time >= midnight(days - 1)) && (!isTime || correct(r)))
  const canvas = $('#chart')
  canvas.hidden = !data.length
  $('#noData').hidden = !!data.length
  if (!data.length) return

  const value = isTime ? r => r.millis : errors
  const format = isTime ? formatTime : String
  const values = data.map(value)
  const max = values.reduce((a, b) => Math.max(a, b))
  const min = values.reduce((a, b) => Math.min(a, b))
  canvas.setAttribute('aria-label', `${isTime ? S.time : S.errors}: ${format(min)} – ${format(max)}`)
  const best = fastest(runs)
  // A line above every point would only squash the chart.
  const refs = !isTime ? [] : [[best?.millis, S.record, '#4C8A5A'], [goals.target, S.goal, '#C9A646']].filter(([v]) => v != null && v <= max)

  const sticks = days != null && days <= 3 && data.length <= 12
  const start = sticks || days == null ? data[0].time : midnight(days - 1)
  const end = sticks ? data.at(-1).time : Date.now()
  const hour = t => formats.hour.format(t)
  let ticks = sticks
    ? data.map(r => [r.time, days === 1 ? hour(r.time) : `${formats.weekday.format(r.time)} ${hour(r.time)}`])
    : calendarTicks(start, end)
  if (!ticks.length) ticks = data.map(r => [r.time, `${formats.shortDay.format(r.time)} ${hour(r.time)}`])

  const { ctx, width, height } = canvas2d(canvas)
  const R = 4
  ctx.font = '11px Inter, sans-serif'
  ctx.textBaseline = 'middle'
  const gutter = Math.max(...[max, min].map(v => ctx.measureText(format(v)).width)) + 10
  const left = gutter + R, right = width - R, top = 8 + R, bottom = height - 22
  const x = t => (end > start ? left + ((right - left) * (t - start)) / (end - start) : (left + right) / 2)
  const y = v => bottom - ((bottom - top) * v) / Math.max(max, 1)
  const line = (points, color, lineWidth, dash = []) => {
    ctx.beginPath()
    points.forEach(([px, py]) => ctx.lineTo(px, py))
    ctx.setLineDash(dash)
    ctx.lineCap = dash[0] === 0 ? 'round' : 'butt' // round caps on zero-length dashes = dots
    ctx.strokeStyle = color
    ctx.lineWidth = lineWidth
    ctx.stroke()
  }

  line([[gutter, bottom], [width, bottom]], '#DDD3C1', 1)
  const labels = y(min) - y(max) < 17 ? [max] : [max, min] // drop min when too close to the max label
  for (const v of labels) {
    if (v > 0) line([[gutter, y(v)], [width, y(v)]], '#DDD3C1', 1, [3, 3])
    ctx.fillStyle = '#8C8377'
    ctx.fillText(format(v), 0, y(v))
  }
  for (const [v, , color] of refs) line([[gutter, y(v)], [width, y(v)]], color, 1.5, [0, 4])

  const points = data.map(r => [x(r.time), y(value(r))])
  if (sticks) for (const [px, py] of points) line([[px, bottom], [px, py]], '#8C837759', 1)
  line(points, '#2A2623', 1.5)
  data.forEach((r, i) => {
    ctx.beginPath()
    ctx.arc(...points[i], R, 0, 2 * Math.PI)
    ctx.fillStyle = correct(r) ? '#4C8A5A' : '#C0503F'
    ctx.fill()
  })

  // X labels: centered under sticks, left-aligned on calendar ticks; skipped when they would overlap.
  let lastRight = -Infinity
  for (const [t, text] of ticks) {
    const w = ctx.measureText(text).width
    const lx = Math.min(Math.max(sticks ? x(t) - w / 2 : x(t) + 3, gutter), width - w)
    if (lx < lastRight + 8) continue
    lastRight = lx + w
    if (!sticks) line([[x(t), bottom], [x(t), bottom + 4]], '#8C8377', 1)
    ctx.fillStyle = '#8C8377'
    ctx.fillText(text, lx, bottom + 13)
  }

  // Line tags last: small tinted pills at the left edge, so they cover old points, not new ones.
  ctx.font = '500 9px Inter, sans-serif'
  ctx.letterSpacing = '1.4px'
  for (const [v, label, color] of refs) {
    const text = label.toUpperCase()
    const w = ctx.measureText(text).width + 14
    ctx.beginPath()
    ctx.roundRect(gutter, y(v) - 8.5, w, 17, 8.5)
    ctx.fillStyle = '#EDE6D9'
    ctx.fill()
    ctx.fillStyle = color + '24'
    ctx.fill()
    ctx.fillStyle = color
    ctx.fillText(text, gutter + 7, y(v) + 0.5)
  }
}

/** Calendar boundaries between start and end: hours, days, Mondays or months depending on the span. */
function calendarTicks(start, end) {
  const a = new Date(start)
  const [year, month, day] = [a.getFullYear(), a.getMonth(), a.getDate()]
  const hours = Math.floor((end - start) / 3600000)
  const span = Math.floor(hours / 24)
  const hourStep = Math.max(1, Math.floor(hours / 4))
  const [at, format] =
    span < 1 ? [i => new Date(year, month, day, a.getHours() + i * hourStep), formats.hour]
    : span <= 10 ? [i => new Date(year, month, day + i), formats.weekday]
    : span <= 90 ? [i => new Date(year, month, day - ((a.getDay() + 6) % 7) + i * 7), formats.shortDay]
    : [i => new Date(year, month + i, 1), span > 365 ? formats.monthYear : formats.month]
  const ticks = []
  for (let i = 0; at(i) <= end; i++) if (at(i) >= start) ticks.push([at(i).getTime(), format.format(at(i))])
  return ticks
}

// --- Settings ---

const backTitle = (title, action) =>
  `<div class="backTitle"><button class="iconButton" data-do="${action}" aria-label="${S.back}">${icon(ICONS.back)}</button><h1>${title}</h1></div>`

function renderSettings() {
  overlay.innerHTML = `<div class="page">${backTitle(S.settings, 'closeSettings')}
    <div class="label">${S.name}</div>${nameField(settings.name)}
    <div class="label gap">${S.language}</div>${languageChips()}
    <div class="label gap">${S.data}</div><p>${S.dataHint}</p>
    <div class="pair"><button class="outline" data-do="export">${S.exportData}</button><button class="outline" data-do="import">${S.importData}</button></div>
    <button class="link gap" data-do="about">${S.about}${icon(ICONS.right)}</button>
    <button class="outline bad" data-do="deleteAll">${S.deleteAll}</button></div>`
}

function renderAbout() {
  overlay.innerHTML = `<div class="page about">${backTitle(S.about, 'settings')}
    <div class="grow"><h1>Numerone</h1><p>${S.version(VERSION)}</p>
    <div class="motto">“${S.motto}”</div>
    <p class="strong">${S.createdBy}</p><p>${S.builtWith}</p><small>${S.license}</small><hr><small>${S.disclaimer}</small></div>
    <small>${S.moreInfo}<a href="${SITE}" target="_blank" rel="noopener">${SITE.slice(8)}</a></small></div>`
}

/** Share sheet where it takes the file (home-screen apps on iPhone can't always download), else a normal download. */
async function exportFile() {
  const out = new File([exportData(runs, goals)], `numerone-${dayKey(Date.now())}.json`, { type: 'application/json' })
  if (isIos && navigator.canShare?.({ files: [out] })) {
    try {
      return await navigator.share({ files: [out] })
    } catch (e) {
      if (e.name === 'AbortError') return // closed by the user
    }
  }
  const url = URL.createObjectURL(out)
  Object.assign(document.createElement('a'), { href: url, download: out.name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}

file.addEventListener('change', async () => {
  const [picked] = file.files
  if (!picked) return
  try {
    const merged = mergeData({ runs, goals }, parseExport(await picked.text()))
    const added = merged.runs.length - runs.length
    message(S.imported(added))
    saveRuns(merged.runs) // after the message, so a failed save replaces it
    saveGoals(merged.goals)
    render()
  } catch {
    message(S.importFailed)
  }
  file.value = '' // so the same file can be picked again
})

// --- Events ---

const actions = {
  tab(i) { tab = +i; render(); screen.firstElementChild.classList.add('fade') },
  settings() { overlay.hidden = false; renderSettings() },
  closeSettings() { overlay.hidden = true; if (tab === 1 && practice.phase === 'recall') focusAnswer() },
  about: renderAbout,
  closeTip() { save('tipClosed', true); renderTip() },
  closeDialog() { dialog.close() },
  language(lang) { saveSettings({ lang }); render(); if (!overlay.hidden) renderSettings() },
  welcome() {
    saveSettings({ name: validName(typedName) })
    navigator.storage?.persist?.()
    render()
  },

  next,
  undo() { setPhase('idle') },
  toggleTimer() { practice.showTimer = !practice.showTimer; updateEye() },
  memorize() {
    practice.start = Date.now()
    setPhase('memorizing')
    // Start blurred and sharpen into view.
    const el = $('#memorize')
    el.classList.add('blurred')
    el.offsetWidth
    el.classList.remove('blurred')
  },
  stop() { practice.millis = elapsed(); setPhase('recall') },
  send() {
    popup(`<h2>${S.sure}</h2><div class="actions"><button type="button" data-do="notSure">${S.no}</button><button data-do="sure">${S.yes}</button></div>`)
  },
  notSure() { dialog.close(); focusAnswer() },
  sure() {
    dialog.close()
    practice.time = Date.now()
    const { time, millis, number, input } = practice
    const run = { time, millis, number, input }
    saveRuns([...runs, run])
    const after = goalsAfter(goals, run)
    if (after !== goals) saveGoals(after)
    setPhase('done')
  },
  celebrated() { tab = 0; setPhase('idle') },

  editGoal,
  saveGoal() { saveGoals({ ...goals, target: parseSeconds($('#goal').value) }); dialog.close(); render() },
  removeGoal() { saveGoals({ ...goals, target: null }); render() },

  period(i) { filters.period = +i; updateResults() },
  metric(i) { filters.metric = +i; updateResults() },
  dates: editDates,
  resetDates() { filters.from = filters.to = ''; dialog.close(); updateResults() },
  saveDates() {
    [filters.from, filters.to] = [$('#from').value, $('#to').value]
    if (filters.from && filters.to && filters.from > filters.to) [filters.from, filters.to] = [filters.to, filters.from]
    dialog.close()
    updateResults()
  },

  export: exportFile,
  import() { file.click() },
  deleteAll() {
    popup(`<h2>${S.deleteTitle}</h2><p>${S.deleteText}</p>
      <div class="actions"><button type="button" data-do="closeDialog">${S.cancel}</button><button class="bad" data-do="confirmDelete">${S.delete}</button></div>`)
  },
  confirmDelete() { dialog.close(); saveRuns([]); render() },
}

document.addEventListener('click', e => {
  if (e.target === dialog) return dialog.close() // backdrop
  if (e.target.id === 'answer') e.target.setSelectionRange(LENGTH, LENGTH) // always type at the end
  const el = e.target.closest('[data-do]')
  if (el) actions[el.dataset.do](el.dataset.arg)
})
document.addEventListener('submit', e => e.preventDefault()) // Enter already clicked the form's button

document.addEventListener('input', e => {
  const el = e.target
  const set = value => { if (el.value !== value) el.value = value }
  if (el.id === 'answer') {
    set(el.value.replace(/\D/g, '').slice(0, LENGTH))
    practice.input = el.value
    $('#typed').innerHTML = typedDigits()
    $('.bar button').disabled = practice.input.length < LENGTH
  } else if (el.id === 'name') {
    if (e.isComposing) return // an accent is still being typed
    set(cleanName(el.value))
    $('#nameLength').textContent = el.value.length
    const name = validName(el.value)
    if (!overlay.hidden) {
      // An emptied field keeps the stored name until something valid is typed.
      if (name) { saveSettings({ name }); render() }
    } else {
      typedName = el.value
      $('.welcome .pill').disabled = !name
    }
  } else if (el.id === 'goal') {
    set(el.value.replace(/[^\d.,]/g, ''))
    updateGoal()
  } else if (el.dataset.filter) {
    if (el.dataset.filter === 'seconds') set(el.value.replace(/[^\d.,]/g, ''))
    filters[el.dataset.filter] = el.dataset.filter === 'seconds' ? el.value : +el.value
    updateResults()
  }
})
document.addEventListener('compositionend', e => {
  if (e.target.id === 'name') e.target.dispatchEvent(new Event('input', { bubbles: true }))
})

document.addEventListener('visibilitychange', keepAwake) // the system drops the lock when the app is hidden
addEventListener('storage', () => { loadAll(); if (practice.phase === 'idle') render() }) // changed in another tab
addEventListener('resize', () => { if (tab === 2 && $('#chart')) updateResults() })

// The iPhone keyboard covers the page instead of resizing it: fit the app in what is left and hide the tabs, like on Android.
const view = window.visualViewport
function fitKeyboard() {
  const open = view.scale < 1.05 && document.documentElement.clientHeight - view.height > 120
  const app = $('#app')
  app.classList.toggle('typing', open)
  app.style.height = open ? `${view.height}px` : ''
  app.style.top = open ? `${view.offsetTop}px` : ''
}
view?.addEventListener('resize', fitKeyboard)
view?.addEventListener('scroll', fitKeyboard)

loadAll()
render()
document.fonts.ready.then(() => { if (tab === 2 && $('#chart')) updateResults() })
navigator.serviceWorker?.register('sw.js')
