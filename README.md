# Itty Bitty

Use Node 24 and npm install, then npm run dev. Run npm test for artwork and saved looks, and npm run build for the production site. See [Base release instructions](contracts/README.md) for contract tests, metadata and activation.

The Lab works without a wallet for previews and sharing. Minting and collection changes stay closed unless the Base collection and explicit payment flag are configured. The site does not import historical local balances or ownership. The Hall of Fame displays the royal portraits. Competitive play is closed.

Set NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID for QR wallet pairing. Keep BASE_RPC_URL server-side. NEXT_PUBLIC_SITE_URL must point to the permanent artwork host and site origin.
