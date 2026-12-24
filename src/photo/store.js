/* Almaty Lines - the album: the last 30 photos, kept in the browser of this device (IndexedDB) and nowhere else.
   Two tables, so that showing the album does not load the pictures: `cards` { id, at, place, year, w, h, small } and
   `photos` { id, data }. Pictures are kept as plain bytes: some browsers refuse files. Every function returns a
   promise that rejects with an Error whose `why` is 'refused' (the browser keeps nothing) or 'full'. */
export const MOST = 30;
const NAME = 'almaty-lines-photos';

let db = null;
const wrong = (e) =>
  Object.assign(new Error(e?.message || 'album'), { why: e?.name === 'QuotaExceededError' ? 'full' : 'refused' });
function opened() {
  db ||= new Promise((yes, no) => {
    const r = indexedDB.open(NAME, 1); // throws in some private windows: the promise then rejects
    r.onupgradeneeded = () => {
      r.result.createObjectStore('cards', { keyPath: 'id', autoIncrement: true });
      r.result.createObjectStore('photos', { keyPath: 'id' });
    };
    r.onsuccess = () => {
      r.result.onclose = r.result.onversionchange = () => {
        r.result.close();
        db = null;
      };
      yes(r.result);
    };
    r.onerror = () => no(r.error);
    r.onblocked = () => no(new Error('blocked'));
  });
  return db.catch((e) => {
    db = null; // another try may work
    throw wrong(e);
  });
}
/* runs `work(cards, photos)` in one go: all of it is kept or nothing. Resolves to the result of the request it returns. */
async function go(mode, work) {
  const d = await opened();
  return new Promise((yes, no) => {
    let q;
    try {
      const t = d.transaction(['cards', 'photos'], mode);
      t.oncomplete = () => yes(q?.result);
      t.onabort = t.onerror = () => no(wrong(t.error || q?.error));
      q = work(t.objectStore('cards'), t.objectStore('photos'));
    } catch (e) {
      no(wrong(e));
    }
  });
}
/* keeps a photo and lets go of the oldest beyond 30; resolves to its id. o: { at, place, year, w, h }, two Blobs */
export async function add(o, file, small) {
  const data = await file.arrayBuffer(),
    tiny = await small.arrayBuffer();
  return go('readwrite', (cards, photos) => {
    const r = cards.add({ ...o, small: tiny });
    r.onsuccess = () => {
      photos.add({ id: r.result, data });
      const k = cards.getAllKeys(); // in the order in which they were taken
      k.onsuccess = () => {
        for (const id of k.result.slice(0, -MOST)) {
          cards.delete(id);
          photos.delete(id);
        }
      };
    };
    return r;
  });
}
/* the same photo with another strip */
export async function change(id, file, small) {
  const data = await file.arrayBuffer(),
    tiny = await small.arrayBuffer();
  await go('readwrite', (cards, photos) => {
    const r = cards.get(id);
    r.onsuccess = () => {
      if (!r.result) return; // deleted or pushed out meanwhile
      cards.put({ ...r.result, small: tiny });
      photos.put({ id, data });
    };
    return r;
  });
}
/* the cards, newest first; `small` is a Blob to show */
export async function list() {
  const l = await go('readonly', (cards) => cards.getAll());
  return l.reverse().map((c) => ({ ...c, small: new Blob([c.small], { type: 'image/jpeg' }) }));
}
/* the picture itself as a Blob, or null */
export async function read(id) {
  const r = await go('readonly', (_, photos) => photos.get(id));
  return r ? new Blob([r.data], { type: 'image/jpeg' }) : null;
}
export const remove = (id) =>
  go('readwrite', (cards, photos) => {
    cards.delete(id);
    photos.delete(id);
  });
