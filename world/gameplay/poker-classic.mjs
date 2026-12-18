// Independent no-stakes classic poker showdown practice.
import {shuffledDeck} from './resort-games.mjs';
import {rankFive,comparePoker} from './poker-demo.mjs';
const copy=cards=>cards.map(c=>({...c}));
export function bestStudHand(cards){
 if(!Array.isArray(cards)||cards.length!==7||new Set(cards.map(c=>c.rank+c.suit)).size!==7)throw Error('Expected seven distinct cards');
 let best=null;for(let i=0;i<7;i++)for(let j=i+1;j<7;j++){const h=rankFive(cards.filter((_,k)=>k!==i&&k!==j));if(!best||comparePoker(h,best)>0)best=h;}return best;
}
export function createClassicPoker(format,rng=Math.random){
 if(!['draw','stud'].includes(format))throw Error('Unknown classic poker format');
 let deck=[],player=[],opponent=[],phase='ready',hands=null,result='',replaced=0;
 const active=()=>!['ready','showdown','folded'].includes(phase);
 const draw=()=>deck.pop();
 function deal(){
  if(active())return false;
  deck=shuffledDeck(rng);player=[];opponent=[];hands=null;result='';replaced=0;
  for(let i=0;i<(format==='draw'?5:3);i++){player.push(draw());opponent.push(draw());}
  phase=format==='draw'?'draw':'third';return true;
 }
 function finish(){
  const evaluate=format==='draw'?rankFive:bestStudHand;
  hands={player:evaluate(player),opponent:evaluate(opponent)};
  const c=comparePoker(hands.player,hands.opponent);result=c>0?'You win':c<0?'Opponent wins':'Split result';phase='showdown';
 }
 function replace(indices=[]){
  if(format!=='draw'||phase!=='draw'||!Array.isArray(indices)||indices.length>3||new Set(indices).size!==indices.length||indices.some(i=>!Number.isInteger(i)||i<0||i>=5))return false;
  for(const i of indices)player[i]=draw();replaced=indices.length;
  // Fixed two-card computer exchange, deliberately not a betting/strategy agent.
  opponent[0]=draw();opponent[1]=draw();phase='reveal';return true;
 }
 function advance(){
  if(format==='draw'){if(phase!=='reveal')return false;finish();return true;}
  const next={third:'fourth',fourth:'fifth',fifth:'sixth',sixth:'seventh'}[phase];
  if(next){draw();player.push(draw());opponent.push(draw());phase=next;return true;}
  if(phase==='seventh'){finish();return true;}return false;
 }
 return {deal,replace,advance,fold(){if(!active())return false;phase='folded';result='Hand folded';return true;},snapshot(){
  const visible=opponent.map((c,i)=>phase==='showdown'||format==='stud'&&i>=2&&i<=5?{...c}:null);
  return {format,phase,result,replaced,player:copy(player),opponent:visible,board:[],hands:hands?{player:{label:hands.player.label,cards:copy(hands.player.cards)},opponent:{label:hands.opponent.label,cards:copy(hands.opponent.cards)}}:null};
 }};
}
