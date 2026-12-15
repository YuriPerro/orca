import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const git = (...args) =>
  execFileSync('git', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 }).trim()
const desktop = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/
const compare = (a, b) => a.localeCompare(b, 'en', { numeric: true })
export function newest(releases) {
  const tags = releases
    .filter((r) => !r.draft && !r.prerelease && desktop.test(r.tag_name))
    .map((r) => r.tag_name)
  assert(tags.length, 'No stable desktop release')
  return tags.sort(compare).at(-1)
}

export function applyRelease(previous, next, tag) {
  assert(desktop.test(tag))
  assert.equal(git('status', '--porcelain'), '', 'Expected clean checkout')
  const excluded = [':(exclude).github/workflows', ':(exclude).github/dependabot.yml']
  assert.equal(
    git('diff', '--name-only', previous, next, '--', 'fork'),
    '',
    'Upstream now touches fork tooling'
  )
  const patch = execFileSync(
    'git',
    ['diff', '--no-renames', '--binary', previous, next, '--', '.', ...excluded],
    { maxBuffer: 256 * 1024 * 1024 }
  )
  execFileSync('git', ['apply', '--3way', '--index', '--whitespace=nowarn'], {
    input: patch,
    stdio: ['pipe', 'ignore', 'inherit']
  })
  assert.equal(`v${JSON.parse(readFileSync('package.json')).version}`, tag)
  writeFileSync('fork/base', `${tag} ${next}\n`)
  git('add', 'fork/base')
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [current, base] = readFileSync('fork/base', 'utf8').trim().split(' ')
  assert(desktop.test(current) && /^[a-f0-9]{40}$/.test(base))
  const latest = newest(
    JSON.parse(
      execFileSync(
        'gh',
        [
          'api',
          'repos/stablyai/orca/releases?per_page=100',
          '--jq',
          'map({tag_name,draft,prerelease})'
        ],
        { encoding: 'utf8' }
      )
    )
  )
  assert(compare(latest, current) >= 0, 'Refusing downgrade')
  const changed = latest !== current
  if (changed) {
    git(
      'fetch',
      '--no-tags',
      '--depth=1',
      'https://github.com/stablyai/orca.git',
      `refs/tags/${current}:refs/fork/base`,
      `refs/tags/${latest}:refs/fork/next`
    )
    assert.equal(git('rev-parse', 'refs/fork/base^{commit}'), base, 'Base tag moved')
    applyRelease(base, git('rev-parse', 'refs/fork/next^{commit}'), latest)
  }
  assert.equal(git('ls-files', '.github/workflows'), '.github/workflows/desktop-sync.yml')
  const tree = git('write-tree')
  const output = `tag=${latest}\nchanged=${changed}\ntree=${tree}\n`
  console.log(output)
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, output)
  }
}
