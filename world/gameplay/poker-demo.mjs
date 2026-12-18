// Showdown practice only: no stakes, chips, betting, balances, prizes or payouts.
import {shuffledDeck} from './resort-games.mjs';
export const pokerFormats=Object.freeze({holdem:"Texas Hold’em",omaha:'Omaha'});
const ranks=['2','3','4','5','6','7','8','9','10','J','Q','K','A'],suits=['♠','♥','♣','♦'];
const categories=['High card','One pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush'];
function validate(cards,n){if(!Array.isArray(cards)||cards.length!==n||cards.some(c=>!ranks.includes(c?.rank)||!suits.includes(c?.suit))||new Set(cards.map(c=>c.rank+c.suit)).size!==n)throw Error('Invalid cards');}
export function comparePoker(a,b){for(let i=0;i<Math.max(a.score.length,b.score.length);i++){const d=(a.score[i]||0)-(b.score[i]||0);if(d)return Math.sign(d);}return 0;}
export function rankFive(cards){
 validate(cards,5);
 const values=cards.map(c=>ranks.indexOf(c.rank)+2).sort((a,b)=>b-a),unique=[...new Set(values)];
 const counts=unique.map(v=>[values.filter(x=>x===v).length,v]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]);
 const flush=cards.every(c=>c.suit===cards[0].suit);
 const straight=unique.length===5?(unique[0]-unique[4]===4?unique[0]:unique.join(',')==='14,5,4,3,2'?5:0):0;
 const [a,b]=counts;let score;
 if(flush&&straight)score=[8,straight];
 else if(a[0]===4)score=[7,a[1],b[1]];
 else if(a[0]===3&&b[0]===2)score=[6,a[1],b[1]];
 else if(flush)score=[5,...values];
 else if(straight)score=[4,straight];
 else if(a[0]===3)score=[3,a[1],...counts.slice(1).map(x=>x[1])];
 else if(a[0]===2&&b[0]===2)score=[2,a[1],b[1],counts[2][1]];
 else if(a[0]===2)score=[1,a[1],...counts.slice(1).map(x=>x[1])];
 else score=[0,...values];
 return {score,label:score[0]===8&&score[1]===14?'Royal flush':categories[score[0]],cards:cards.map(c=>({...c}))};
}
function combinations(cards,k){const rows=[];function walk(i,current){if(current.length===k){rows.push(current);return;}for(let j=i;j<=cards.length-(k-current.length);j++)walk(j+1,[...current,cards[j]]);}walk(0,[]);return rows;}
export function bestPokerHand(format,hole,board){
 if(!Object.hasOwn(pokerFormats,format))throw Error('Unknown format');
 const count=format==='omaha'?4:2;validate(hole,count);validate(board,5);validate([...hole,...board],count+5);
 const candidates=format==='omaha'?combinations(hole,2).flatMap(h=>combinations(board,3).map(b=>[...h,...b])):combinations([...hole,...board],5);
 return candidates.map(rankFive).reduce((a,b)=>comparePoker(a,b)>=0?a:b);
}
export function createPokerDemo(format,rng=Math.random){
 if(!Object.hasOwn(pokerFormats,format))throw Error('Unknown format');
 let deck=[],player=[],opponent=[],board=[],phase='ready',result='',hands=null;
 const copy=cards=>cards.map(c=>({...c}));
 function deal(){
  if(!['ready','showdown','folded'].includes(phase))return false;
  deck=shuffledDeck(rng);player=[];opponent=[];board=[];hands=null;result='';
  for(let i=0;i<(format==='omaha'?4:2);i++){player.push(deck.pop());opponent.push(deck.pop());}
  phase='preflop';return true;
 }
 function advance(){
  if(phase==='preflop'){deck.pop();board.push(deck.pop(),deck.pop(),deck.pop());phase='flop';}
  else if(phase==='flop'){deck.pop();board.push(deck.pop());phase='turn';}
  else if(phase==='turn'){deck.pop();board.push(deck.pop());phase='river';}
  else if(phase==='river'){
   hands={player:bestPokerHand(format,player,board),opponent:bestPokerHand(format,opponent,board)};
   const c=comparePoker(hands.player,hands.opponent);result=c>0?'You win':c<0?'Opponent wins':'Split result';phase='showdown';
  }else return false;
  return true;
 }
 return {deal,advance,fold(){if(!['preflop','flop','turn','river'].includes(phase))return false;phase='folded';result='Hand folded';return true;},snapshot(){return {format,phase,result,player:copy(player),opponent:phase==='showdown'?copy(opponent):opponent.map(()=>null),board:copy(board),hands:hands?{player:{label:hands.player.label,cards:copy(hands.player.cards)},opponent:{label:hands.opponent.label,cards:copy(hands.opponent.cards)}}:null};}};
}
