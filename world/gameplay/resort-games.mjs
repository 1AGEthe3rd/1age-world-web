// Free, self-contained entertainment rounds. No stakes, balance, tokens, prizes,
// payouts, persistence, payment endpoints or real-world gambling integration.
export const gameNames=Object.freeze({blackjack:'Blackjack',roulette:'Roulette',reels:'Reel match',holdem:'Texas Hold’em',omaha:'Omaha',draw:'Five-card Draw',stud:'Seven-card Stud'});
const ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'],suits=['♠','♥','♣','♦'];
export function randomIndex(n,rng=Math.random){if(!Number.isInteger(n)||n<1)throw Error('Invalid range');const v=rng();if(!Number.isFinite(v)||v<0||v>=1)throw Error('Invalid random value');return Math.floor(v*n);}
export function shuffledDeck(rng=Math.random){const deck=suits.flatMap(suit=>ranks.map(rank=>({rank,suit})));for(let i=deck.length-1;i>0;i--){const j=randomIndex(i+1,rng);[deck[i],deck[j]]=[deck[j],deck[i]];}return deck;}
export function handValue(cards){let total=0,aces=0;for(const c of cards){if(c.rank==='A'){total+=11;aces++;}else total+=['J','Q','K'].includes(c.rank)?10:Number(c.rank);}while(total>21&&aces){total-=10;aces--;}return total;}
export function createBlackjack(rng=Math.random){
 let deck=[],player=[],dealer=[],phase='ready',result='';
 const draw=()=>{if(!deck.length)throw Error('Deck exhausted');return deck.pop();};
 function finish(){phase='finished';const p=handValue(player),d=handValue(dealer);result=p>21?'Player bust':d>21?'Dealer bust — player wins':p>d?'Player wins':p<d?'Dealer wins':'Draw';}
 function stand(){if(phase!=='playing')return false;while(handValue(dealer)<17)dealer.push(draw());finish();return true;}
 return {deal(){if(phase==='playing')return false;deck=shuffledDeck(rng);player=[draw()];dealer=[draw()];player.push(draw());dealer.push(draw());phase='playing';result='';const p=handValue(player)===21,d=handValue(dealer)===21;if(p||d){phase='finished';result=p&&d?'Draw — both blackjack':p?'Blackjack — player wins':'Dealer blackjack';}return true;},
 hit(){if(phase!=='playing')return false;player.push(draw());if(handValue(player)>21)finish();else if(handValue(player)===21)stand();return true;},stand,
 snapshot(){return {phase,result,player:player.map(c=>({...c})),dealer:dealer.map((c,i)=>phase==='playing'&&i===1?null:{...c}),playerTotal:handValue(player),dealerTotal:phase==='playing'?null:handValue(dealer)};}};
}
export const wheelOrder=Object.freeze([0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26]);
const reds=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
export function wheelColor(n){return n===0?'green':reds.has(n)?'red':'black';}
export function spinWheel(prediction,rng=Math.random){if(!['red','black','green'].includes(prediction))return null;const index=randomIndex(wheelOrder.length,rng),number=wheelOrder[index],color=wheelColor(number);return {index,number,color,prediction,correct:color===prediction};}
export const reelSymbols=Object.freeze(['Cherry','Bell','Star','Diamond','Seven','Lemon']);
export function spinReels(rng=Math.random){const symbols=Array.from({length:3},()=>reelSymbols[randomIndex(reelSymbols.length,rng)]);const distinct=new Set(symbols).size;return {symbols,result:distinct===1?'Three match':distinct===2?'Two match':'No match'};}
