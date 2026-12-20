import { describe, expect, it } from 'vitest'
import fonction, { config } from '../netlify/functions/generer.ts'

describe('fonction Netlify', () => {
  it('est servie à la même adresse que sur Vercel', () => {
    expect(config.path).toBe('/api/generer')
  })

  it('répond aux requêtes GET, POST et refuse les autres', async () => {
    const get = await fonction(new Request('http://x/api/generer'))
    expect(get.status).toBe(200)
    expect(await get.json()).toHaveProperty('fournisseurs')
    const post = await fonction(new Request('http://x/api/generer', { method: 'POST', body: '{}' }))
    expect([400, 503]).toContain(post.status)
    expect((await fonction(new Request('http://x/api/generer', { method: 'PUT' }))).status).toBe(405)
  })
})
