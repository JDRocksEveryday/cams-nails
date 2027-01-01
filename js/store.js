// Everything is saved on this phone, in the browser's own database (IndexedDB).
// Nothing in this file sends anything anywhere.
const STORES = ['clients', 'appts', 'looks', 'kv', 'photos', 'thumbs'];
let db;

const open = () => new Promise((ok, no) => {
  const r = indexedDB.open('cams-nails', 1);
  r.onupgradeneeded = () => STORES.forEach(s => r.result.createObjectStore(s, { keyPath: 'id' }));
  r.onsuccess = () => { db = r.result; db.onclose = () => { db = null }; db.onversionchange = () => { db?.close(); db = null }; ok(db) };
  r.onerror = () => no(r.error);
});

// Run one all-or-nothing transaction. iPhones sometimes drop the connection
// while the app is in the background, so reconnect and try once more.
async function tx(stores, mode, work, again = true) {
  if (!db) await open();
  let t;
  try { t = db.transaction(stores, mode) }
  catch (e) { db = null; if (again) return tx(stores, mode, work, false); throw e }
  return new Promise((ok, no) => {
    const out = work(t);
    t.oncomplete = () => ok(out && 'result' in out ? out.result : undefined);
    t.onabort = () => no(t.error || new Error('Not saved'));
  });
}

export const all = s => tx([s], 'readonly', t => t.objectStore(s).getAll());
const keys = s => tx([s], 'readonly', t => t.objectStore(s).getAllKeys());
const get = (s, id) => tx([s], 'readonly', t => t.objectStore(s).get(id));

// ops: [[store, record], ...] to save, [store, id, true] to remove. All or nothing.
export const commit = ops => tx([...new Set(ops.map(o => o[0]))], 'readwrite', t => {
  ops.forEach(([s, v, del]) => del ? t.objectStore(s).delete(v) : t.objectStore(s).put(v));
});

export const newId = () => [...crypto.getRandomValues(new Uint8Array(9))].map(n => n.toString(36).padStart(2, '0')).join('');

/* ---------- photos ---------- */
const shrink = (im, max, q) => new Promise((ok, no) => {
  const z = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(im.naturalWidth * z)); c.height = Math.max(1, Math.round(im.naturalHeight * z));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  x.drawImage(im, 0, 0, c.width, c.height);
  c.toBlob(b => b ? b.arrayBuffer().then(ok, no) : no(new Error('Photo could not be read')), 'image/jpeg', q);
});
// Redrawing the photo also strips hidden details such as where it was taken.
export async function addPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image(); im.src = url; await im.decode();
    const id = newId(), full = await shrink(im, 1800, .84), small = await shrink(im, 480, .78);
    await commit([['photos', { id, buf: full }], ['thumbs', { id, buf: small }]]);
    return id;
  } finally { URL.revokeObjectURL(url) }
}
export async function photo(id, small) {
  const r = await get(small ? 'thumbs' : 'photos', id);
  return r && new Blob([r.buf], { type: 'image/jpeg' });
}
export async function sweepPhotos(keep) {
  const gone = (await keys('photos')).filter(id => !keep.has(id));
  if (gone.length) await commit(gone.flatMap(id => [['photos', id, true], ['thumbs', id, true]]));
}

/* ---------- a small zip writer and reader (no compression: photos already are) ---------- */
const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0 });
const crc = u => { let c = ~0; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return ~c >>> 0 };
const bytes = f => { // [[size, value], ...] little-endian
  const v = new DataView(new ArrayBuffer(f.reduce((a, [n]) => a + n, 0))); let o = 0;
  for (const [n, x] of f) { n === 2 ? v.setUint16(o, x, true) : v.setUint32(o, x, true); o += n }
  return v.buffer;
};
function zipper() {
  const parts = [], dir = []; let at = 0, count = 0, dirSize = 0;
  const d = new Date(), time = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1,
    day = (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate();
  return {
    add(name, buf) {
      const n = new TextEncoder().encode(name), u = new Uint8Array(buf);
      const same = [[2, 20], [2, 0x800], [2, 0], [2, time], [2, day], [4, crc(u)], [4, u.length], [4, u.length], [2, n.length], [2, 0]];
      parts.push(bytes([[4, 0x04034b50], ...same]), n, new Blob([u]));
      dir.push(bytes([[4, 0x02014b50], [2, 20], ...same, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]]), n);
      at += 30 + n.length + u.length; dirSize += 46 + n.length; count++;
      if (at > 4e9 || count > 65000) throw new Error('Too big for one file');
    },
    done: () => new Blob([...parts, ...dir, bytes([[4, 0x06054b50], [2, 0], [2, 0], [2, count], [2, count], [4, dirSize], [4, at], [2, 0]])], { type: 'application/zip' })
  };
}
async function unzip(blob) {
  const view = async (a, b) => new DataView(await blob.slice(a, b).arrayBuffer());
  const from = Math.max(0, blob.size - 65557), tail = await view(from, blob.size);
  let e = tail.byteLength - 22; while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Not a zip');
  const n = tail.getUint16(e + 10, true), size = tail.getUint32(e + 12, true), start = tail.getUint32(e + 16, true);
  const dir = await view(start, start + size), map = new Map(); let p = 0;
  for (let i = 0; i < n; i++) {
    const nl = dir.getUint16(p + 28, true);
    map.set(new TextDecoder().decode(new Uint8Array(dir.buffer, p + 46, nl)),
      { zip: dir.getUint16(p + 10, true), sum: dir.getUint32(p + 16, true), len: dir.getUint32(p + 20, true), at: dir.getUint32(p + 42, true) });
    p += 46 + nl + dir.getUint16(p + 30, true) + dir.getUint16(p + 32, true);
  }
  return {
    async read(name) {
      const f = map.get(name); if (!f || f.zip) throw new Error('Missing ' + name);
      const h = await view(f.at, f.at + 30), a = f.at + 30 + h.getUint16(26, true) + h.getUint16(28, true);
      const buf = await blob.slice(a, a + f.len).arrayBuffer();
      if (buf.byteLength !== f.len || crc(new Uint8Array(buf)) !== f.sum) throw new Error('Damaged ' + name);
      return buf;
    }
  };
}

/* ---------- backup and restore ---------- */
const clean = s => [...String(s || '').replace(/[\/\\:*?"<>|\x00-\x1f]/g, '-').replace(/^\.+/, '').trim()].slice(0, 40).join('') || 'Nails';
const BOOK = 'client-book.json', LISTS = ['clients', 'appts', 'looks'];

export async function makeZip(D, { everything }) {
  const z = zipper(), files = [];
  for (const l of D.looks) for (const k of ['photo', 'inspo']) {
    if (!l[k]) continue;
    const r = await get('photos', l[k]); if (!r) continue;
    const who = D.clients.find(c => c.id === l.clientId)?.name;
    const file = `photos/${clean(who)}/${l.date} ${clean(l.design || l.color)}${k === 'inspo' ? ' (inspo)' : ''} ${l[k].slice(0, 5)}.jpg`;
    z.add(file, r.buf);
    if (everything) { const s = await get('thumbs', l[k]), small = `small-copies/${l[k]}.jpg`; z.add(small, s.buf); files.push({ id: l[k], file, small }) }
  }
  if (everything) z.add(BOOK, new TextEncoder().encode(JSON.stringify({ app: 'cams-nails', version: 1, made: new Date().toISOString(), clients: D.clients, appts: D.appts, looks: D.looks, settings: D.set, files }, null, 1)));
  return z.done();
}

// Look inside a backup without changing anything.
export async function openBackup(blob) {
  const z = await unzip(blob), b = JSON.parse(new TextDecoder().decode(await z.read(BOOK)));
  const okId = x => x && typeof x.id === 'string' && /^\w+$/.test(x.id);
  if (b.app !== 'cams-nails' || b.version !== 1 || !LISTS.every(k => Array.isArray(b[k]) && b[k].every(okId)) || !Array.isArray(b.files) || !b.files.every(okId)
    || !b.clients.every(c => typeof c.name === 'string') || ![...b.appts, ...b.looks].every(x => /^\d{4}-\d\d-\d\d$/.test(x.date) && Array.isArray(x.services)) || !b.settings) throw new Error('Not a Cam\'s Nails backup');
  return { b, z };
}
// Photos go in first. Only once they are all safe is the client book swapped, in one step.
export async function restore({ b, z }, step) {
  let n = 0;
  for (const f of b.files) {
    const buf = await z.read(f.file), small = await z.read(f.small);
    await commit([['photos', { id: f.id, buf }], ['thumbs', { id: f.id, buf: small }]]);
    step?.(++n, b.files.length);
  }
  await tx([...LISTS, 'kv'], 'readwrite', t => {
    for (const k of LISTS) { const s = t.objectStore(k); s.clear(); b[k].forEach(x => s.put(x)) }
    t.objectStore('kv').put({ ...b.settings, id: 'settings' });
  });
}
