import { headers } from "next/headers";
import WalletRoot from "./wallet";
import Footer from "./footer";
import "./site.css";
import "./candy.css";
const page = { title: "Itty Bitty · House of Joshi", description: "Meet Itty, choose an expression and dress your pencil in Itty Lab." };

async function siteOrigin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const host = (await headers()).get("host") || "localhost:3000";
  return (/^(localhost|127[.]0[.]0[.]1)(:|$)/.test(host) ? "http://" : "https://") + host;
}

export async function generateMetadata() {
  const images = [{
    url: new URL("/itty-christmas.jpg", await siteOrigin()).href,
    width: 1200,
    height: 630,
    alt: "Itty Bitty wearing a Christmas hat and Ruby Velvet Dress",
  }];
  return {
    ...page,
    openGraph: { ...page, type: "website", siteName: "Itty Bitty", images },
    twitter: { ...page, card: "summary_large_image", images },
  };
}

export default function RootLayout({ children }) {
  return <html lang="en"><body style={{ margin: 0 }}><WalletRoot>{children}<Footer/></WalletRoot></body></html>;
}
