'use strict';
// Pure update-state logic (Klipz-style): check on by default, download and
// install are click-only. No electron imports so it is unit-testable.
function parseVersion(v) {
  const m = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(String(v || '').trim());
  if (!m) return null;
  return { parts: [+m[1], +m[2], +m[3]], pre: m[4] || null };
}
function compareVersions(a, b) {
  const pa = parseVersion(a), pb = parseVersion(b);
  if (!pa || !pb) return 0;
  for (let i = 0; i < 3; i++) if (pa.parts[i] !== pb.parts[i]) return pa.parts[i] < pb.parts[i] ? -1 : 1;
  if (pa.pre === pb.pre) return 0;
  if (!pa.pre) return 1; // release > prerelease
  if (!pb.pre) return -1;
  return pa.pre < pb.pre ? -1 : 1;
}
const isNewer = (candidate, current) => compareVersions(candidate, current) > 0;
const isPrerelease = (v) => { const p = parseVersion(v); return !!(p && p.pre); };
// Later silences that one version's banner; a newer version notifies again.
const shouldNotify = (version, dismissedVersion) =>
  !!version && compareVersions(version, dismissedVersion || '0.0.0') > 0;
function classifyUpdateError(message) {
  const s = String(message || '').toLowerCase();
  if (/404|no published versions|no releases|latest\.yml|not found/.test(s)) return 'no-release';
  if (/enotfound|econnrefused|etimedout|network|offline|getaddrinfo|socket/.test(s)) return 'offline';
  if (/checksum|sha512|integrity/.test(s)) return 'checksum';
  if (/signature|code sign|publisher/.test(s)) return 'signature';
  return 'error';
}
function statusText(state = {}) {
  const cur = state.currentVersion || '';
  switch (state.phase) {
    case 'dev': return 'Updates work in the installed app (this is a development build).';
    case 'checking': return 'Checking for updates…';
    case 'up-to-date': return `You're on the latest version (v${cur}).`;
    case 'available': return `Update available: v${state.version} (you have v${cur}). Click Update now to download it.`;
    case 'downloading': return `Downloading v${state.version}… ${Math.round(state.percent || 0)}%`;
    case 'ready': return `v${state.version} downloaded. Click Restart & install when you're ready.`;
    case 'no-release': return 'No update published yet — checks will start working once the first release is out.';
    case 'offline': return "Couldn't reach the update feed (offline?). Try Check now again.";
    case 'checksum': return 'Downloaded update failed its checksum — it was discarded. Try again.';
    case 'signature': return 'Update signature check failed — it was discarded. Try again.';
    case 'error': return `Update check failed${state.error ? ': ' + state.error : ''}.`;
    default: return `Version v${cur}. Click Check now to look for updates.`;
  }
}
module.exports = { parseVersion, compareVersions, isNewer, isPrerelease, shouldNotify, classifyUpdateError, statusText };
