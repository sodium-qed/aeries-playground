import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

// Both release assets work on their own. Rebuild the HTML after changing the shared runtime or an offline source.
const file = name => new URL('../' + name, import.meta.url);
const read = name => readFile(file(name), 'utf8');
const hash = text => createHash('sha256').update(text).digest('base64');

function between(text, from, to) {
  const start = text.indexOf(from), end = text.indexOf(to, start + from.length);
  if (start < 0 || end < 0 || text.indexOf(from, start + from.length) !== -1) throw new Error('Unrecognized viewer build boundary: ' + from);
  return text.slice(start + from.length, end);
}

export async function buildViewer() {
  const [script, gate, shell, adapter] = await Promise.all([
    read('aeries-playground.user.js'), read('offline/viewer.html'), read('offline/portal.html'), read('offline/portal.js')
  ]);
  const [fontLicense, regular, semibold, bold] = await Promise.all([
    read('offline/fonts/OFL.txt'), ...['Regular','SemiBold','Bold'].map(style => readFile(file('offline/fonts/NunitoSans-' + style + '.woff'), 'base64'))
  ]);
  const fonts = [regular, semibold, bold].map((data,i) =>
    '@font-face{font-family:"Nunito Sans";font-weight:' + ['100 500','600','700 900'][i] +
    ';font-style:normal;font-display:swap;src:url(data:font/woff;base64,' + data + ') format("woff")}').join('\n');
  const license = script.slice(script.indexOf('/*\n * BEGIN LICENSE READING EDITION'), script.indexOf('\n(() => {'));
  const runtime = between(script, '  // BEGIN shared gradebook runtime\n', '  // END shared gradebook runtime');
  const frame = '\n' + license + '\n(() => {\n"use strict";\n' + runtime + '\n' + adapter + '\n})();\n';
  if (/<\/script\b/i.test(frame)) throw new Error('A closing script tag cannot be embedded in the viewer.');
  const opener = between(gate, '<script id="opener">', '</script>');
  const template = '<template id="portal-template">\n' + shell.replace('/* PORTAL_FONTS */', () => '/*\n' + fontLicense + '\n*/\n' + fonts) + '<script id="portal-script">' + frame + '</script>\n</template>';
  return gate.replace('%%OPEN_HASH%%', hash(opener)).replace('%%PORTAL_HASH%%', hash(frame))
    .replace('<!-- OFFLINE_PORTAL -->', () => template);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const html = await buildViewer();
  if (process.argv.includes('--check')) {
    if (await read('aeries-offline-viewer.html') !== html) throw new Error('Rebuild the standalone viewer with node scripts/build-offline-viewer.mjs');
  } else await writeFile(file('aeries-offline-viewer.html'), html);
}
