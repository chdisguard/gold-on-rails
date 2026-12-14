const STATIONS=[
  {name:'Пыльное депо',    ante:10,   dealerGold:35,   minimum:10,  step:10,  accessoryBasePrice:23},
  {name:'Глухой разъезд',  ante:64,   dealerGold:66,   minimum:25,  step:15,  accessoryBasePrice:24},
  {name:'Кривой мост',     ante:67,   dealerGold:158,  minimum:40,  step:20,  accessoryBasePrice:38},
  {name:'Медный откос',    ante:124,  dealerGold:266,  minimum:65,  step:35,  accessoryBasePrice:62},
  {name:'Ржавая петля',    ante:221,  dealerGold:449,  minimum:110, step:55,  accessoryBasePrice:105},
  {name:'Сухой каньон',    ante:380,  dealerGold:770,  minimum:190, step:95,  accessoryBasePrice:178},
  {name:'Чёрный штрек',    ante:659,  dealerGold:1321, minimum:325, step:160, accessoryBasePrice:300},
  {name:'Золотой тупик',   ante:1145, dealerGold:2255, minimum:560, step:280}
];
function nextEntryCost(index){
  const next=STATIONS[index+1];
  return next?next.ante+next.minimum:0;
}
const items=[
  {id:'limit', priceTier:1, icon:'✦', name:'Лишние два', description:'Ты можешь остановиться на 22 или 23. У дилера по-прежнему предел 21.'},
  {id:'kings', priceTier:0, icon:'♚', name:'Короли-тузы', description:'В твоих руках каждый король стоит 1 или 11.'},
  {id:'split', priceTier:-1, icon:'Ⅱ', name:'Двойной билет', description:'Ставку второй руки можно выиграть. При её проигрыше твой баланс не уменьшится.'},
  {id:'bonus', priceTier:1, icon:'◆', name:'Крупная выплата', description:'Обычная победа приносит на 50% больше золота с рельсов дилера.'},
  {id:'shield', priceTier:0, icon:'⬟', name:'Стальной щит', description:'Один раз за станцию защищает ставку одной проигравшей руки. Нужно активировать.'},
  {id:'natural', priceTier:-1, icon:'★', name:'Счастливый блэкджек', description:'Блэкджек с раздачи платит 2:1.'}
];
const packs=[
  {id:'aces', icon:'♠', name:'Мешок тузов', description:'Добавляет в колоду четыре туза.', ranks:['A','A','A','A']},
  {id:'faces', icon:'♦', name:'Крупные карты', description:'Добавляет 10, валета, даму и короля.', ranks:['10','J','Q','K']},
  {id:'small', icon:'♣', name:'Мелочь', description:'Добавляет карты 2, 3, 4 и 5.', ranks:['2','3','4','5']}
];
const ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const suits=['♠','♥','♣','♦'];
function score(cards,kings=false,limit=21){
  let total=0,aces=0,soft=false;
  for(const {rank} of cards){
    if(rank==='A'||(kings&&rank==='K')){total++;aces++;}
    else total+=['J','Q','K'].includes(rank)?10:Number(rank);
  }
  if(aces&&total+10<=limit){total+=10;soft=true;}
  return {total,soft};
}
function blackjack(cards,kings=false){return cards.length===2&&score(cards,kings,21).total===21;}
function createGame(random=Math.random){
  const has=id=>state.items.includes(id);
  const limit=()=>has('limit')?23:21;
  const playerScore=cards=>score(cards,has('kings'),limit());
  const state={index:0,wallet:100,dealerBalance:0,items:[],cards:[],shoe:[],hands:[],dealer:[],
    active:0,bet:0,phase:'ready',message:'',shieldUsed:false,shieldArmed:false,lastRound:null,lossReason:'',leverUsed:false,defeatAfterLever:false,offers:[],purchases:new Set(),crushed:0};
  const station=()=>STATIONS[state.index];
  function clampBet(){state.bet=Math.max(station().minimum,Math.min(state.bet,state.wallet));}
  function shuffle(array){
    for(let i=array.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[array[i],array[j]]=[array[j],array[i]];}
    return array;
  }
  function shoe(){return shuffle([...suits.flatMap(suit=>ranks.map(rank=>({rank,suit}))),...state.cards]);}
  function start(){
    const {ante,dealerGold,minimum}=station();
    state.wallet-=ante;state.dealerBalance=dealerGold+ante;state.bet=minimum;
    state.dealer=[];state.hands=[];state.active=0;state.phase='ready';
    state.shieldUsed=false;state.shieldArmed=false;state.lastRound=null;state.lossReason='';state.leverUsed=false;state.defeatAfterLever=false;state.shoe=shoe();clampBet();
    state.message='Взнос '+ante+' перешёл дилеру. Сделай ставку или потяни рычаг.';
  }
  function draw(){
    if(!state.shoe.length)state.shoe=shoe();
    return state.shoe.pop();
  }
  function hand(cards,wager,risk,split=false){return {cards,wager,risk,split,result:''};}
  function getCurrent(){return state.hands[state.active];}
  function changeBet(direction){if(canBet()){state.bet+=direction*station().step;clampBet();}}
  function canBet(){return ['ready','resolved'].includes(state.phase)&&state.wallet>=station().minimum&&state.dealerBalance>0;}
  function available(){return state.wallet-state.hands.reduce((sum,h)=>sum+h.risk,0);}
  function deal(){
    if(!canBet()||state.bet>state.wallet)return;
    if(state.shoe.length<32)state.shoe=shoe();
    const p1=draw(),d1=draw(),p2=draw(),d2=draw();
    state.lastRound=null;state.hands=[hand([p1,p2],state.bet,state.bet)];state.dealer=[d1,d2];state.active=0;state.phase='playing';
    if(blackjack(state.dealer)||blackjack(getCurrent().cards,has('kings'))){resolve();return;}
    state.message='Твой ход. Можно добрать карту или остановиться.';
  }
  function canDouble(){const h=getCurrent();return state.phase==='playing'&&h.cards.length===2&&available()>=h.wager;}
  function canSplit(){
    const h=getCurrent();
    return state.phase==='playing'&&state.hands.length===1&&h.cards.length===2&&h.cards[0].rank===h.cards[1].rank&&(has('split')||available()>=h.wager);
  }
  function advance(){
    if(state.active+1<state.hands.length){state.active++;state.message='Теперь вторая рука.';return;}
    resolve();
  }
  function hit(){if(state.phase==='playing'){getCurrent().cards.push(draw());if(playerScore(getCurrent().cards).total>=limit())advance();else state.message='Твой ход.';}}
  function stand(){if(state.phase==='playing')advance();}
  function double(){
    if(!canDouble())return;
    const h=getCurrent();h.risk+=h.wager;h.wager*=2;h.cards.push(draw());advance();
  }
  function split(){
    if(!canSplit())return;
    const h=getCurrent(),free=has('split'),wager=h.wager;
    state.hands=[hand([h.cards[0],draw()],wager,h.risk,true),hand([h.cards[1],draw()],wager,free?0:wager,true)];
    state.message='Сплит. Сначала сыграй первую руку.';
  }
  function resolve(){
    const dealerNatural=blackjack(state.dealer);
    const allBust=state.hands.every(h=>playerScore(h.cards).total>limit());
    const allNatural=state.hands.every(h=>!h.split&&blackjack(h.cards,has('kings')));
    if(!dealerNatural&&!allBust&&!allNatural){
      while(score(state.dealer).total<17)state.dealer.push(draw());
    }
    const dealerTotal=score(state.dealer).total;
    const before={player:state.wallet,dealer:state.dealerBalance};
    const wins=[];
    let lost=0;
    for(const h of state.hands){
      const total=playerScore(h.cards).total,natural=!h.split&&blackjack(h.cards,has('kings'));
      if(total>limit()||(dealerNatural&&!natural)){
        h.result=total>limit()?'Перебор':'Блэкджек дилера';
      }else if(!dealerNatural&&(natural||dealerTotal>21||total>dealerTotal)){
        const multiplier=natural?(has('natural')?2:1.5):(has('bonus')?1.5:1);
        wins.push({hand:h,amount:Math.floor(h.wager*multiplier),label:natural?'Блэкджек':'Победа'});
        continue;
      }else if((natural&&dealerNatural)||total===dealerTotal){
        h.result='Ничья';continue;
      }else h.result='Проигрыш';
      if(state.shieldArmed&&h.risk>0){
        state.shieldArmed=false;state.shieldUsed=true;h.result+=' · ставку защитил щит';
      }else lost+=h.risk;
    }
    let paidOut=0;
    for(const win of wins){
      const payout=Math.min(before.dealer+lost-paidOut,win.amount);
      paidOut+=payout;win.hand.result=win.label+' +'+payout;
    }
    const net=paidOut-lost;
    state.wallet+=net;state.dealerBalance-=net;
    state.lastRound={before,net};
    const bankrupt=state.wallet<station().minimum;
    state.phase=bankrupt?'lost':'resolved';
    if(bankrupt)state.lossReason='Минимальная ставка на этом уровне — '+station().minimum+'. Твой баланс — '+state.wallet+'.';
    clampBet();
    state.message=state.hands.map(h=>h.result).join(' / ')+'.'+(bankrupt?'':' '+(state.dealerBalance===0?'У дилера закончилось золото. Потяни рычаг.':'Можно раздать снова.'));
  }
  function toggleShield(){
    if(has('shield')&&!state.shieldUsed&&['ready','resolved','playing'].includes(state.phase))state.shieldArmed=!state.shieldArmed;
  }
  function leverEndsRun(){
    return state.phase==='lost'||(state.wallet<nextEntryCost(state.index));
  }
  function beginLever(){
    const bankrupted=state.phase==='lost'&&!state.leverUsed;
    if(!['ready','resolved'].includes(state.phase)&&!bankrupted)return false;
    state.defeatAfterLever=bankrupted;
    state.leverUsed=true;state.crushed=state.dealerBalance;state.phase='crushing';return true;
  }
  function finishLever(){
    state.dealerBalance=0;state.purchases=new Set();
    if(state.defeatAfterLever){state.phase='lost';return;}
    if(state.index===STATIONS.length-1){state.phase='won';return;}
    const checkout=nextEntryCost(state.index);
    if(state.wallet<checkout){state.phase='lost';state.lossReason='Взнос и минимальная ставка на следующей станции стоят '+checkout+'.';return;}
    const unowned=items.filter(item=>!has(item.id));
    const selected=state.index===0?unowned.slice(0,3):shuffle(unowned).slice(0,3);
    const base=station().accessoryBasePrice;
    const tierStep=Math.max(2,Math.round(base*.08));
    const spread=Math.max(1,Math.round(base*.035));
    const accessories=selected.map(item=>{
      const variation=Math.floor(random()*(spread*2+1))-spread;
      return {...item,price:base+item.priceTier*tierStep+variation};
    });
    const cheapestFirst=[...accessories].sort((a,b)=>a.price-b.price||a.priceTier-b.priceTier);
    for(let i=1;i<cheapestFirst.length;i++){
      cheapestFirst[i].price=Math.max(cheapestFirst[i].price,cheapestFirst[i-1].price+1);
    }
    const pairCost=cheapestFirst.slice(0,2).reduce((total,offer)=>total+offer.price,0);
    // Keep an affordable pair after a full clear, even when the remaining offers are both strong.
    const discount=Math.max(0,Math.ceil((pairCost-2*base)/2));
    for(const offer of accessories)offer.price-=discount;
    state.offers=[...accessories,{...packs[state.index%packs.length],price:Math.ceil(base*.55)}];
    state.phase='shop';
  }
  function canBuy(offer){
    return state.phase==='shop'&&!state.purchases.has(offer.id)&&state.wallet-offer.price>=nextEntryCost(state.index)&&(offer.ranks||state.items.length<4);
  }
  function buy(id){
    const offer=state.offers.find(candidate=>candidate.id===id);
    if(!offer||!canBuy(offer))return;
    state.wallet-=offer.price;state.purchases.add(id);
    if(offer.ranks)state.cards.push(...offer.ranks.map((rank,i)=>({rank,suit:suits[i]})));else state.items.push(id);
  }
  function discard(id){
    if(state.phase==='shop')state.items=state.items.filter(item=>item!==id);
  }
  function next(){if(state.phase==='shop'){state.index++;start();}}
  start();
  return {state,has,playerScore,getCurrent,canBet,changeBet,deal,canDouble,canSplit,hit,stand,double,split,toggleShield,leverEndsRun,beginLever,finishLever,canBuy,buy,discard,next};
}
