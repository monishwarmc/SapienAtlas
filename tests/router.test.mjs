import { test } from 'node:test'
import assert from 'node:assert/strict'
import { router, connections } from '../core/provider.ts'
const c = { key: 'MOCK_ONLY' }
const connection = { groq: [c, c], gemini: [c] }
async function check(sequence, expected, calls, config = connection) {
  const history = []
  const call = router(config, async (url, opts) => {
    if (opts.method === 'GET')
      return Response.json(
        url.includes('google')
          ? {
              models: [
                { name: 'models/gemini-2.5-flash', supportedGenerationMethods: ['generateContent'] },
              ],
            }
          : { data: [{ id: 'llama-3.3-70b-versatile' }] },
      )
    history.push(url)
    const s = sequence.shift()
    if (!s) throw Error('Offline')
    return Response.json(
      s === 250
        ? { promptFeedback: { blockReason: 'SAFETY' } }
        : url.includes('google')
          ? { candidates: [{ content: { parts: [{ text: 'gemini' }] } }] }
          : { choices: [{ message: { content: 'groq' } }] },
      { status: s === 250 ? 200 : s },
    )
  })
  const r = await call('Study')
  assert.equal(r.text, expected)
  assert.equal(history.length, calls)
  assert.ok(!JSON.stringify(r).includes(c.key))
}
test('secondary Groq recovers', () => check([502, 200], 'groq', 2))
test('switch provider', () => check([503, 503, 200], 'gemini', 3))
test('do not rotate keys on quotas', () => check([429, 429], '', 2))
test('invalid credential', () => check([401, 200], 'groq', 2))
test('no credentials', () => check([], '', 0, { gemini: [], groq: [] }))
test('all connections down', () => check([0, 0, 0], '', 3))
test('invalid input', () => check([400], '', 1))
test('safety block', () => check([250], '', 1))
test('cost ceiling', () => check([502], '', 1, { ...connection, limit: 1 }))
test('cooldown recovery', async () => {
  let t = 0,
    n = 0
  const call = router(
    { groq: [c], gemini: [] },
    async () => {
      n++
      return new Response('', { status: 503, headers: { 'Retry-After': '10' } })
    },
    () => t,
  )
  await call('x')
  t = 9999
  await call('x')
  assert.equal(n, 1)
  t = 10001
  await call('x')
  assert.equal(n, 2)
})
test('parse string arrays only', () => {
  assert.deepEqual(connections('[" MOCK_ONLY ",1,null, "", "MOCK_ONLY",{}]'), [c])
  assert.deepEqual(connections('bad'), [])
  assert.deepEqual(connections('{"key":"x"}'), [])
})
test('discover and cache text models without putting keys in a URL', async () => {
  let count = 0
  const call = router(connection, async (url, opts) => {
    count++
    assert.ok(!url.includes(c.key))
    assert.ok(opts.signal)
    assert.equal(opts.headers.Authorization, 'Bearer MOCK_ONLY')
    if (opts.method === 'GET')
      return Response.json({ data: [{ id: 'whisper' }, { id: 'llama-3.1-8b-instant' }] })
    assert.equal(JSON.parse(opts.body).model, 'llama-3.1-8b-instant')
    assert.ok(url.endsWith('chat/completions'))
    return Response.json({ choices: [{ message: { content: 'hello' } }] })
  })
  assert.equal((await call('x')).text, 'hello')
  assert.equal((await call('x')).text, 'hello')
  assert.equal(count, 3)
})
test('do not retry a provider during quota cooldown', async () => {
  let count = 0
  const call = router(connection, async () => {
    count++
    return new Response('', { status: 429 })
  })
  await call('x')
  await call('x')
  assert.equal(count, 2)
})
test('credentials disabled on authorization failure', async () => {
  let count = 0
  const call = router(connection, async () => {
    count++
    return new Response('', { status: 401 })
  })
  await call('x')
  await call('x')
  assert.equal(count, 3)
})
