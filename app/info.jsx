import {enabled} from './launch/chain.mjs';
import SiteMenu from './site-menu';
import {WalletButton} from './wallet';

export const guides={
  about:['About Itty Bitty',
    ['Meet the Itties','An Itty is a pencil with a personality. Start with a straight pose or a tilt, then pick a look in Itty Lab. Pick expressions and hand gestures independently.'],
    ['Minting on Base',enabled?'Connect your wallet on Base mainnet to check mint availability.':'Itty Bitty is in pre-launch. The Lab is open for previews and sharing. Minting and payments are closed. The planned network is Base mainnet.'],
    ['Hall of Fame','Meet King Itty Joshi and Queen Itty Joshi in the Hall of Fame. Competitions are closed.']],
  faq:['Frequently asked questions',
    ['Do I need a wallet?','Design and share without a wallet. Connect to Base to mint or save when payments open.'],
    ['How do I connect?','Choose Connect wallet and approve account access in your wallet. If the button shows a shortened address, you’re connected. Select it again to disconnect.'],
    ['How much is an expansion pack?','Each new or reapplied expansion is priced at checkout. Purchase includes first use. Unchanged packs cost nothing.'],
    ['Do I pay again to change dresses?','Try dresses for free. After the first regular save, a regular edit costs one pass or the displayed amount of KING and QUEEN. Network fees apply.'],
    ['Will minting cost real ETH?',enabled?'Minting uses real ETH on Base mainnet plus network fees.':'Minting is closed during pre-launch. Once open, minting will use real ETH on Base mainnet. Network fees apply. Review the transaction in your wallet.'],
    ['Where did my Itty go?','Open My Itties with the wallet that holds the Itty on Base.']],
  privacy:['Privacy Policy',
    ['Public data','Wallet addresses and saved on-chain looks are public. Share links contain the selected design.'],
    ['Wallet access','Connecting displays your public address. This tab remembers your connection method so it can check for an authorized account when you change pages. WalletConnect may store session data and use a relay for pairing.'],
    ['Your controls','Select your address to disconnect from the site. To revoke browser wallet access, remove the site in your wallet settings. Never enter a recovery phrase here.']],
  terms:['Terms of use',
    ['Collection','Previewing a design does not mint an NFT. Once minting opens, you will need to approve each transaction in your wallet and pay network fees.'],
    ['Artwork','Using the Lab does not give you copyright ownership of the artwork, logos or designs. Please obtain permission before commercial use.'],
    ['Availability','Features may change. Keep a copy of any design you want to save.']]
};
export default function Info({slug}){
  const [title,...items]=guides[slug];
  return <main className="itty-info"><header><a href="/"><img src="/itty/logo.webp" alt="" width="42" height="42"/>Itty Bitty</a><div className="itty-actions"><WalletButton/><SiteMenu/></div></header>
    <article><h1>{title}</h1>
      {items.map(([heading,body])=>slug==='faq'?<details key={heading}><summary>{heading}</summary><p>{body}</p></details>:<section key={heading}><h2>{heading}</h2><p>{body}</p></section>)}
      <a href="/lab">Open Itty Lab ↗</a>
    </article></main>
}
