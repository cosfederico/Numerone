// Pure logic, a port of Numerone.kt. Data has the same shape as the Android app's JSON files.

export const LENGTH = 20
export const MAX_NAME = 20

export const ok = (run, i) => run.number[i] === run.input[i]
export const errors = run => [...run.number].filter((_, i) => !ok(run, i)).length
export const correct = run => errors(run) === 0

export const fastest = runs => runs.filter(correct).reduce((a, b) => (a && a.millis <= b.millis ? a : b), null)

/** Crowns the target when `run` is correct and strictly faster; the target is then cleared. */
export const goalsAfter = (goals, run) =>
  goals.target != null && correct(run) && run.millis < goals.target
    ? { target: null, reached: [...goals.reached, { target: goals.target, time: run.time, millis: run.millis }] }
    : goals

/** Only letters, spaces, apostrophes, hyphens and dots survive, so a name is safe to put in HTML. */
export const cleanName = raw => raw.replace(/[^\p{L} '’\-.]/gu, '').replace(/ {2,}/g, ' ').trimStart().slice(0, MAX_NAME)

/** The name to store, or null when nothing usable is left. */
export const validName = raw => {
  const name = cleanName(raw).trim()
  return /\p{L}/u.test(name) ? name : null
}

/** 20 random digits whose 10 pairs (positions 0-1, 2-3, ...) are all distinct. */
export function generateNumerone() {
  while (true) {
    const s = Array.from({ length: LENGTH }, () => Math.floor(Math.random() * 10)).join('')
    if (new Set(s.match(/../g)).size === LENGTH / 2) return s
  }
}

const two = n => String(Math.floor(n)).padStart(2, '0')
export const formatTime = ms => `${two(ms / 60000)}:${two((ms / 1000) % 60)}.${two((ms / 10) % 100)}`
export const formatDelta = ms => (ms < 0 ? '−' : '+') + (Math.abs(ms) / 1000).toFixed(1) + 's'

/** Typed seconds ("62.5" or "62,5") as milliseconds, or null. */
export const parseSeconds = text => {
  const ms = Math.round(Number(text.replace(',', '.')) * 1000)
  return ms > 0 ? ms : null
}

export const exportData = (runs, goals) => JSON.stringify({ app: 'numerone', runs, goals })

/** Parses an exported file; throws when anything in it is not what an export contains. */
export function parseExport(text) {
  const check = valid => { if (!valid) throw new Error('Not a Numerone export') }
  const int = n => { check(Number.isSafeInteger(n) && n >= 0 && n <= 8.64e15); return n }
  const digits = (s, pattern) => { check(typeof s === 'string' && pattern.test(s)); return s }
  const data = JSON.parse(text)
  check(data?.app === 'numerone' && Array.isArray(data.runs) && Array.isArray(data.goals?.reached))
  return {
    runs: data.runs.map(r => ({
      time: int(r?.time), millis: int(r?.millis), number: digits(r?.number, /^\d{20}$/), input: digits(r?.input, /^\d{0,20}$/),
    })),
    goals: {
      target: data.goals.target == null ? null : int(data.goals.target),
      reached: data.goals.reached.map(g => ({ target: int(g?.target), time: int(g?.time), millis: int(g?.millis) })),
    },
  }
}

/** Adds imported items to the current ones; on the same timestamp the current one wins, so nothing is lost. */
const merge = (current, imported) =>
  [...new Map([...imported, ...current].map(x => [x.time, x])).values()].sort((a, b) => a.time - b.time)

export const mergeData = (current, imported) => ({
  runs: merge(current.runs, imported.runs),
  goals: {
    target: current.goals.target ?? imported.goals.target,
    reached: merge(current.goals.reached, imported.goals.reached),
  },
})
