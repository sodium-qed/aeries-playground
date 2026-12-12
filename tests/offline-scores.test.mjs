import assert from 'node:assert/strict';
import { createHash, webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import { buildViewer } from '../scripts/build-offline-viewer.mjs';

const exporter = readFileSync(new URL('../aeries-playground.user.js', import.meta.url), 'utf8');
const viewer = readFileSync(new URL('../aeries-offline-viewer.html', import.meta.url), 'utf8');
const inline = viewer.match(/<script id="opener">([\s\S]*?)<\/script>/)[1];
const context = {crypto: webcrypto, atob, TextEncoder, TextDecoder, Blob, Uint8Array, maxBytes: 24 * 1024 * 1024};
const encrypt = runInNewContext('(' + exporter.match(/    (async function encrypt\([\s\S]*?)\n    function close\(/)[1].trim() + ')', context);
const decrypt = runInNewContext(inline.slice(inline.indexOf('  const assignmentColumns'), inline.indexOf('  function lock(')) + '\ndecrypt', context);
const example = {version: 1, saved: '2026-01-10T12:00:00Z', courses: [
  {title:'Fictional course', term:'F', dashboardGrade:'', dashboardMark:'', assignments:[], totals:[]}
], unavailable:[]};

test('the installed exporter and standalone viewer round-trip the authenticated archive', async () => {
  const first = new Uint8Array(await (await encrypt(example, 'fictional passphrase')).arrayBuffer());
  const second = new Uint8Array(await (await encrypt(example, 'fictional passphrase')).arrayBuffer());
  assert.equal(new TextDecoder().decode(first.subarray(0, 8)), 'APGS0001');
  assert.notDeepEqual(first.subarray(8, 24), second.subarray(8, 24));
  assert.notDeepEqual(first.subarray(24, 36), second.subarray(24, 36));
  assert.equal(Buffer.from(first).includes(Buffer.from(example.courses[0].title)), false);
  assert.deepEqual(JSON.parse(JSON.stringify(await decrypt(first.buffer, 'fictional passphrase'))), example);
  await assert.rejects(decrypt(first.buffer, 'other password'));
  for (const offset of [0, 8, 24, 36, first.length - 1]) {
    const modified = first.slice();
    modified[offset] ^= 1;
    await assert.rejects(decrypt(modified.buffer, 'fictional passphrase'));
  }
  await assert.rejects(decrypt(first.slice(0, 40).buffer, 'fictional passphrase'));
});

test('viewer rejects unsupported or malformed authenticated snapshots before display', async () => {
  for (const invalid of [{...example, version: 2}, {...example, courses: []},
    {...example, courses: [{...example.courses[0], assignments: [{name:'Incomplete row'}]}]}]) {
    const archive = await encrypt(invalid, 'fixture only');
    await assert.rejects(decrypt(await archive.arrayBuffer(), 'fixture only'), /Invalid backup/);
  }
});

test('viewer accepts legacy archives but rejects external artwork, inconsistent dimensions and invalid dashboard widgets', async () => {
  const open = async data => decrypt(await (await encrypt(data, 'local')).arrayBuffer(), 'local');
  const classes = {id:'iClasses',collapsed:false};
  const legacy = await open(example);
  assert.equal(legacy.courses[0].title,example.courses[0].title);
  for (const extra of [
    {images:{bell:{width:20,height:20,png:'https://example.invalid/logo.png'}}},
    {profile:{photo:{width:22,height:20,png:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB'}}},
    {palette:{widgets:[classes,{id:'lock',collapsed:false}]}},
    {palette:{widgets:[classes,classes]}},
    {unlinked:[{...example.courses[0],card:{order:0}}]}
  ]) await assert.rejects(open({...example,...extra}), /Invalid backup/);
});

test('the viewer contains the current Playground runtime and restricts execution to its two packaged scripts', async () => {
  assert.equal(viewer, await buildViewer());
  const blocks = [...viewer.matchAll(/<script id="(?:opener|portal-script)">([\s\S]*?)<\/script>/g)];
  assert.equal(blocks.length, 2);
  const policy = viewer.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  const hashes = blocks.map(([,code]) => "'sha256-" + createHash('sha256').update(code).digest('base64') + "'").sort();
  assert.deepEqual(policy.match(/script-src ([^;]+)/)[1].split(' ').sort(), hashes);
  for (const rule of ["default-src 'none'", "connect-src 'none'", "frame-src about:", "form-action 'none'", "img-src data:", "font-src data:"]) assert.ok(policy.includes(rule));
  assert.ok(inline.includes("setAttribute('sandbox', 'allow-scripts')"));
  assert.doesNotMatch(viewer, /function createOfflineScores\(|template\.innerHTML = await response\.text/);
  assert.doesNotMatch(viewer, /<script[^>]+src=|<link\b/i);
});
