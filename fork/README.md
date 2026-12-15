# YuriPerro desktop fork

[Actions](https://github.com/YuriPerro/orca/actions/workflows/desktop-sync.yml) · [Official desktop release](https://github.com/stablyai/orca/releases/tag/v1.4.310) · [Bootstrap run](https://github.com/YuriPerro/orca/actions/runs/49616939502)

Work on `feat/*` from `custom-stable`. The inherited `main` stays untouched. At setup it had 537 commits outside the release and the release had 15 outside main. Do not push to main. Its historical workflows include signing, publishing and scheduled tasks.

`fork/base` pins the clean upstream tag and peeled commit. The first fork commits change the loaders and remove inherited workflows and Dependabot separately. The visible spinners complete one rotation per second with linear timing. A display may render more frames and draw more power. The reported 13 to 114 fps measurement came from the original experiment.

## Updates

Every day at 11:37 UTC, or via Run workflow on `custom-stable`, Actions checks the latest 100 official releases. It selects the highest stable numeric vX.Y.Z, skips mobile, drafts and previews and rejects downgrades. Scheduled runs skip builds when current. Manual runs rebuild even when current. To validate a feature branch select it in Run workflow. Only custom-stable can advance automatically.

The workflow applies the binary Git diff between official tags with a three-way merge, excluding upstream workflows and Dependabot. A changed base tag, overlap with fork tooling, merge conflict, test failure or failed build stops promotion. GitHub marks the run failed. Follow the Actions link and enable failed workflow notifications. For conflicts use a clean feature checkout, run `node fork/sync.mjs` with authenticated gh, resolve the files, record the reviewed tag and commit in fork/base, and validate again. Never force push.

The read-only macOS job builds Electron and the native helpers and checks the compiled CSS in headless Chromium. It checks test discovery and runs the cross-version wire suite against v1.4.199, v1.4.304 and the upstream release pinned in HEAD before the sync. The write job independently recreates the candidate on Linux and compares Git tree IDs before pushing a fast-forward. It does not install or execute candidate dependencies. No signing secrets are configured by this workflow. Keep the fork public and use standard GitHub-hosted runners only.

## Validation

Use Node 24 and the package manager pinned in package.json on Apple silicon with Xcode tools. Run in a clean checkout.

```sh
export ORCA_BACKGROUND_LAUNCH=1 CSC_IDENTITY_AUTO_DISCOVERY=false
pnpm install --frozen-lockfile
pnpm run build:electron-vite
pnpm run build:native
pnpm exec playwright install chromium --only-shell
node fork/check-loaders.mjs
```

Local checks on macOS arm64 passed for both builds and both selectors, including direct and ancestor offscreen states and reduced motion. Replaying the official 1.4.309 to 1.4.310 delta preserved linear rotation. A second pass returned the same tree. A conflicting package version left package.json unmerged and the base at 1.4.309.

The three-day validation archive contains main, preload, renderer, the base and the smoke script. It is for inspecting compiled output. No installer or update feed is published. The build does not test installation or launch an installed app. Before distributing, assign a separate product name, bundle ID, data directory, protocols and update endpoint, replace official branding and publishing settings, and sign with your own Developer ID Application certificate. Notarize, staple and verify a signed install and upgrade on an isolated Mac before enabling a feed. Never point the installed official app at this fork.
