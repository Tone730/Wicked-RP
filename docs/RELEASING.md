# Releasing Wicked RP (auto-update feed)

The in-app updater (Settings → Updates, banner) checks GitHub Releases for
`Tone730/Wicked-RP` via electron-updater. It needs each release to contain
the NSIS installer **plus `latest.yml` and the `.blockmap`** — electron-builder
generates those when publishing; a release with only the .exe will not update.

## One-time setup (John)
1. Copy `ci/release.yml` to `.github/workflows/release.yml` in GitHub's web
   editor (whole file, commit). Muse's GitHub app cannot push workflow files.
2. Tag a release matching `package.json` version, e.g. `v3.12.0`, and push the
   tag (or run the Release workflow manually after tagging). CI builds on
   Windows and publishes the release with installer + latest.yml + blockmap.
3. Install that release once by hand. From then on, new tagged releases show
   up in-app: banner → **Update now** (download) → **Restart & install**.
   Checking is on by default (Settings toggle); download/install are click-only.

## Honest limits
- The version that introduces the updater (v3.12.0) cannot arrive through it —
  that one install stays manual.
- Builds are unsigned: `win.verifyUpdateCodeSignature` is off so updates work.
  The sha512 in latest.yml over HTTPS proves the installer matches the
  release, not who published it; Windows may still warn on install.
- Until the first release exists, Check now honestly says
  "No update published yet".
- Always updates straight to the latest release in one jump (re-checks before
  download and before install). No prereleases, no downgrades.
