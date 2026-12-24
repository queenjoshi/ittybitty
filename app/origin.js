import { headers } from "next/headers";
export async function siteOrigin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const host = (await headers()).get("host") || "localhost:3000";
  return (/^(localhost|127[.]0[.]0[.]1)(:|$)/.test(host) ? "http://" : "https://") + host;
}
