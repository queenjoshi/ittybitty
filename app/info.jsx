import SiteMenu from './site-menu';
import {WalletButton} from './wallet';

export const guides={
  about:['About Itty Bitty',
    ['Meet the Itties','An Itty is a pencil with a personality. Start with a straight pose or a tilt, then pick a look in Itty Lab. Each expression comes with its own hand gesture.'],
    ['Build a collection','Try a demo mint, find your pencil in My Itties and explore expansion packs. Your collection stays in this browser.'],
    ['The 52-win challenge','Play the flash tournament and follow your progress in the win tracker. At 52 wins, an Itty retires to the Hall of Fame.']],
  faq:['Frequently asked questions',
    ['Do I need a wallet?','No. Open Itty Lab to design a character or use the demo wallets to explore the collection.'],
    ['How do I connect?','Choose Connect wallet and approve account access in your wallet. If the button shows a shortened address, you’re connected. Select it again to disconnect.'],
    ['How much is an expansion pack?','Every pack costs 0.025 ETH on Base. The purchase covers first use. Each pack you reapply costs another 0.025 demo ETH. Unchanged packs are free to keep. Regular edits are priced separately.'],
    ['Do I pay again to change dresses?', 'Trying on dresses is free. Your first saved look on each Itty is free. Every subsequent regular change, including switching back to a previous dress, uses one restyle pass or 50 $KING plus 50 $QUEEN from your demo wallet. Attached packs stay with that Itty.'],
    ['Will minting cost real ETH?','No. The demo uses simulated balances. It does not mint a token on a blockchain.'],
    ['Where did my Itty go?','Open My Itties in the same browser and on the same site address. Check the selected demo wallet. Changing browsers or clearing site data can make your collection unavailable.']],
  privacy:['Privacy',
    ['Local storage','This demo saves collection data, including looks and wins, in your browser. Clearing site data removes that progress.'],
    ['Wallet access','Connecting displays your public address. This tab remembers your connection method so it can check for an authorized account when you change pages. WalletConnect may store session data and use a relay for pairing.'],
    ['Your controls','Select your address to disconnect from the site. To revoke browser wallet access, remove the site in your wallet settings. Never enter a recovery phrase here.']],
  terms:['Terms of use',
    ['Demo collection','Mints, balances, wins and credits are simulations. They do not grant ownership of an on-chain asset or a right to payment.'],
    ['Artwork','Using the Lab does not transfer copyright in the character artwork, logos or designs. Please obtain permission before commercial use.'],
    ['Availability','Features may change and local progress can be lost. Keep a copy of any design you want to save.']]
};
export default function Info({slug}){
  const [title,...items]=guides[slug];
  return <main className="itty-info"><header><a href="/"><img src="/itty/logo.webp" alt="" width="42" height="42"/>Itty Bitty</a><div className="itty-actions"><WalletButton/><SiteMenu/></div></header>
    <article><h1>{title}</h1>
      {items.map(([heading,body])=>slug==='faq'?<details key={heading}><summary>{heading}</summary><p>{body}</p></details>:<section key={heading}><h2>{heading}</h2><p>{body}</p></section>)}
      <a href="/lab">Open Itty Lab ↗</a>
    </article></main>
}
