import { chmod, lstat, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parse } from 'smol-toml'
import { hasStoredCodexSubscription } from '../credentials/managed-codex-auth-readiness'
import { isDefinitiveAbsence } from '../../../shared/errors/definitive-filesystem-absence'

async function readLoginFile(path: string): Promise<string | null> {
  try {
    if (!(await lstat(path)).isFile()) {
      throw new Error('Cannot safely replace the system Codex login.')
    }
    return await readFile(path, 'utf8')
  } catch (error) {
    if (isDefinitiveAbsence(error)) {
      return null
    }
    throw error
  }
}

// Codex clears the current login before OAuth. Give it an empty private home until it succeeds.
export async function signInSystemCodex(
  home: string,
  login: (dir: string) => Promise<void>
): Promise<void> {
  await mkdir(home, { recursive: true, mode: 0o700 })
  const auth = join(home, 'auth.json')
  const configPath = join(home, 'config.toml')
  const [previous, config] = await Promise.all([readLoginFile(auth), readLoginFile(configPath)])
  if (config) {
    let settings
    try {
      settings = parse(config)
    } catch {
      throw new Error('Check the system Codex configuration before signing in.')
    }
    if (
      (settings.cli_auth_credentials_store ?? 'file') !== 'file' ||
      (settings.model_provider ?? 'openai') !== 'openai'
    ) {
      throw new Error('System sign-in requires the OpenAI provider and file credential storage.')
    }
  }
  const stage = await mkdtemp(join(home, '.orca-login-'))
  try {
    if (config) {
      await writeFile(join(stage, 'config.toml'), config, { mode: 0o600 })
    }
    await login(stage)
    const next = join(stage, 'auth.json')
    const contents = await readLoginFile(next)
    if (!contents || !hasStoredCodexSubscription(contents)) {
      throw new Error('Codex did not save a ChatGPT login.')
    }
    await chmod(next, 0o600)
    const [current, currentConfig] = await Promise.all([
      readLoginFile(auth),
      readLoginFile(configPath)
    ])
    if (current !== previous || currentConfig !== config) {
      throw new Error('The system Codex login or configuration changed. Try again.')
    }
    await rename(next, auth)
  } finally {
    await rm(stage, { recursive: true, force: true })
  }
}
