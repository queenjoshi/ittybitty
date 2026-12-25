import {siteOrigin} from './origin';
import WalletRoot from "./wallet";
import Footer from "./footer";
import "./site.css";
import "./candy.css";
const page = { title: "Itty Bitty · House of Joshi", description: "Meet Itty, choose an expression and dress your pencil in Itty Lab." };

export async function generateMetadata() {
  const images = [{
    url: new URL("/itty-christmas-gold.jpg", await siteOrigin()).href,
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
