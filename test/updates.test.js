'use strict';
const test = require('node:test');
const assert = require('node:assert');
const u = require('../lib/updates');
const core = require('../lib/core');

test('version compare: newer, equal, downgrade, prerelease', () => {
  assert.ok(u.isNewer('3.12.0', '3.11.0'));
  assert.ok(!u.isNewer('3.11.0', '3.11.0'));
  assert.ok(!u.isNewer('3.10.9', '3.11.0'));
  assert.ok(u.isNewer('v3.12.0', '3.11.0'));
  assert.ok(u.isPrerelease('3.12.0-beta.1'));
  assert.ok(!u.isPrerelease('3.12.0'));
  assert.ok(u.compareVersions('3.12.0', '3.12.0-beta.1') > 0);
});
test('Later silences one version, newer notifies again', () => {
  assert.ok(u.shouldNotify('3.12.0', null));
  assert.ok(!u.shouldNotify('3.12.0', '3.12.0'));
  assert.ok(u.shouldNotify('3.13.0', '3.12.0'));
});
test('error classification + honest status text', () => {
  assert.equal(u.classifyUpdateError('404 latest.yml not found'), 'no-release');
  assert.equal(u.classifyUpdateError('getaddrinfo ENOTFOUND github.com'), 'offline');
  assert.equal(u.classifyUpdateError('sha512 checksum mismatch'), 'checksum');
  assert.match(u.statusText({ phase: 'no-release' }), /No update published yet/);
  assert.match(u.statusText({ phase: 'available', version: '3.12.0', currentVersion: '3.11.0' }), /Update now/);
  assert.match(u.statusText({ phase: 'dev' }), /installed app/);
});
test('status display type passes through sanitize + rpc payload', () => {
  const a = core.sanitizeActivity({ details: 'Gaming', state: 'Ranked', statusDisplayType: 1 });
  assert.equal(a.statusDisplayType, 1);
  assert.equal(core.rpcActivity(a).status_display_type, 1);
  assert.equal(core.sanitizeActivity({ details: 'Gaming', statusDisplayType: 9 }).statusDisplayType, null);
  assert.equal(core.rpcActivity({ details: 'Gaming' }).status_display_type, undefined);
});
