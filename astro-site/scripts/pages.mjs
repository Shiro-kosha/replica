import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, readdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('../', import.meta.url));
const root = path.resolve(project, '..');
const dist = path.join(project, 'dist');
const manifest = path.join(project, 'pages-files.json');
execFileSync(process.execPath, [path.join(project, 'node_modules/astro/astro.js'), 'build'], {
  cwd: project, stdio: 'inherit', env: { ...process.env, SITE_BASE: '/' }
});

// Only remove previously published files. Sources and the local archive share this root.
function destination(name) {
  if (!/^(index\.html|(?:_astro|media|lore|characters|gallery|about)\/.+|replica\/(?:[\w-]+\/)*index\.html)$/.test(name) ||
      name.split('/').some(part => part === '..' || !part || part.includes('\\'))) {
    throw new Error('Unexpected Pages output: ' + name);
  }
  return path.join(root, name);
}
async function listFiles(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await listFiles(full));
    else if (entry.isFile()) files.push(path.relative(dist, full).split(path.sep).join('/'));
  }
  return files;
}
const builtFiles = await listFiles(dist);
// Keep bookmarks to pages published under the former project-site address.
for (const name of builtFiles.filter(name => name.endsWith('index.html'))) {
  const target = '/' + name.slice(0, -'index.html'.length);
  const alias = 'replica/' + name;
  destination(alias);
  const file = path.join(dist, alias);
  await mkdir(path.dirname(file), {recursive:true});
  await writeFile(file, `<!doctype html><html lang="en"><meta charset="utf-8"><title>Replica</title>
<script>location.replace(${JSON.stringify(target)} + location.search + location.hash)</script>
<meta http-equiv="refresh" content="0;url=${target}"><a href="${target}">Open Replica</a></html>\n`);
  builtFiles.push(alias);
}
const files = builtFiles.sort();
const previous = JSON.parse(await readFile(manifest, 'utf8').catch(error => {
  if (error.code !== 'ENOENT') throw error;
  return '[]';
}));
for (const name of [...files, ...previous]) destination(name);
for (const name of files) {
  const target = destination(name);
  await mkdir(path.dirname(target), { recursive: true });
  await copyFile(path.join(dist, name), target);
}
for (const name of previous.filter(name => !files.includes(name))) {
  await unlink(destination(name)).catch(error => { if (error.code !== 'ENOENT') throw error; });
}
await writeFile(manifest, JSON.stringify(files, null, 2) + '\n');
