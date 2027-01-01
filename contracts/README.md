# Itty Bitty on Base

Payments default to off. This code is unaudited. No deployed addresses are bundled.

## Local verification

Use Node 24. Install the site dependencies in the parent directory, then run npm ci --ignore-scripts and npm test here. The test starts a disposable Anvil node on loopback. It uses chain ID 8453 to exercise the site's Base client. The test coins and accounts exist only on that node.

## Release

1. Review the Solidity, compiled input, manager and treasury independently. Use a test network rehearsal before mainnet. The included preview page targets Base mainnet and uses the designated account for both manager and treasury. Do not sign if those roles should differ.
2. Set NEXT_PUBLIC_SITE_URL to the permanent HTTPS site origin and BASE_RPC_URL to a private server-side Base RPC endpoint. Deploy the site with NEXT_PUBLIC_ITTY_PAYMENTS=false. Use the permanent site URL with /metadata/ appended as the constructor metadata root. It must end in a slash.
3. Run npm run preview here to serve the deployment page on loopback port 8787. Enter the initial total supply cap (0 for unlimited). Constructor arguments are manager, treasury, metadata directory and cap. Deploy only after review. Record the receipt, compiler input and constructor arguments. Verify the source on BaseScan.
4. Set NEXT_PUBLIC_ITTY_CONTRACT to the verified collection address and rebuild with payments still off. Verify metadata with a House mint if appropriate. A House mint counts against the initial House cap of 200. The metadata route reads the chain and produces a portrait URL from validated Lab selections.
5. Independently check the addresses, decimals and transfer behavior of KING and QUEEN. The manager calls configure(king,queen) once with two different standard 18-decimal ERC-20s. Public minting starts closed. After verification, setMintOpen(true) allows direct minting even when the website remains closed. Fee-on-transfer and rebasing assets are unsupported. Do not renounce management before configuration.
6. Only after verification, explicitly set NEXT_PUBLIC_ITTY_PAYMENTS=true and rebuild to enable the website. Disabling that flag later only affects the website. No signing key belongs in site configuration.

At deployment, public mints cost 0.025 ETH. Each new or reapplied expansion slot costs 0.025 ETH on save. Unchanged slots are retained. A subsequent regular edit or removal-only save uses one token-bound pass or transfers 50 KING and 50 QUEEN to the treasury. The owner can grant passes. The client requests exact allowances. Anyone can call withdraw to move ETH to the fixed treasury. The initial royalty setting is 5%.

Regular styling data and the three expansion identifiers are public. The contract charges for changes to these fields. Only the website validates the visual catalog and renders canonical designs. The contract does not restrict copying public art. Keep pack IDs and saved trait names stable. No tournament oracle or automatic retirement system is configured.

## House wallet

Open /admin on Base after setting NEXT_PUBLIC_ITTY_CONTRACT. Read access is public. Set NEXT_PUBLIC_ITTY_ADMIN=true and rebuild only when ready for wallet prompts. This switch is independent of NEXT_PUBLIC_ITTY_PAYMENTS. Neither flag restricts direct contract calls. The contract owner controls administration. A nominated successor must accept ownership. Renouncing ownership is permanent, including while paused.

The owner can set nonzero ETH mint and expansion prices, a shared nonzero KING and QUEEN amount per restyle, royalty percentage, and a House cap no lower than prior issuance. Royalty and withdrawal destinations always use the original treasury. Anyone can trigger withdrawal to that address. The owner can change the combined public and House cap down to the number already issued or use 0 for unlimited supply. Changing the metadata directory updates every token URI. Use a trailing slash. Pause minting to stop both House and public mints. Pause styling to block saves. Approvals and transfers are independent. Close public minting independently with setMintOpen(false). Configuration is irreversible.
