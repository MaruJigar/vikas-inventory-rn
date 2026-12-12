export function getImageUrl(
  url?: string | string[] | null,
  version?: string | Date | null,
): string {
  if (!url) {
    return '/placeholder-image.png'; // Assuming we have a placeholder or Next.js handles it gracefully
  }

  let firstUrl = '';
  if (Array.isArray(url)) {
    firstUrl = url[0] || '';
  } else {
    firstUrl = url.split(',')[0]?.trim() || '';
  }

  if (!firstUrl) {
    return '/placeholder-image.png';
  }

  let resolvedUrl: string;
  if (firstUrl.startsWith('http://') || firstUrl.startsWith('https://')) {
    resolvedUrl = firstUrl;
  } else {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
    // Strip version suffix like '/v1' from the API URL since static files are served at the root
    const baseUrl = apiUrl.replace(/\/v\d+\/?$/, '');
    resolvedUrl = `${baseUrl}${firstUrl.startsWith('/') ? '' : '/'}${firstUrl}`;
  }

  if (
    version &&
    (typeof version === 'string' || version instanceof Date) &&
    !resolvedUrl.startsWith('blob:')
  ) {
    const parsedTime = new Date(version).getTime();
    const versionToken = !isNaN(parsedTime)
      ? String(parsedTime)
      : encodeURIComponent(String(version));
    const separator = resolvedUrl.includes('?') ? '&' : '?';
    return `${resolvedUrl}${separator}v=${versionToken}`;
  }

  return resolvedUrl;
}
