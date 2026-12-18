import {createHoldemTable} from '../world/gameplay/holdem-table.mjs';
import {createClassicPoker} from '../world/gameplay/poker-classic.mjs';
import {createPokerDemo} from '../world/gameplay/poker-demo.mjs';
import {createBlackjack,spinWheel,spinReels,gameNames,wheelOrder,wheelColor} from '../world/gameplay/resort-games.mjs';
export function openResortGame({kind,host,title,station,dialog}){
 if(!gameNames[kind])return false;
 title.textContent=gameNames[kind]+' · free play';host.replaceChildren();
 const add=(tag,text,parent=host)=>{const e=document.createElement(tag);e.textContent=text;parent.append(e);return e;};
 add('p','Free virtual entertainment. No money, credits, bets, purchases, prizes or payouts.');
 const panel=add('section','');panel.className='resort-game-panel';
 const btn=(label,fn,parent=panel)=>{const b=add('button',label,parent);b.type='button';b.onclick=fn;return b;};
 const card=(c,parent)=>{const e=add('span',c?c.rank+c.suit:'▧',parent);e.className='resort-card';if(c&&['♥','♦'].includes(c.suit))e.classList.add('red');};
 const live=add('p','',panel);live.setAttribute('role','status');
 if(kind==='blackjack'){
  const game=createBlackjack();const board=add('div','',panel),controls=add('div','',panel);
  function render(){const s=game.snapshot();board.replaceChildren();add('p','Dealer'+(s.dealerTotal===null?'': ' · '+s.dealerTotal),board);const a=add('div','',board);for(const c of s.dealer)card(c,a);add('p','Your hand · '+s.playerTotal,board);const b=add('div','',board);for(const c of s.player)card(c,b);live.textContent=s.result||(s.phase==='playing'?'Choose Hit or Stand':'Deal a free hand');controls.replaceChildren();btn('Deal',()=>{game.deal();render();},controls).disabled=s.phase==='playing';btn('Hit',()=>{game.hit();render();},controls).disabled=s.phase!=='playing';btn('Stand',()=>{game.stand();render();},controls).disabled=s.phase!=='playing';station?.userData?.showBlackjack?.(s);}
  render();
 }else if(kind==='holdem'){
  add('p','Four-seat Hold’em practice: you and three computer-dealt opponents. All opponents check automatically. No betting rounds.',panel);
  const game=createHoldemTable(),table=add('div','',panel),controls=add('div','',panel);table.className='holdem-table';
  function render(){
   const s=game.snapshot();table.replaceChildren();controls.replaceChildren();
   const opponents=add('div','',table);opponents.className='holdem-opponents';
   for(const seat of s.seats.slice(1)){
    const area=add('section','',opponents);area.className='holdem-seat';
    add('p',seat.name+(s.dealer===seat.id?' · Dealer button':'')+(seat.hand?' · '+seat.hand.label:''),area);
    const row=add('div','',area);row.className='poker-cards';for(const c of seat.cards)card(c,row);
    add('p',seat.action,area);
   }
   add('p','Community cards',table);const board=add('div','',table);board.className='poker-cards holdem-board';
   for(let i=0;i<5;i++)card(s.board[i]||null,board);
   const you=s.seats[0];add('p','Your hand'+(s.dealer===0?' · Dealer button':'')+(you?.hand?' · '+you.hand.label:''),table);
   const hand=add('div','',table);hand.className='poker-cards';for(const c of you?.cards||[])card(c,hand);
   const next={preflop:'Check · flop',flop:'Check · turn',turn:'Check · river',river:'Showdown'}[s.phase];
   live.textContent=s.result||(next?'Stage: '+s.phase+' · all opponents check automatically':'Deal a free hand');
   btn('Deal poker hand',()=>{game.deal();render();},controls).disabled=Boolean(next);
   if(next){btn(next,()=>{game.advance();render();},controls);btn('Fold',()=>{game.fold();render();},controls);}
   if(you?.hand)add('p','Your best five: '+you.hand.cards.map(v=>v.rank+v.suit).join(' '),table);
   station?.userData?.showPoker?.(s);
  }
  render();
 }else if(kind==='omaha'){
  add('p',kind==='omaha'?'Use exactly two of your four private cards and three community cards.':'Use the best five cards from your two private cards and five community cards.',panel);
  add('p','Showdown practice against a computer-dealt hand. Check through the streets or fold; no betting rounds.',panel);
  const game=createPokerDemo(kind),board=add('div','',panel),controls=add('div','',panel);
  function render(){
   const s=game.snapshot();board.replaceChildren();
   add('p','Opponent'+(s.hands?' · '+s.hands.opponent.label:''),board);
   const a=add('div','',board);a.className='poker-cards';for(const c of s.opponent)card(c,a);
   add('p','Community cards',board);const b=add('div','',board);b.className='poker-cards';for(let i=0;i<5;i++)card(s.board[i]||null,b);
   add('p','Your hand'+(s.hands?' · '+s.hands.player.label:''),board);const c=add('div','',board);c.className='poker-cards';for(const v of s.player)card(v,c);
   const next={preflop:'Check · flop',flop:'Check · turn',turn:'Check · river',river:'Showdown'}[s.phase];
   live.textContent=s.result||(next?'Stage: '+s.phase:'Deal a free hand');controls.replaceChildren();
   btn('Deal poker hand',()=>{game.deal();render();},controls).disabled=Boolean(next);
   if(next){btn(next,()=>{game.advance();render();},controls);btn('Fold',()=>{game.fold();render();},controls);}
   if(s.hands)add('p','Your best five: '+s.hands.player.cards.map(v=>v.rank+v.suit).join(' '),board);
   station?.userData?.showPoker?.(s);
  }
  render();
 }else if(kind==='draw'||kind==='stud'){
  const isDraw=kind==='draw',game=createClassicPoker(kind),chosen=new Set(),board=add('div','',panel),controls=add('div','',panel);
  add('p',isDraw?'Keep your hand or exchange up to three cards once. The computer exchanges two cards.':'Start with three cards, receive four more across the remaining streets, and compare the best five. Opponent upcards are visible; downcards stay hidden until showdown.',panel);
  function render(){
   const s=game.snapshot();board.replaceChildren();controls.replaceChildren();
   add('p','Opponent'+(s.hands?' · '+s.hands.opponent.label:''),board);const a=add('div','',board);a.className='poker-cards';for(const c of s.opponent)card(c,a);
   add('p','Your hand'+(s.hands?' · '+s.hands.player.label:''),board);const b=add('div','',board);b.className='poker-cards';
   for(const [i,c] of s.player.entries()){
    if(isDraw&&s.phase==='draw'){
     const v=btn(c.rank+c.suit,()=>{if(chosen.has(i))chosen.delete(i);else if(chosen.size<3)chosen.add(i);render();},b);
     v.className='resort-card'+(['♥','♦'].includes(c.suit)?' red':'');v.setAttribute('aria-label','Select card '+(i+1)+' '+c.rank+c.suit);v.setAttribute('aria-pressed',String(chosen.has(i)));
    }else card(c,b);
   }
   const active=!['ready','showdown','folded'].includes(s.phase);
   live.textContent=s.result||(s.phase==='draw'?chosen.size+' selected for exchange':s.phase==='reveal'?'Cards exchanged · reveal hands':active?'Stage: '+s.phase:'Deal a free hand');
   btn('Deal poker hand',()=>{chosen.clear();game.deal();render();},controls).disabled=active;
   if(s.phase==='draw')btn('Draw selected cards',()=>{game.replace([...chosen]);chosen.clear();render();},controls);
   const next={reveal:'Showdown',third:'Fourth street',fourth:'Fifth street',fifth:'Sixth street',sixth:'Seventh street',seventh:'Showdown'}[s.phase];
   if(next)btn(next,()=>{game.advance();render();},controls);
   if(active)btn('Fold',()=>{game.fold();chosen.clear();render();},controls);
   if(s.hands)add('p','Your best five: '+s.hands.player.cards.map(v=>v.rank+v.suit).join(' '),board);
   station?.userData?.showPoker?.(s);
  }
  render();
 }else if(kind==='roulette'){
  let prediction='red';
  const wheel=add('div','',panel);wheel.className='resort-wheel';
  const pointer=add('span','▼',wheel);pointer.className='resort-pointer';
  const disc=add('div','',wheel);disc.className='resort-disc';const step=360/wheelOrder.length;
  disc.style.background='conic-gradient('+wheelOrder.map((n,i)=>{const c=wheelColor(n)==='green'?'#286b4a':wheelColor(n)==='red'?'#aa3b40':'#222b30';return c+' '+i*step+'deg '+(i+1)*step+'deg';}).join(',')+')';
  const number=add('span','—',wheel);number.className='resort-wheel-result';
  const choices=add('div','',panel);const label=add('label','Predict color ',choices),select=document.createElement('select');label.append(select);for(const c of ['red','black','green']){const o=add('option',c,select);o.value=c;}select.onchange=()=>prediction=select.value;
  let turns=0;
  btn('Spin wheel',()=>{const r=spinWheel(prediction);turns+=3;disc.style.transform='rotate('+(turns*360-r.index*step-step/2)+'deg)';number.textContent=String(r.number);live.textContent=r.number+' '+r.color+' · '+(r.correct?'Correct prediction':'Prediction missed');station?.userData?.showRoulette?.(r);},choices);
 }else{
  add('p','Independent free symbol-matching cabinet '+(station?.userData?.reelId||'')+'. No stakes or rewards.',panel);
  const strip=add('div','',panel);strip.className='resort-reels';const cells=Array.from({length:3},()=>add('span','—',strip));
  btn('Spin reels',()=>{const r=spinReels();r.symbols.forEach((s,i)=>{cells[i].textContent=s;});live.textContent=r.result;station?.userData?.showReels?.(r);});
 }
 dialog.showModal();return true;
}
