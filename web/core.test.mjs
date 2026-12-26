// Run with: node --test web/core.test.mjs
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  LENGTH, MAX_NAME, cleanName, correct, errors, exportData, fastest, formatDelta, formatTime, generateNumerone, goalsAfter,
  mergeData, ok, parseExport, parseSeconds, validName,
} from './core.js'

const n = '12345678901234567890'
const run = (time, millis, input = n) => ({ time, millis, number: n, input })

test('generated numbers have unique pairs', () => {
  for (let i = 0; i < 1000; i++) {
    const s = generateNumerone()
    assert.match(s, /^\d{20}$/)
    assert.equal(new Set(s.match(/../g)).size, LENGTH / 2)
  }
})

test('errors are counted per digit', () => {
  assert.ok(correct(run(0, 0)))
  const wrong = run(0, 0, '12345678901234567809')
  assert.equal(errors(wrong), 2)
  assert.ok(!ok(wrong, 18))
  assert.equal(errors(run(0, 0, '')), 20)
})

test('fastest ignores wrong runs', () => {
  assert.equal(fastest([run(1, 10, ''), run(2, 30), run(3, 20)]).time, 3)
  assert.equal(fastest([run(1, 10, '')]), null)
})

test('goal is reached only by a correct faster run', () => {
  const goals = { target: 20000, reached: [] }
  assert.equal(goalsAfter(goals, run(1, 19000, '')), goals)
  assert.equal(goalsAfter(goals, run(1, 20000)), goals)
  assert.deepEqual(goalsAfter(goals, run(1, 19000)), { target: null, reached: [{ target: 20000, time: 1, millis: 19000 }] })
})

test('names are sanitized', () => {
  assert.equal(validName('  Nicolò  '), 'Nicolò')
  assert.equal(validName("D'Angelo-Rossi"), "D'Angelo-Rossi")
  assert.equal(validName('<script>alert(1)</script>'), 'scriptalertscript')
  assert.equal(validName('123 !!'), null)
  assert.equal(validName('  -- '), null)
  assert.equal(cleanName('a'.repeat(100)).length, MAX_NAME)
  assert.equal(cleanName('Ann\u0000\u202E  '), 'Ann ')
})

test('formats and parses times', () => {
  assert.equal(formatTime(62345), '01:02.34')
  assert.equal(formatDelta(-1500), '−1.5s')
  assert.equal(parseSeconds('62,5'), 62500)
  for (const bad of ['', '0', '1.2.3', ',']) assert.equal(parseSeconds(bad), null)
})

test('an export round-trips and merges without losing anything', () => {
  const old = { runs: [run(1, 10), run(3, 30)], goals: { target: 5, reached: [{ target: 40, time: 3, millis: 30 }] } }
  const imported = parseExport(exportData(old.runs, old.goals))
  assert.deepEqual(imported, old)
  const now = { runs: [run(2, 20)], goals: { target: null, reached: [] } }
  const merged = mergeData(now, imported)
  assert.deepEqual(merged.runs.map(r => r.time), [1, 2, 3])
  assert.deepEqual(merged.goals, old.goals)
  assert.deepEqual(mergeData(merged, imported), merged) // importing twice adds nothing
  assert.equal(mergeData({ ...now, goals: { target: 9, reached: [] } }, imported).goals.target, 9)
})

test('bad imports are rejected', () => {
  const file = (runs, goals = { reached: [] }) => JSON.stringify({ app: 'numerone', runs, goals })
  for (const bad of [
    'x', 'null', '{}', '[]', file([null]), file([{ ...run(1, 1), number: '<b>' }]), file([{ ...run(1, 1), millis: '5' }]),
    file([run(-1, 1)]), file([], null), file([], { target: 'x', reached: [] }), file([], { reached: [{}] }),
  ]) assert.throws(() => parseExport(bad), undefined, bad)
})
