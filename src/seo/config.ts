/** Set the real HTTPS origin at build time; never derive canonical URLs from a request host. */
const configuredOrigin = import.meta.env.VITE_SITE_URL?.trim();
export function parseOrigin(value?: string): string | undefined {
  if (!value) return undefined;
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('VITE_SITE_URL must be an HTTPS origin without a path, credentials, query or fragment. Use VITE_BASE_PATH for subdirectories.');
  }
  return url.origin;
}
export const SEO = {
  name: 'Động từ bất quy tắc',
  language: 'vi',
  locale: 'vi_VN',
  origin: parseOrigin(configuredOrigin),
  base: import.meta.env.BASE_URL,
};
export function withBase(path: string): string {
  return `${SEO.base}${path.replace(/^\//, '')}`;
}
export function absoluteUrl(path: string): string | undefined {
  return SEO.origin ? `${SEO.origin}${withBase(path)}` : undefined;
}
