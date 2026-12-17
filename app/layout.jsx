import WalletRoot from "./wallet";
import Footer from "./footer";
import "./site.css";
import "./candy.css";
export const metadata = { title: "Itty Bitty · House of Joshi", description: "Meet Itty, choose an expression and dress your pencil in Itty Lab." };
export default function RootLayout({ children }) {
  return <html lang="en"><body style={{ margin: 0 }}><WalletRoot>{children}<Footer/></WalletRoot></body></html>;
}
