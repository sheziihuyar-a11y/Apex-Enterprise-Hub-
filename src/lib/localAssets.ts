const imageModules: Record<string, string> =
  typeof import.meta !== 'undefined' && typeof import.meta.glob === 'function'
    ? (import.meta.glob('../assets/images/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', {
        eager: true,
        import: 'default',
      }) as Record<string, string>)
    : {};

const BUNDLED_BY_FILENAME = new Map<string, string>();
for (const [modulePath, resolvedUrl] of Object.entries(imageModules)) {
  const fileName = modulePath.split('/').pop();
  if (fileName && typeof resolvedUrl === 'string' && resolvedUrl) {
    BUNDLED_BY_FILENAME.set(fileName, resolvedUrl);
  }
}

export function resolveLocalAssetUrl(
  rawUrl: string | undefined,
  assetLookup: ReadonlyMap<string, string> = BUNDLED_BY_FILENAME,
): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';

  const prefix = '/src/assets/images/';
  if (!trimmed.startsWith(prefix)) {
    return trimmed;
  }

  const filePart = trimmed.slice(prefix.length).split('?')[0].split('#')[0];
  if (!filePart) return trimmed;

  return assetLookup.get(filePart) || trimmed;
}
