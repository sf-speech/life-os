const coverModules = import.meta.glob('../assets/covers/*.jpg', {
  eager: true,
  import: 'default',
});

const coverMap = {};
for (const [path, url] of Object.entries(coverModules)) {
  const fileName = path.split('/').pop();
  if (fileName) {
    coverMap[fileName] = url;
  }
}

export function resolveBookCover(src) {
  if (!src) return '';
  const trimmed = String(src).trim();
  const match = trimmed.match(/book_\d+\.jpg$/);
  if (match && coverMap[match[0]]) {
    return coverMap[match[0]];
  }
  return trimmed;
}
