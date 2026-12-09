import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type { H3Event } from 'h3'

const session = vi.hoisted(() => ({ role: null as string | null }))
vi.mock('../../server/utils/session', () => ({
  getSessionUserId: () => session.role ? 'test-user' : null
}))
vi.mock('../../server/services/auth.service', () => ({
  authService: { getUserById: async () => ({ id: 'test-user', role: session.role }) }
}))
vi.mock('../../server/db/client', () => ({ db: {} }))

const routes = import.meta.glob<{ default: (event: H3Event) => Promise<unknown> }>(
  ['../../server/api/**/*.{post,patch,put,delete}.ts', '!../../server/api/auth/**']
)
const reachedBody = new Error('Authorized request reached body parsing')
const readBody = vi.fn(() => { throw reachedBody })

beforeAll(() => {
  vi.stubGlobal('defineEventHandler', (handler: unknown) => handler)
  vi.stubGlobal('createError', (options: object) => Object.assign(new Error(), options))
  vi.stubGlobal('getRouterParam', () => 'test-id')
  vi.stubGlobal('readBody', readBody)
})
afterAll(() => vi.unstubAllGlobals())

for (const [path, load] of Object.entries(routes)) {
  const ownerOnly = path.includes('/admin/') || path.endsWith('/amendments.post.ts')
  describe(path, () => {
    for (const [role, status] of [[null, 401], ['accountant_readonly', 403], ['owner', 0], ['staff', ownerOnly ? 403 : 0]] as const) {
      it(`checks ${role ?? 'anonymous'} before reading input`, async () => {
        session.role = role
        readBody.mockClear()
        const handler = (await load()).default
        const request = handler({} as H3Event)
        if (status) {
          await expect(request).rejects.toMatchObject({ statusCode: status })
          expect(readBody).not.toHaveBeenCalled()
        } else {
          await expect(request).rejects.toBe(reachedBody)
        }
      })
    }
  })
}
