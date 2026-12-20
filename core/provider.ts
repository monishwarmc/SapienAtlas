// Server module. Only the route and the mock suite import this file.
export type Connection = { key: string }
type Provider = 'groq' | 'gemini'
type Config = { groq: Connection[]; gemini: Connection[]; limit?: number }
type Result = { text: string; status: string }
type Health = { next: number; errors: number; off: boolean }
const roots = {
  groq: 'https://api.groq.com/openai/v1/',
  gemini: 'https://generativelanguage.googleapis.com/v1beta/',
}
const preferred = {
  groq: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'openai/gpt-oss-20b'],
  gemini: [
    'gemini-2.5-flash-lite',
    'gemini-2.5-flash',
    'gemini-3.1-flash-lite',
    'gemini-3-flash-preview',
  ],
}
const failure = { text: '', status: 'Offline atlas' }
export function connections(raw?: string): Connection[] {
  try {
    const a = JSON.parse(raw || '[]')
    if (!Array.isArray(a)) return []
    return [
      ...new Set<string>(
        a
          .filter((v) => typeof v === 'string')
          .map((v) => v.trim())
          .filter((v) => v && !/\s/.test(v)),
      ),
    ].map((key) => ({ key }))
  } catch {
    return []
  }
}
function select(p: Provider, data: any) {
  const ids: string[] =
    p === 'groq'
      ? (data.data || []).filter((x: any) => x.active !== false).map((x: any) => x.id)
      : (data.models || [])
          .filter((x: any) => x.supportedGenerationMethods?.includes('generateContent'))
          .map((x: any) => x.name?.replace(/^models\//, ''))
  return (
    preferred[p].find((id) => ids.includes(id)) ||
    ids.find((id) =>
      p === 'gemini'
        ? /^gemini-\d+(\.\d+)?-flash(-lite)?(-\d+)?$/.test(id)
        : /^llama-\d+(\.\d+)?-\d+b-(instant|versatile)$/.test(id),
    )
  )
}
export function router(config: Config, send: typeof fetch = fetch, now: () => number = Date.now) {
  const health = new Map<string, Health>(),
    quotas = new Map<Provider, number>(),
    models = new Map<string, { model: string; until: number }>()
  let start = now(),
    requests = 0
  return async (prompt: string, priority?: string): Promise<Result> => {
    const providers: Provider[] = priority === 'gemini' ? ['gemini', 'groq'] : ['groq', 'gemini']
    if (now() - start >= 3600000) {
      start = now()
      requests = 0
    }
    for (const p of providers) {
      if ((quotas.get(p) || 0) > now()) continue
      let attempts = 0
      for (const [idx, c] of config[p].entries()) {
        const id = p + idx,
          h = health.get(id) || { errors: 0, next: 0, off: false }
        if (h.off || h.next > now()) continue
        if (++attempts > 2) break
        if (requests >= (config.limit ?? 30)) return failure
        requests++
        const groq = p === 'groq',
          headers: Record<string, string> = { 'Content-Type': 'application/json' }
        if (groq) headers.Authorization = 'Bearer ' + c.key
        else headers['x-goog-api-key'] = c.key
        const opts: RequestInit = {
          headers,
          redirect: 'error',
          cache: 'no-store',
          signal: AbortSignal.timeout(4500),
        }
        try {
          let model = models.get(id)?.model
          let r: Response | undefined
          if (!model || models.get(id)!.until <= now()) {
            r = await send(roots[p] + 'models', { ...opts, method: 'GET' })
            if (r.ok) {
              model = select(p, await r.json())
              if (!model) throw Error('No text model')
              models.set(id, { model, until: now() + 600000 })
              r = undefined
            } else if (r.status === 404 || r.status === 405) {
              model = preferred[p][0]
              r = undefined
            }
          }
          if (!r && model) {
            const path = groq
              ? 'chat/completions'
              : 'models/' + encodeURIComponent(model) + ':generateContent'
            const body = groq
              ? { model, messages: [{ role: 'user', content: prompt }], max_completion_tokens: 420 }
              : { contents: [{ parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: 500 } }
            r = await send(roots[p] + path, { ...opts, method: 'POST', body: JSON.stringify(body) })
          }
          if (!r) throw Error()
          const wait = r.headers.get('Retry-After')
          const retry = wait
            ? Number.isFinite(+wait)
              ? +wait * 1000
              : Math.max(0, Date.parse(wait) - now())
            : 0
          if (r.status === 429 || r.status === 402) {
            quotas.set(p, now() + Math.max(retry || 0, 60000))
            break
          }
          if (r.status === 401 || r.status === 403) {
            health.set(id, { ...h, off: true })
            continue
          }
          if (r.status === 404) {
            models.delete(id)
            throw Error()
          }
          if (!r.ok && r.status < 500 && r.status !== 408) return failure
          if (!r.ok) {
            if (wait) {
              quotas.set(p, now() + Math.max(1000, retry || 0))
              break
            }
            throw Error()
          }
          const result = await r.json(),
            choice = result.choices?.[0],
            candidate = result.candidates?.[0]
          if (
            result.promptFeedback?.blockReason ||
            candidate?.finishReason === 'SAFETY' ||
            choice?.message?.refusal ||
            choice?.finish_reason === 'content_filter'
          )
            return failure
          const text = groq
            ? choice?.message?.content
            : candidate?.content?.parts?.find((i: any) => !i.thought && i.text)?.text
          if (
            typeof text !== 'string' ||
            !text.trim() ||
            [...config.groq, ...config.gemini].some((k) => text.includes(k.key))
          )
            return failure
          health.delete(id)
          return {
            text: text.replace(/https?:\/\/\S+/gi, '').slice(0, 1800),
            status: (groq ? 'Groq' : 'Gemini') + ' · generated explanation',
          }
        } catch {
          h.errors++
          h.next = now() + Math.min(60000, 1500 * 2 ** h.errors)
          health.set(id, h)
        }
      }
    }
    return failure
  }
}
