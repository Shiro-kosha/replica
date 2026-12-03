import { copyFile, mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const project = fileURLToPath(new URL('../assets/', import.meta.url));
const output = fileURLToPath(new URL('../public/media/', import.meta.url));

async function* images(folder) {
  for (const entry of await readdir(path.join(project, folder), {withFileTypes:true})) {
    const name = path.posix.join(folder, entry.name);
    if (entry.isDirectory()) yield* images(name);
    else if (/\.(png|jpg)$/i.test(name)) yield name;
  }
}

async function changed(source, target) {
  const existing = await stat(target).catch(() => null);
  return !existing || existing.mtimeMs < (await stat(source)).mtimeMs;
}

export async function prepareMedia({ command }) {
  // Rebuild derived assets from scratch for publication, including removed or renamed art.
  if (command === 'build') await rm(output, { recursive: true, force: true });
  const sizes = {};
  for (const folder of ['main_page','about','gallery/arts','lore_page']) {
    for await (const name of images(folder)) {
      if (['about/about.jpg','main_page/tool_bar/site.jpg'].includes(name)) continue;
      const source = path.join(project, name);
      const target = path.join(output, name.replace(/\.(png|jpg)$/i,'.webp'));
      await mkdir(path.dirname(target), {recursive:true});
      const gallery = name.startsWith('gallery/');
      if (await changed(source,target)) {
        await sharp(source).resize({width:gallery ? 720 : 1920,withoutEnlargement:true})
          .webp({quality:86}).toFile(target);
      }
      if (gallery) {
        const full = path.join(output,name);
        if (await changed(source,full)) await copyFile(source,full);
        const {width,height} = await sharp(source).metadata();
        sizes[path.basename(name,'.jpg')] = {width,height};
      }
    }
  }
  await copyFile(path.join(project,'data/Inter-Light.otf'),path.join(output,'Inter-Light.otf'));
  await copyFile(path.join(project,'icon.png'),path.join(output,'icon.png'));
  await writeFile(path.join(output,'sizes.json'),JSON.stringify(sizes));
}
