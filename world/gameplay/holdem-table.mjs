// Four-seat Hold'em practice: no wagering, balances, chips, rewards or payouts.
import {shuffledDeck} from './resort-games.mjs';
import {bestPokerHand,comparePoker} from './poker-demo.mjs';
const copy=cards=>cards.map(c=>({...c}));
const names=['You','Opponent 1','Opponent 2','Opponent 3'];
const streets={preflop:['flop',3],flop:['turn',1],turn:['river',1]};
export function createHoldemTable(rng=Math.random){
 let deck=[],board=[],seats=[],phase='ready',dealer=-1,winners=[],result='';
 function deal(){
  if(!['ready','showdown','folded'].includes(phase))return false;
  deck=shuffledDeck(rng);board=[];dealer=(dealer+1)%4;winners=[];result='';
  seats=names.map((name,id)=>({name,id,cards:[],hand:null,action:'Ready'}));
  for(let round=0;round<2;round++)for(let i=1;i<=4;i++)seats[(dealer+i)%4].cards.push(deck.pop());
  phase='preflop';seats.forEach(s=>s.action='Awaiting check');return true;
 }
 function advance(){
  if(!Object.hasOwn(streets,phase)&&phase!=='river')return false;
  seats.forEach(s=>s.action='Checked');
  if(phase==='river'){
   for(const s of seats)s.hand=bestPokerHand('holdem',s.cards,board);
   let best=seats[0].hand;
   for(const s of seats)if(comparePoker(s.hand,best)>0)best=s.hand;
   winners=seats.filter(s=>comparePoker(s.hand,best)===0).map(s=>s.id);
   for(const s of seats)s.action=winners.includes(s.id)?'Winner':'Showdown';
   result=winners.length>1?'Shared winning hand: '+winners.map(id=>names[id]).join(', '):winners[0]===0?'You win':names[winners[0]]+' wins';
   phase='showdown';return true;
  }
  const [next,count]=streets[phase];deck.pop();
  for(let i=0;i<count;i++)board.push(deck.pop());
  phase=next;return true;
 }
 function fold(){
  if(!Object.hasOwn(streets,phase)&&phase!=='river')return false;
  seats[0].action='Folded';for(const s of seats.slice(1))s.action='Practice ended';
  phase='folded';result='You folded · practice ended';return true;
 }
 function snapshot(){
  return {format:'holdem',phase,dealer,result,board:copy(board),winners:[...winners],
   seats:seats.map(s=>({id:s.id,name:s.name,action:s.action,cards:s.id===0||phase==='showdown'?copy(s.cards):s.cards.map(()=>null),
    hand:s.hand?{label:s.hand.label,cards:copy(s.hand.cards)}:null}))};
 }
 return {deal,advance,fold,snapshot};
}
