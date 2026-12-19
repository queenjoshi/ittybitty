// Demo prices are decimal strings. Unlisted packs accept only Base ETH.
export const memeCoins = {};

const scale=10n**18n;
function units(value){
  if(typeof value!=='string' || !/^\d+(\.\d{1,18})?$/.test(value)) throw Error('Invalid coin amount.');
  const [whole,fraction='']=value.split('.');
  return BigInt(whole)*scale+BigInt(fraction.padEnd(18,'0'));
}
function decimal(value){
  const fraction=String(value%scale).padStart(18,'0').replace(/0+$/,'');
  return String(value/scale)+(fraction?'.'+fraction:'');
}
export function coinBalance(wallet,coin){
  // Seed simulated wallets once per symbol, including older stored wallets.
  return wallet.memeBalances?.[coin.symbol] ?? decimal(3n*units(coin.price));
}
export function canPayCoin(wallet,coin){
  return units(coin.price)>0n && units(coinBalance(wallet,coin))>=units(coin.price);
}
export function spendCoin(wallet,pack,symbol){
  const coin=pack.coin;
  if(pack.category!=='Memes' || !coin || symbol!==coin.symbol) throw Error('This pack does not accept that coin.');
  if(!canPayCoin(wallet,coin)) throw Error('Insufficient demo '+symbol+'.');
  wallet.memeBalances ??= {};
  wallet.memeBalances[symbol]=decimal(units(coinBalance(wallet,coin))-units(coin.price));
}
