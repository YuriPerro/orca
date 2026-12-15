import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { findRunnerDrift, TEST_RUNNERS } from './check-test-file-runners.mjs'

test('the desktop validation job must actually run the excluded wire tests', () => {
  const workflow = '.github/workflows/desktop-sync.yml'
  const source = readFileSync(workflow, 'utf8')
  const check = (candidate) =>
    findRunnerDrift(TEST_RUNNERS, (file) =>
      file === workflow ? candidate : readFileSync(file, 'utf8')
    )

  expect(check(source)).toEqual([])
  const command =
    'pnpm exec vitest run --config config/vitest.config.ts tests/e2e/cross-version-wire/'
  expect(check(source.replace(command, `echo ${command}`))).not.toEqual([])
  expect(
    check(source.replace(`run: ${command}`, `continue-on-error: true\n        run: ${command}`))
  ).not.toEqual([])
  expect(check(source.replace(/if: github.repository.*/, 'if: false'))).not.toEqual([])
  expect(check(null)).not.toEqual([])
})
