# Release Wicked RP
1. Merge the stacked PRs in order.
2. Add `.github/workflows/build.yml` by copying `docs/github-workflow-build.yml` in GitHub's web editor (Muse's GitHub app cannot push workflow files).
3. Actions → Build Wicked RP → download `Wicked-RP-win-x64` artifact, or tag `v3.0.0` to publish a GitHub Release with the NSIS installer.
Local: `npm install`, `npm test`, `npm run dist` → `release/Wicked-RP-3.0.0-x64.exe`.
Icons decode from `assets-b64/*.b64` via `npm run assets:decode` automatically before start/pack/dist.
