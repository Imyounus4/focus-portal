/** The public address, needed for absolute links in share previews. */
export function getSiteUrl(): URL {
  // Vercel sets this to the production domain, without the protocol.
  const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return new URL(domain ? `https://${domain}` : "http://localhost:3000");
}
