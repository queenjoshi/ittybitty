// Demo ETH on Base. Store wei as decimal strings for JSON persistence.
const unit=10n**18n;
export function toWei(eth){
  if(typeof eth!=='string'||!/^\d+(\.\d{1,18})?$/.test(eth)) throw Error('Invalid Base ETH amount.');
  const [whole,fraction='']=eth.split('.');
  return BigInt(whole)*unit+BigInt(fraction.padEnd(18,'0'));
}
export function balanceWei(wallet){
  // Older demo wallets used integer milli-ETH.
  return wallet.ethWei!=null ? BigInt(wallet.ethWei) : BigInt(wallet.eth)*10n**15n;
}
export function formatEth(wei){
  const fraction=(wei%unit).toString().padStart(18,'0').replace(/0+$/,'');
  return (wei/unit).toString()+(fraction?'.'+fraction:'');
}
export function spendEth(wallet,amount){
  const cost=toWei(amount);
  const balance=balanceWei(wallet);
  if(cost<=0n) throw Error('A positive ETH price is required.');
  if(balance<cost) throw Error('Insufficient demo ETH on Base.');
  wallet.ethWei=(balance-cost).toString();
  delete wallet.eth;
}
