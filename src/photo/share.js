/* Almaty Lines - handing a picture on. Both functions must be called straight from a tap, with a file that is ready:
   phones, above all iPhones, open nothing that comes later. */
export function canShare(file) {
  try {
    return !!navigator.share && !!navigator.canShare?.({ files: [file] });
  } catch (e) {
    return false;
  }
}
/* the phone's own sheet with the picture. Resolves to 'done', 'cancelled' or 'failed'.
   Only the file: with words beside it some apps send the words and drop the picture. */
export function share(file) {
  try {
    return navigator.share({ files: [file] }).then(
      () => 'done',
      (e) => (e?.name === 'AbortError' ? 'cancelled' : 'failed'),
    );
  } catch (e) {
    return Promise.resolve('failed');
  }
}
/* url: of the file, made with URL.createObjectURL and kept until the download has begun */
export function save(file, url) {
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.hidden = true;
  document.body.append(a);
  a.click();
  a.remove();
}
