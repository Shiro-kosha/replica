import {readFileSync} from 'node:fs';
const read = url => JSON.parse(readFileSync(url,'utf8'));
import database from '../../data/Replica.json';
import settings from '../../data/Site.json';
export const db = database;
export const site = settings;
const sizes = read('public/media/sizes.json');
export const route = path => import.meta.env.BASE_URL.replace(/\/$/,'') + '/' + path;
export const media = path => route('media/' + path.split('/').map(part => encodeURIComponent(part).replaceAll('%26','&')).join('/'));
export function readIds(value, field) {
  if (value == null || (typeof value === 'string' && !value.trim())) return [];
  let ids = value;
  if (typeof value === 'string') {
    try {
      ids = JSON.parse(value);
    } catch (cause) {
      throw new Error(`Invalid JSON list in ${field}`, {cause});
    }
  }
  if (!Array.isArray(ids) || !ids.every(id => typeof id === 'string')) {
    throw new Error(`Expected a list of IDs in ${field}`);
  }
  return ids;
}
export const art = Object.entries(db.gallery).map(([name, item]) => ({
  name, ...sizes[name], column:item.column, tags:readIds(item.tags, `gallery.${name}.tags`),
  preview:media('gallery/arts/'+name+'.webp'), full:media('gallery/arts/'+name+'.jpg')
}));
export const imageUrl = source => source ? media(source.replace(/\.(png|jpg)$/i,'.webp')) : undefined;
export const characterIds = Object.keys(db.char).filter(id => !Object.hasOwn(db.clans,id) && !db.char[id].Emblem);
export const members = clan => Object.entries(db.lore_graph).filter(([id,node])=>node.clan===clan && characterIds.includes(id));
const portraitFiles = Object.keys(import.meta.glob('../assets/lore_page/*/{clan_tree,inf_page}/*.{png,jpg,PNG,JPG}'))
  .map(file => file.slice('../assets/'.length));
export function portrait(id, small=false) {
  const folder = small ? 'clan_tree' : 'inf_page';
  const suffix = '/' + folder + '/' + id + '.webp';
  const matches = portraitFiles.filter(file => file.replace(/\.(png|jpg)$/i,'.webp').endsWith(suffix));
  const clan = db.lore_graph[id]?.clan;
  const local = matches.find(file => file.startsWith('lore_page/' + clan + '/'));
  if (local) return imageUrl(local);
  if (matches.length === 1) return imageUrl(matches[0]);
  return imageUrl(db.char[id]?.[small ? 'thumbnail' : 'portrait']);
}
export function rich(value='') {
  const escaped = String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const open = [];
  const close = () => open.pop() === 'b' ? '</strong>' : '</span>';
  const html = escaped.replace(/\[(b|\/b|color=#685239|\/color)\]/g, (_, token) => {
    if (!token.startsWith('/')) {
      open.push(token.split('=')[0]);
      return token === 'b' ? '<strong>' : '<span class="accent">';
    }
    const index = open.lastIndexOf(token.slice(1));
    let tags = '';
    if (index >= 0) while (open.length > index) tags += close();
    return tags;
  });
  let tail = '';
  while (open.length) tail += close();
  return html + tail;
}
