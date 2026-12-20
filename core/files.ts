export async function asset(name: string) {
  const file = document.getElementById('packed-' + name)
  if (file) {
    const chunk = atob(file.textContent || '')
    const a = new Uint8Array(chunk.length)
    for (let i = 0; i < a.length; i++) a[i] = chunk.charCodeAt(i)
    return a.buffer
  }
  const staticBuild = document.querySelector('meta[name="sapienatlas-static"]')
  if (staticBuild && /^(male|female)\.glb$/.test(name)) {
    const sections = await Promise.all([0,1,2].map(async i=>{
      const r = await fetch('/assets/' + name + '.' + i)
      if (!r.ok) throw Error('Model segment unavailable')
      return r.arrayBuffer()
    }))
    return new Blob(sections).arrayBuffer()
  }
  const r = await fetch('/assets/' + name)
  if (!r.ok) throw Error('Asset unavailable')
  return r.arrayBuffer()
}
