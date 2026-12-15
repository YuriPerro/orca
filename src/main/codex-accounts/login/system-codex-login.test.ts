import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { signInSystemCodex } from './system-codex-login'

let home: string
let auth: string
const login = JSON.stringify({
  auth_mode: 'chatgpt',
  tokens: { access_token: 'mock', id_token: 'mock', refresh_token: 'mock' }
})
beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), 'codex-system-'))
  auth = join(home, 'auth.json')
  writeFileSync(auth, 'previous')
})
afterEach(() => rmSync(home, { recursive: true, force: true }))

it('isolates login and replaces only the credentials after a complete sign-in', async () => {
  writeFileSync(join(home, 'config.toml'), 'forced_login_method = "chatgpt"')
  await signInSystemCodex(home, async (dir) => {
    expect(readdirSync(dir)).toEqual(['config.toml'])
    writeFileSync(join(dir, 'auth.json'), login)
    expect(readFileSync(auth, 'utf8')).toBe('previous')
  })
  expect(readFileSync(auth, 'utf8')).toBe(login)
  expect(readdirSync(home).sort()).toEqual(['auth.json', 'config.toml'])
})

it('preserves existing credentials after cancellation or incomplete login', async () => {
  await expect(
    signInSystemCodex(home, async (dir) => {
      writeFileSync(join(dir, 'auth.json'), login)
      throw new Error('cancelled')
    })
  ).rejects.toThrow('cancelled')
  await expect(
    signInSystemCodex(home, async (dir) => {
      writeFileSync(join(dir, 'auth.json'), '{}')
    })
  ).rejects.toThrow('did not save')
  expect(readFileSync(auth, 'utf8')).toBe('previous')
  expect(readdirSync(home)).toEqual(['auth.json'])
})

it('does not overwrite a login updated by another app while the browser was open', async () => {
  await expect(
    signInSystemCodex(home, async (dir) => {
      writeFileSync(join(dir, 'auth.json'), login)
      writeFileSync(auth, 'external')
    })
  ).rejects.toThrow('changed')
  expect(readFileSync(auth, 'utf8')).toBe('external')
})

it('signs in to a new system home without creating a managed account directory', async () => {
  const empty = join(home, 'fresh')
  await signInSystemCodex(empty, async (dir) => {
    writeFileSync(join(dir, 'auth.json'), login)
  })
  expect(readdirSync(empty)).toEqual(['auth.json'])
  expect(readFileSync(join(empty, 'auth.json'), 'utf8')).toBe(login)
})
