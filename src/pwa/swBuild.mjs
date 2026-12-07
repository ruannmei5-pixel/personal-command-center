import { createHash } from 'node:crypto';
export function buildServiceWorker(template, bundleNames) {
  const urls = [...new Set(['/','/index.html','/favicon.svg','/manifest.webmanifest', '/icons/icon-192.png','/icons/icon-512.png',
    ...bundleNames.filter(n => /\.(?:js|css|svg|png|webp|woff2?)$/.test(n)).map(n => '/' + n.replace(/^\/+/, ''))])].sort();
  for (const url of urls) if (url.includes('..') || !/^\/[a-zA-Z0-9/_\-.]*$/.test(url)) throw new Error('Unexpected static asset path');
  const version = createHash('sha256').update(urls.join('\n')).digest('hex').slice(0,12);
  if (!template.includes('__CCFS_CACHE_NAME__') || !template.includes('__CCFS_PRECACHE__')) throw new Error('Invalid PWA worker template');
  return template.replace('__CCFS_CACHE_NAME__', `ccfs-shell-v6-${version}`).replace('__CCFS_PRECACHE__', JSON.stringify(urls));
}
