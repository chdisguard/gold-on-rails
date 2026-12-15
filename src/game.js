

const $=id=>document.getElementById(id);
const gameRoot=$('game'), host=$('scene');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0xaaaaaa);
scene.fog=new THREE.Fog(0xaaaaaa,13,26);
const camera=new THREE.PerspectiveCamera(54,1,.05,30);
camera.position.set(0,2.32,3.8);camera.rotation.order='YXZ';
const ink=0x171717;
const selectable=[];
const shadowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d');const fade=ctx.createRadialGradient(32,32,1,32,32,32);fade.addColorStop(0,'rgba(0,0,0,.7)');fade.addColorStop(.55,'rgba(0,0,0,.48)');fade.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);})();
function group(parent,x=0,y=0,z=0){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;}
function block(parent,geo,x,y,z,color,outline=true){
  const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color,flatShading:true}));
  m.position.set(x,y,z);parent.add(m);
  if(outline){const edge=new THREE.LineSegments(new THREE.EdgesGeometry(geo,27),new THREE.LineBasicMaterial({color:ink}));m.add(edge);}
  return m;
}
function box(parent,x,y,z,w,h,d,color,outline=true){return block(parent,new THREE.BoxGeometry(w,h,d),x,y,z,color,outline);}
function oval(parent,x,y,z,rx,ry,rz,color,detail=2){
  const m=block(parent,new THREE.IcosahedronGeometry(1,detail),x,y,z,color,false);m.scale.set(rx,ry,rz);return m;
}
function line(parent,points,color=ink){
  const geo=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p)));
  const m=new THREE.Line(geo,new THREE.LineBasicMaterial({color}));parent.add(m);return m;
}
function bar(parent,from,to,r1,r2,color,segments=8){
  const a=new THREE.Vector3(...from),b=new THREE.Vector3(...to),mid=a.clone().add(b).multiplyScalar(.5);
  const m=block(parent,new THREE.CylinderGeometry(r2,r1,a.distanceTo(b),segments),mid.x,mid.y,mid.z,color);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.sub(a).normalize());return m;
}
function shadow(x,z,rx,rz){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(rx*2,rz*2),new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,opacity:.7,depthWrite:false}));
  m.position.set(x,.012,z);m.rotation.x=-Math.PI/2;scene.add(m);
}
function decal(parent,x,y,z,w,h,text,options={}){
  const c=document.createElement('canvas');c.width=Math.max(128,Math.round(w*350));c.height=Math.max(85,Math.round(h*350));
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map,side:THREE.FrontSide}));
  m.position.set(x,y,z);parent.add(m);
  if(options.flat)m.rotation.x=-Math.PI/2;
  if(options.action){m.userData.action=options.action;selectable.push(m);}
  m.userData.paint=(value,style={})=>{
    const ctx=c.getContext('2d'),W=c.width,H=c.height,faint=style.disabled;
    ctx.fillStyle=faint?'#8a8a8a':options.inverse?'#222':'#f0f0f0';ctx.fillRect(0,0,W,H);
    ctx.strokeStyle=options.inverse?'#e7e7e7':'#1c1c1c';ctx.lineWidth=Math.min(W,H)*.045;ctx.strokeRect(ctx.lineWidth/2,ctx.lineWidth/2,W-ctx.lineWidth,H-ctx.lineWidth);
    ctx.strokeStyle=options.inverse?'#9c9c9c':'#666';ctx.lineWidth=Math.min(W,H)*.012;
    ctx.beginPath();ctx.moveTo(W*.035,H*.85);ctx.lineTo(W*.97,H*.86);ctx.stroke();
    ctx.fillStyle=options.inverse?'#fafafa':'#151515';ctx.textAlign='center';ctx.textBaseline='middle';
    const words=String(value).split('\n'),size=Math.min(H/(words.length===1?2.08:words.length*1.32),W*.87/Math.max(...words.map(s=>s.length*.62),1));
    ctx.font='900 '+Math.max(14,size)+'px Consolas, monospace';
    words.forEach((s,i)=>ctx.fillText(s,W/2,H*.49+(i-(words.length-1)/2)*size*1.02,W*.92));
    m.userData.enabled=!faint;map.needsUpdate=true;
  };
  m.userData.paint(text);return m;
}
function room(){
  scene.add(new THREE.HemisphereLight(0xffffff,0x575757,2.06));
  const key=new THREE.DirectionalLight(0xffffff,2.15);key.position.set(-4,8,2);scene.add(key);
  const fill=new THREE.DirectionalLight(0xbcbcbc,.55);fill.position.set(5,4,-5);scene.add(fill);
  box(scene,0,-.12,0,14,.22,18,0x747474,false);
  for(let z=-8.55;z<9;z+=.55){
    line(scene,[[-7,.002,z],[7,.002,z]],0x505050);
    for(let i=0;i<5;i++){
      const x=-6.5+i*3+Math.sin(z*12.7+i*2.7)*.8;
      line(scene,[[x,.003,z],[x,.003,z+.55]],0x646464);
    }
  }
  for(const [x,z,w,d] of [[0,-9,14,.26],[0,9,14,.26],[-7,0,.26,18],[7,0,.26,18]]){
    box(scene,x,2.7,z,w,5.4,d,0xb6b6b6,false);
    box(scene,x,1.13,z,w+.1,.13,d+.1,0x414141);
    box(scene,x,.12,z,w+.13,.23,d+.13,0x4a4a4a);
  }
  for(let x=-6.5;x<7;x+=1.17){line(scene,[[x,1.21,-8.86],[x,5.4,-8.86]],0x969696);}
  for(let z=-8;z<9;z+=1.2)for(const x of [-6.86,6.86])line(scene,[[x,1.21,z],[x,5.4,z]],0x969696);
  box(scene,0,5.45,0,14,.15,18,0x777777,false);
  for(const z of [-6,-2,2,6])box(scene,0,5.11,z,14,.33,.31,0x555555);
  for(const x of [-3.6,0,3.6]){
    box(scene,x,2.86,-8.73,2.38,1.87,.14,0x414141);
    box(scene,x,2.86,-8.64,2.16,1.63,.045,0xe3e3e3);
    box(scene,x,2.86,-8.60,.045,1.64,.045,0x676767);
    box(scene,x,2.86,-8.60,2.16,.045,.045,0x676767);
    for(let i=0;i<5;i++)line(scene,[[x-1.02+i*.38,2.34,-8.568],[x-.58+i*.38,3.36,-8.568]],0xbcbcbc);
  }
  for(const z of [-4,3]){
    bar(scene,[0,5.2,z],[0,4.15,z],.024,.024,0x373737);
    block(scene,new THREE.CylinderGeometry(.13,.41,.25,12),0,4.1,z,0x353535).rotation.y=.12;
    oval(scene,0,3.99,z,.31,.045,.31,0xeaeaea);
  }
}
room();
shadow(0,-.15,3.3,1.95);
const table=group(scene,0,0,-.25);
box(table,0,.75,0,4.2,.22,3.08,0x4b4b4b);
box(table,0,.90,0,4.45,.15,3.30,0xcccccc);
box(table,0,.986,0,4.17,.029,3.04,0x777777);
for(const x of [-1.83,1.83])for(const z of [-1.23,1.23])box(table,x,.37,z,.19,.74,.19,0x5a5a5a);
for(const z of [-1.53,1.53])line(table,[[-2.08,1.004,z],[2.08,1.004,z]],0xf8f8f8);
for(const x of [-2.08,2.08])line(table,[[x,1.004,1.53],[x,1.004,-1.53]],0xf8f8f8);
shadow(0,-2.36,1.0,.76);
function patch(parent,points,color){
  const shape=new THREE.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
  const m=new THREE.Mesh(new THREE.ShapeGeometry(shape),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));parent.add(m);return m;
}


const dealerSprite=new THREE.Mesh(
  new THREE.PlaneGeometry(1,1),
  new THREE.MeshBasicMaterial({transparent:true,alphaTest:.16})
);
dealerSprite.rotation.x=-.105;
dealerSprite.visible=false;
scene.add(dealerSprite);
const portraitLoader=new THREE.TextureLoader();
const portraits=DEALER_LEVELS.map(portrait=>{
  const texture=portraitLoader.load(portrait.texture,()=>animate(),undefined,()=>{
    showSceneError('Не удалось загрузить спрайт дилера.');
  });
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  return {...portrait,texture};
});
let dealerLevel=-1;
function setDealer(level){
  if(dealerLevel===level)return;
  const portrait=portraits[level];
  dealerLevel=level;
  dealerSprite.visible=true;
  dealerSprite.material.map=portrait.texture;
  dealerSprite.material.needsUpdate=true;
  dealerSprite.scale.set(portrait.width,portrait.height,1);
  dealerSprite.position.set(0,portrait.base+portrait.height*.5,-1.94);
  dealerSprite.userData.name=portrait.name;
  $('scene').dataset.dealer=portrait.name;
}


const tracks=group(scene,4.87,0,0);
for(let z=-8.3;z<8.75;z+=.52){
  const tie=box(tracks,0,.065,z,2.1,.12,.19,0x434343);tie.rotation.y=.035*Math.cos(z*11);
}
for(const x of [-.68,.68]){
  box(tracks,x,.15,0,.085,.14,17.55,0x888888);
  box(tracks,x,.22,0,.155,.040,17.55,0xc0c0c0);
}
const railShade=group(scene,4.87,.045,0);
function makeBag(parent,x,z){
  const g=group(parent,x,.12,z);
  const sack=block(g,new THREE.LatheGeometry([
    new THREE.Vector2(.03,0),new THREE.Vector2(.19,.035),new THREE.Vector2(.235,.15),new THREE.Vector2(.214,.28),new THREE.Vector2(.11,.40),new THREE.Vector2(.072,.435),new THREE.Vector2(.13,.5),new THREE.Vector2(.085,.51)
  ],12),0,0,0,0xd7d7d7);
  sack.rotation.y=.12;
  bar(g,[0,.423,0],[0,.457,0],.084,.083,0x333333);
  line(g,[[-.17,.085,.121],[-.18,.18,.14],[-.13,.32,.104],[-.067,.4,.06]],0x787878);
  return g;
}
const railBags=Array.from({length:18},(_,i)=>{
  const x=(i%2?.28:-.24)+Math.sin(i*9.4)*.11;
  return makeBag(railShade,x,1.44+Math.floor(i/2)*.235+(i%2)*.11);
});
const tram=group(tracks,0,.16,-2.36);
shadow(4.87,-2.34,1.3,1.53);
for(const x of [-.66,.66])for(const z of [-.81,.81]){
  const wheel=block(tram,new THREE.CylinderGeometry(.24,.24,.14,12),x,.22,z,0x2d2d2d);wheel.rotation.z=Math.PI/2;
  const hub=block(tram,new THREE.CylinderGeometry(.103,.103,.155,12),x,.22,z,0xa0a0a0);hub.rotation.z=Math.PI/2;
}
box(tram,0,.47,0,1.48,.20,2.58,0x383838);
box(tram,0,.99,0,1.49,.95,2.48,0xbfbfbf);
box(tram,0,1.50,0,1.65,.18,2.72,0x4b4b4b);
box(tram,0,1.64,0,1.45,.17,2.34,0xe1e1e1);
box(tram,0,1.77,-.05,1.09,.12,1.69,0xbcbcbc);
for(const x of [-.754,.754]){
  for(const z of [-.86,-.4,.06,.52]){
    box(tram,x,1.21,z,.028,.35,.30,0x282828);
    box(tram,x*1.024,1.23,z,.012,.24,.21,0x878787);
    line(tram,[[x*1.039,1.12,z-.089],[x*1.039,1.34,z+.044]],0xd7d7d7);
  }
  box(tram,x,.92,.966,.027,.75,.32,0x767676);
  box(tram,x*1.02,.985,.966,.018,.56,.05,0xbebebe);
  box(tram,x,.73,-.17,.026,.065,1.66,0x404040);
}
for(const x of [-.36,0,.36]){
  box(tram,x,1.21,1.253,.29,.35,.036,0x292929);
  box(tram,x,1.23,1.276,.19,.25,.016,0x9a9a9a);
}
oval(tram,0,.77,1.27,.14,.12,.075,0xededed);
line(tram,[[-.67,.66,1.25],[0,.60,1.28],[.67,.66,1.25]],0x242424);
const lever=group(scene,2.95,0,2.28);lever.rotation.y=-1.05;
shadow(2.95,2.28,.53,.44);
box(lever,0,.10,0,.62,.19,.58,0x555555);
box(lever,0,.46,0,.27,.68,.23,0x777777);
box(lever,0,.79,0,.32,.11,.26,0x444444);
const handle=group(lever,0,.80,0);
const arm=bar(handle,[0,0,0],[.18,.51,.04],.046,.038,0xa7a7a7);
const grip=oval(handle,.18,.51,.04,.108,.107,.116,0x262626);
const leverHit=box(lever,.08,1.04,.002,.45,.60,.34,0xffffff,false);
leverHit.material.visible=false;leverHit.userData.action='lever';selectable.push(leverHit);
const shelf=group(scene,-5.00,0,2.54);shelf.rotation.y=Math.PI/2;
shadow(-5,2.54,1.02,1.57);
box(shelf,0,1.03,-.33,3.54,2.01,.14,0x4a4a4a);
for(const x of [-1.76,1.76])box(shelf,x,1.0,0,.14,2,.75,0x737373);
for(const y of [.53,1.22,2.02])box(shelf,0,y,0,3.58,.12,.78,0xb5b5b5);
const shelfSlots=Array.from({length:4},(_,i)=>{
  const x=-1.28+i*.855;
  box(shelf,x,.608,.025,.66,.067,.51,0x858585);
  const target=box(shelf,x,.88,0,.62,.49,.42,0xffffff,false);
  target.material.visible=false;target.userData.context='slot'+i;selectable.push(target);
  const token=group(shelf,x,.65,0);
  return {token,target};
});
const deck=group(shelf,0,1.30,0);
for(let i=0;i<8;i++){
  const card=box(deck,0,i*.015,0,.43,.014,.57,i===7?0x353535:0xdddddd);
  card.rotation.y=Math.sin(i*12)*.032;
}
const deckHit=box(deck,0,.085,0,.49,.21,.65,0xffffff,false);
deckHit.material.visible=false;deckHit.userData.context='deck';selectable.push(deckHit);
const wagonHit=box(tram,0,1.0,0,1.63,1.61,2.57,0xffffff,false);
wagonHit.material.visible=false;wagonHit.userData.context='tram';selectable.push(wagonHit);
railBags.forEach(bag=>{
  const target=box(bag,0,.25,0,.48,.53,.49,0xffffff,false);
  target.material.visible=false;target.userData.context='dealerBags';selectable.push(target);
});
dealerSprite.userData.context='dealer';selectable.push(dealerSprite);
function shelfToken(parent,item){
  const t=group(parent,0,.04,0);
  if(item.id==='shield'){
    const plate=patch(t,[[-.18,.43],[.18,.43],[.16,.19],[0,0],[-.16,.19]],0x303030);plate.position.z=.06;
    patch(t,[[-.14,.39],[.14,.39],[.12,.20],[0,.06],[-.12,.20]],0xc9c9c9).position.z=.065;
    line(t,[[0,.11,.07],[0,.36,.07]],0x535353);
  }else if(item.id==='limit'||item.id==='split'){
    for(let i=0;i<2;i++){
      const c=box(t,(i-.5)*.11,.195,i*.04,.23,.33,.045,i?0xd4d4d4:0x9c9c9c);c.rotation.z=(i-.5)*.42;
    }
  }else{
    block(t,new THREE.CylinderGeometry(.17,.18,.068,10),0,.065,0,0x8e8e8e);
    const m=block(t,new THREE.CylinderGeometry(.13,.13,.06,8),0,.25,.05,0xd6d6d6);m.rotation.x=Math.PI/2;
    decal(t,0,.25,.086,.167,.16,item.icon);
  }
}
function disposeGroup(group){
  for(const child of [...group.children]){
    group.remove(child);child.traverse(node=>{node.geometry?.dispose();if(node.material){node.material.map?.dispose();node.material.dispose();}});
  }
}

const reserveTray=group(scene,3.35,0,4.14);
box(reserveTray,0,.17,0,.97,.29,.88,0x646464);
for(const x of [-.47,.47])box(reserveTray,x,.36,0,.075,.22,.88,0xa0a0a0);
for(const z of [-.42,.42])box(reserveTray,0,.36,z,.92,.22,.075,0xa0a0a0);
const trayHit=box(reserveTray,0,.37,0,.97,.58,.88,0xffffff,false);
trayHit.material.visible=false;trayHit.userData.context='reserve';selectable.push(trayHit);
const playerBags=Array.from({length:12},(_,i)=>{
  const bag=makeBag(reserveTray,(i%4-1.5)*.212,(Math.floor(i/4)-1)*.242);
  bag.position.y=.30;return bag;
});
const bagFlights=group(scene);

const gameControls=new Map();
function tableControl(id,label,x,z,w=.75){
  box(table,x,1.008,z,w+.023,.025,.303,0x444444);
  const surface=decal(table,x,1.024,z,w,.29,label,{flat:true,action:id});
  gameControls.set(id,{label,surface});return surface;
}
tableControl('minus','−',-1.72,.86,.54);
tableControl('plus','+',-.56,.86,.53);
tableControl('deal','РАЗДАТЬ',.13,.86,.77);
tableControl('hit','КАРТУ',.95,.86,.71);
tableControl('stand','ХВАТИТ',1.72,.86,.71);
tableControl('double','УДВОИТЬ',-1.40,1.23,1.06);
tableControl('split','СПЛИТ',-.21,1.23,1.05);
tableControl('shield','ЩИТ',.97,1.23,1.02);
const betLabel=decal(table,-1.14,1.021,.86,.56,.27,'5',{flat:true,inverse:true});

const tableDeck=group(table,1.69,1.015,-1.04);
const deckLayers=Array.from({length:10},(_,i)=>{
  const card=box(tableDeck,0,i*.015,0,.33,.014,.45,i===9?0x363636:0xd9d9d9);
  card.rotation.y=Math.sin(i*12)*.043;return card;
});
const deckFaces=decal(tableDeck,0,.145,0,.31,.423,'◇',{flat:true,inverse:true});
const tableDeckHit=box(tableDeck,0,.078,0,.365,.17,.48,0xffffff,false);
tableDeckHit.material.visible=false;tableDeckHit.userData.context='tableDeck';tableDeckHit.userData.action='deal';selectable.push(tableDeckHit);
const cardStage=group(table,0,1.001,0);
const names=[-1.10,-.53,.04].map((z,i)=>decal(table,-1.57,1.014,z,.83,.30,['ДИЛЕР','ТЫ','РУКА 2'][i],{flat:true,inverse:true}));
const fields=[-1.10,-.53,.04].map(z=>{
  box(table,.42,1.006,z,3.06,.013,.43,0x646464);
  return decal(table,.42,1.016,z,1.27,.20,'МЕСТО ДЛЯ КАРТ',{flat:true,inverse:true});
});
const views=new Map();
const deckOrigin=new THREE.Vector3(1.69,.179,-1.04);
let cardsUntil=0;
function disposeNode(node){node.parent?.remove(node);node.traverse(part=>{part.geometry?.dispose();part.material?.map?.dispose();part.material?.dispose();});}
function clearCards(){
  for(const view of views.values())disposeNode(view.node);
  views.clear();cardsUntil=0;
}
function makeCardView(card){
  const node=group(cardStage,deckOrigin.x,deckOrigin.y,deckOrigin.z);
  box(node,0,.025,0,.315,.026,.41,0xb6b6b6);
  const front=decal(node,0,.041,0,.305,.395,card.rank+'\n'+card.suit,{flat:true});
  const back=decal(node,0,.041,0,.305,.395,'◇\n◇',{flat:true,inverse:true});
  return {node,front,back,masked:true,queuedReveal:false,slide:null,flip:null};
}
function tweenCard(view,destination,angle,start,fresh){
  const duration=motionReduced?1:fresh?290:200;
  view.slide={begin:start,duration,source:view.node.position.clone(),destination,angle,tilt:view.node.rotation.x,sound:fresh};
  cardsUntil=Math.max(cardsUntil,start+duration);
}
function renderCards(s){
  const playing=s.phase==='playing';
  let placed=0;
  names[0].visible=names[1].visible=focusTable;names[2].visible=focusTable&&s.hands.length>1;
  fields[0].visible=focusTable&&!s.dealer.length;fields[1].visible=focusTable&&!s.hands.length;fields[2].visible=false;
  names[0].userData.paint(s.dealer.length?'ДИЛЕР '+score(playing?s.dealer.slice(0,1):s.dealer).total:'ДИЛЕР');
  names[1].userData.paint(s.hands.length?(s.hands.length>1?'РУКА 1 ':'ТЫ ')+game.playerScore(s.hands[0].cards).total:'ТЫ');
  if(s.hands[1])names[2].userData.paint('РУКА 2 '+game.playerScore(s.hands[1].cards).total);
  const lines=[s.dealer,...s.hands.map(h=>h.cards)];
  const current=new Set(lines.flat());
  for(const [card,view] of views)if(!current.has(card)){disposeNode(view.node);views.delete(card);}
  const now=performance.now(),first=views.size===0&&s.hands.length>0;
  const slots=[];
  lines.forEach((cards,row)=>cards.forEach((card,i)=>{
    const x=(cards.length<=6?-.62:-.89)+i*Math.min(.36,2.24/Math.max(1,cards.length-1)),z=[-1.085,-.52,.045][row];
    slots.push({card,row,i,destination:new THREE.Vector3(x,.104+i*.001,z),angle:.49});
  }));
  if(first)slots.sort((a,b)=>a.i-b.i||b.row-a.row);
  for(const {card,row,i,destination,angle} of slots){
    const masked=row===0&&playing&&i===1;
    let view=views.get(card);
    if(!view){
      view=makeCardView(card);views.set(card,view);
      const begin=now+placed++*(motionReduced?0:95);
      view.node.visible=false;
      tweenCard(view,destination,angle,begin,true);
      view.queuedReveal=!masked;
    }else{
      const previous=view.slide?.destination??view.node.position;
      if(previous.distanceTo(destination)>.02)tweenCard(view,destination,angle,now,false);
      if(!masked&&view.masked&&!view.flip)view.queuedReveal=true;
    }
  }
  const remaining=Math.max(2,Math.min(deckLayers.length,Math.ceil(s.shoe.length/6)));
  deckLayers.forEach((layer,i)=>{layer.visible=i<remaining;});deckFaces.position.y=(remaining-1)*.015+.009;
  updateCards(now);
}
function updateCards(now){
  let active=false;
  for(const view of views.values()){
    const moving=view.slide;
    if(moving){
      const t=clamp((now-moving.begin)/moving.duration,0,1);
      if(now>=moving.begin){
        view.node.visible=true;
        if(moving.sound){moving.sound=false;playSound('slide',.33,.92+Math.random()*.16);}
      }
      const eased=1-(1-t)**3;
      view.node.position.lerpVectors(moving.source,moving.destination,eased);
      if(!motionReduced)view.node.position.y+=Math.sin(t*Math.PI)*.17;
      view.node.rotation.x=moving.tilt+(moving.angle-moving.tilt)*eased;
      if(t===1)view.slide=null;else active=true;
    }
    if(!view.slide&&view.queuedReveal&&!view.flip){
      view.queuedReveal=false;view.flip={begin:now,duration:motionReduced?1:155};
      cardsUntil=Math.max(cardsUntil,now+view.flip.duration);
    }
    if(view.flip){
      const t=clamp((now-view.flip.begin)/view.flip.duration,0,1);
      if(t>=.50&&view.masked){view.masked=false;playSound('flip',.24,1.1);}
      view.node.scale.x=Math.max(.07,Math.abs(Math.cos(t*Math.PI)));
      if(t===1){view.flip=null;view.node.scale.x=1;}else active=true;
    }
    view.front.visible=focusTable&&!view.masked;view.back.visible=!view.front.visible;
  }
  return active;
}

let audioContext=null,muted=false;
const audioBuffers=new Map();
try {muted=localStorage.getItem('rails-muted')==='1';}catch {}
function prepareSound(){
  if(muted)return;
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context)return;
  if(!audioContext)audioContext=new Context();
  if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});
  if(audioBuffers.size)return;
  for(const [name,url] of Object.entries(SOUND_DATA)){
    const encoded=url.slice(url.indexOf(',')+1);
    const bytes=Uint8Array.from(atob(encoded),char=>char.charCodeAt(0));
    audioBuffers.set(name,audioContext.decodeAudioData(bytes.buffer).catch(()=>null));
  }
}
function playSound(name,volume=.55,speed=1){
  if(muted||!audioContext)return;
  audioBuffers.get(name)?.then(buffer=>{
    if(!buffer||muted||audioContext.state!=='running')return;
    const source=audioContext.createBufferSource(),gain=audioContext.createGain();
    source.buffer=buffer;source.playbackRate.value=speed;gain.gain.value=volume;
    source.connect(gain);gain.connect(audioContext.destination);source.start();
  });
}
document.addEventListener('pointerdown',prepareSound,{passive:true});
document.addEventListener('keydown',prepareSound);
function toggleSound(){
  muted=!muted;
  try {localStorage.setItem('rails-muted',muted?'1':'0');}catch {}
  if(!muted)prepareSound();
}

let renderer;
try{
  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
}catch{
  host.innerHTML='<div class="error">Для трёхмерной комнаты нужен WebGL. Открой файл в браузере с включённым аппаратным ускорением.</div>';
}

const tableHit=box(table,0,.92,0,4.46,.17,3.31,0xffffff,false);
tableHit.material.visible=false;
tableHit.userData.action='tableFocus';
selectable.push(tableHit);

let game=createGame(),yaw=0,pitch=-.28,targetYaw=0,targetPitch=-.28,raf=0,previousFrame=0;
const held=new Set(),motionReduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const presets={front:[0,-.28],rail:[-1.20,-.26]};
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const roomPosition=new THREE.Vector3(0,2.32,3.8);
const tablePosition=new THREE.Vector3(0,4.62,.73);
let focusTable=false,returnYaw=0,returnPitch=-.28;
function setTableFocus(on,{restore=true}={}){
  if(focusTable===on)return;
  focusTable=on;
  gameRoot.classList.toggle('table-mode',on);
  $('aim').hidden=on;
  $('backArrow').hidden=!on;
  $('touchTable').hidden=!on;
  if(on){
    releasePointer();
    held.clear();
    returnYaw=targetYaw;returnPitch=targetPitch;
    targetYaw=Math.round(yaw/(2*Math.PI))*Math.PI*2;
    targetPitch=-1.34;
  }else{
    targetYaw=restore?returnYaw:Math.round(yaw/(2*Math.PI))*Math.PI*2;
    targetPitch=restore?returnPitch:-.28;
  }
  syncTableLabels();
  animate();
}
function look(name){
  if(focusTable)setTableFocus(false,{restore:false});
  const [a,b]=presets[name];
  targetYaw=a+Math.round((yaw-a)/(2*Math.PI))*Math.PI*2;targetPitch=b;
  animate();
}
function resize(){
  if(!renderer)return;
  const w=host.clientWidth,h=host.clientHeight;
  const narrow=w/h<1;
  camera.aspect=w/Math.max(1,h);
  // Preserve enough horizontal field of view to see the physical tabletop on a phone.
  camera.fov=Math.max(54,2*Math.atan(Math.tan(narrow?.60:.71)/camera.aspect)*180/Math.PI);
  camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(narrow?1.35:1.7,devicePixelRatio));renderer.setSize(w,h,false);animate();
}
function animate(){if(!raf&&renderer)raf=requestAnimationFrame(frame);}
function frame(now){
  const dt=previousFrame?Math.min(.035,(now-previousFrame)/1000):.016;previousFrame=now;raf=0;
  if(held.has('ArrowLeft')||held.has('KeyA'))targetYaw+=dt*1.7;
  if(held.has('ArrowRight')||held.has('KeyD'))targetYaw-=dt*1.7;
  if(held.has('ArrowUp')||held.has('KeyW'))targetPitch=clamp(targetPitch+dt*1.15,-1.12,.86);
  if(held.has('ArrowDown')||held.has('KeyS'))targetPitch=clamp(targetPitch-dt*1.15,-1.12,.86);
  const cardMoving=updateCards(now);
  updateRound(now,cardMoving);
  if(wasCardsMoving&&!cardMoving&&!outcome)renderControls();
  wasCardsMoving=cardMoving;
  const pressing=held.size>0,blend=drag?.moved||motionReduced?1:Math.min(1,dt*(outcome?13:14));
  yaw+=(targetYaw-yaw)*blend;pitch+=(targetPitch-pitch)*blend;camera.rotation.set(pitch,yaw,0,'YXZ');
  const railCut=outcome&&(outcome.phase==='pan'||outcome.phase==='transfer');
  const destination=fate?.phase==='rolling'?slowTrainPosition:railCut?railCamera:focusTable?tablePosition:roomPosition;
  camera.position.lerp(destination,blend);
  if(trainStart!==null)updateTrain(now);
  renderer.render(scene,camera);
  drawFate(now,dt);updateAim();
  const fateMoving=fate&&(trainStart!==null||now-fate.appeared<1600||fate.pull.lengthSq()>.1);
  if(pressing||cardMoving||outcome||fateMoving||trainStart!==null||Math.abs(targetYaw-yaw)+Math.abs(targetPitch-pitch)+camera.position.distanceTo(destination)>.001)animate();else previousFrame=0;
}

const ray=new THREE.Raycaster(), cursor=new THREE.Vector2();
function visibleInRoom(object){
  for(let parent=object;parent;parent=parent.parent)if(!parent.visible)return false;
  return true;
}
function targetAt(event=null){
  if(event){
    const rect=host.getBoundingClientRect();
    cursor.set(2*(event.clientX-rect.left)/rect.width-1,1-2*(event.clientY-rect.top)/rect.height);
  }else cursor.set(0,0);
  ray.setFromCamera(cursor,camera);
  for(const {object} of ray.intersectObjects(selectable,false)){
    if(!visibleInRoom(object))continue;
    const {action,context}=object.userData;
    if(focusTable){
      if(gameControls.has(action))return {action};
      continue;
    }
    if(context==='tableDeck')return {title:'Колода на столе',detail:game.state.shoe.length+' карт в колоде',action:'tableFocus'};
    if(action==='tableFocus')return {title:'Стол',detail:'',action};
    if(action==='lever')return {title:'Рычаг',detail:'',action};
    const s=game.state;
    if(context==='tram')return {title:'Вагонетка',detail:''};
    if(context==='dealer')return {title:'Дилер',detail:STATIONS[s.index].name};
    if(context==='reserve')return {title:'Твой баланс',detail:String(s.wallet)};
    if(context==='deck')return {title:'Колода',detail:(52+s.cards.length)+' карт'};
    if(context==='dealerBags')return {title:'Баланс дилера',detail:String(s.dealerBalance)};
    if(context?.startsWith('slot')){
      const item=items.find(item=>item.id===s.items[Number(context.slice(4))]);
      if(item)return {title:item.name,detail:item.description};
    }
  }
  return null;
}
function updateAim(){
  if(outcome||fate||focusTable||!$('overlay').hidden)return;
  const target=targetAt();
  $('aim').classList.toggle('active',Boolean(target?.action&&can(target.action)));
  $('aimInfo').hidden=!target;
  if(!target)return;
  if($('aimTitle').textContent!==target.title)$('aimTitle').textContent=target.title;
  if($('aimDetail').textContent!==target.detail)$('aimDetail').textContent=target.detail;
}
function syncTableLabels(){
  for(const {surface} of gameControls.values())surface.visible=focusTable;
  betLabel.visible=focusTable;
  renderCards(game.state);
}
let wasPointerLocked=false,gameReleasedPointer=false,pointerMenuOpenedAt=-Infinity;
function releasePointer(){
  if(document.pointerLockElement===host){gameReleasedPointer=true;document.exitPointerLock();}
}
document.addEventListener('pointerlockchange',()=>{
  if(document.pointerLockElement===host){wasPointerLocked=true;gameReleasedPointer=false;return;}
  if(!wasPointerLocked)return;
  wasPointerLocked=false;
  const released=gameReleasedPointer;gameReleasedPointer=false;
  if(!released&&!focusTable&&canOpenMenu()&&$('menuOverlay').hidden){
    pointerMenuOpenedAt=performance.now();openMenu();
  }
});
let mouseLook=false;
function requestLook(){
  mouseLook=true;
  if(document.pointerLockElement||!host.requestPointerLock)return;
  try {host.requestPointerLock()?.catch(()=>{});}catch { /* Mouse movement remains available without pointer lock. */ }
}
let drag=null;
function rotate(dx,dy,gain){

  targetYaw+=dx*gain;targetPitch=clamp(targetPitch+dy*gain,-1.47,1.30);animate();
}
host.addEventListener('pointerdown',event=>{
  if(!event.isPrimary||event.button!==0||!renderer||outcome||fate)return;
  if(document.pointerLockElement===host)return;
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};host.setPointerCapture(event.pointerId);
});
host.addEventListener('pointermove',event=>{
  if(!renderer||!drag||drag.id!==event.pointerId||outcome||fate||document.pointerLockElement===host)return;
  const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)<(event.pointerType==='touch'?8:4))return;
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,moved:true};
  if(focusTable)return;
  host.classList.add('drag');
  rotate(dx,dy,event.pointerType==='touch'?.006:.0048);
});
document.addEventListener('mousemove',event=>{
  if(outcome||focusTable||!$('overlay').hidden)return;
  if(document.pointerLockElement===host)rotate(-event.movementX,-event.movementY,.0026);
  else if(mouseLook&&!drag&&host.contains(event.target)&&Math.hypot(event.movementX,event.movementY)<150){
    rotate(-event.movementX,-event.movementY,.0036);
  }
});
function endDrag(event,click){
  if(!drag||drag.id!==event.pointerId)return;
  const wasMoving=drag.moved;drag=null;host.classList.remove('drag');
  if(!click||wasMoving)return;
  const directTouch=event.pointerType==='touch';
  const target=targetAt(focusTable||directTouch?event:null)||(!focusTable&&directTouch?targetAt():null);
  if(target?.action&&can(target.action)){perform(target.action);return;}
  if(!focusTable&&event.pointerType==='mouse')requestLook();
}
host.addEventListener('pointerup',event=>endDrag(event,true));
host.addEventListener('pointercancel',event=>endDrag(event,false));
host.addEventListener('lostpointercapture',event=>endDrag(event,false));
host.addEventListener('click',()=>{
  if(document.pointerLockElement!==host||focusTable||fate)return;
  const target=targetAt();
  if(target?.action&&can(target.action))perform(target.action);
});
$('backArrow').onclick=()=>setTableFocus(false);
const keys=new Set(['ArrowLeft','ArrowUp','ArrowRight','ArrowDown','KeyA','KeyW','KeyS','KeyD']);
document.addEventListener('keydown',event=>{
  if(!event.repeat&&event.key==='Escape'){
    event.preventDefault();
    if(performance.now()-pointerMenuOpenedAt<180)return;
    if(!$('menuOverlay').hidden)closeMenu();else if(canOpenMenu())openMenu();
    return;
  }
  if(!$('menuOverlay').hidden){if(event.key==='Tab')trapFocus(event,$('rulesMenu'));return;}
  if(!$('overlay').hidden){if(event.key==='Tab')trapFocus(event);return;}
  if(outcome)return;
  if(fate){
    if(fate.phase==='waiting'&&fate.ready&&['KeyE','Enter','Space'].includes(event.code)&&!event.repeat)perform('lever');
    event.preventDefault();return;
  }
  if(event.altKey||event.ctrlKey||event.metaKey)return;
  if(event.code==='KeyM'&&!event.repeat){toggleSound();return;}
  if(!focusTable&&event.code==='KeyE'&&!event.repeat){
    const target=targetAt();
    if(target?.action&&can(target.action)){event.preventDefault();perform(target.action);}
    return;
  }
  if(!keys.has(event.code)||focusTable)return;
  event.preventDefault();held.add(event.code);animate();
});
document.addEventListener('keyup',event=>held.delete(event.code));
window.addEventListener('blur',()=>held.clear());

const railCamera=new THREE.Vector3(.68,3.8,5.45);
const positions={
  player:new THREE.Vector3(3.35,.67,4.14),
  dealer:new THREE.Vector3(5.04,.39,2.77)
};
let outcome=null,wasCardsMoving=false;
function quantities(){
  return {player:game.state.wallet,dealer:game.state.dealerBalance};
}
function showPiles(totals){
  const total=totals.player+totals.dealer;
  for(const [bags,count] of [[playerBags,totals.player],[railBags,totals.dealer]]){
    const unit=Math.max(1,Math.ceil(total/bags.length));
    bags.forEach((bag,i)=>{
      const part=clamp((count-i*unit)/unit,0,1);
      bag.visible=part>0;bag.scale.setScalar(.38+.24*Math.sqrt(part));
    });
  }
}
function beginRound(result){
  releasePointer();
  held.clear();
  outcome={result,flights:[],display:{...result.before},phase:'cards',since:performance.now()};
  gameRoot.classList.add('round-mode');
  showPiles(outcome.display);
}
function displayResult(record){
  const {result,display}=record;
  $('roundTitle').textContent=result.net>0?'Ты выиграл '+result.net:result.net<0?'Дилер выиграл '+(-result.net):'Балансы прежние';
  $('roundTransfers').textContent=result.net>0?'От дилера к тебе':result.net<0?'От тебя к дилеру':'';
  $('roundLedger').textContent='Ты '+display.player+' · Дилер '+display.dealer;
  $('roundDisplay').hidden=false;
}
function buildFlights(record){
  const net=record.result.net;
  if(!net)return;
  const from=net>0?'dealer':'player',to=net>0?'player':'dealer';
  const amount=Math.abs(net),tokens=Math.min(5,Math.ceil(amount/7));
  for(let i=0;i<tokens;i++){
    const count=Math.floor(amount*(i+1)/tokens)-Math.floor(amount*i/tokens);
    const bag=makeBag(bagFlights,0,0);
    bag.visible=false;bag.scale.setScalar(.75);
    const a=positions[from].clone(),b=positions[to].clone();
    a.z+=(i-(tokens-1)/2)*.13;b.z+=(i-(tokens-1)/2)*.15;
    record.flights.push({from,to,a,b,bag,count,wait:70+i*73,landed:false});
  }
}
function flyBags(record,elapsed){
  let done=true,changed=false;
  for(const f of record.flights){
    if(f.landed)continue;
    const t=clamp((elapsed-(motionReduced?0:f.wait))/(motionReduced?1:430),0,1);
    if(t<1)done=false;
    f.bag.visible=t>0&&t<1;
    f.bag.position.lerpVectors(f.a,f.b,t);
    if(!motionReduced)f.bag.position.y+=Math.sin(t*Math.PI)*1.04;
    f.bag.rotation.z=Math.sin(t*Math.PI)*.52;
    if(t===1){
      f.landed=true;record.display[f.from]-=f.count;record.display[f.to]+=f.count;changed=true;
      playSound('gold',.36,.87+Math.random()*.25);
    }
  }
  if(changed){showPiles(record.display);displayResult(record);}
  return done;
}
function updateRound(now,cardMoving){
  if(!outcome)return;
  const r=outcome,elapsed=now-r.since;
  if(r.phase==='cards'&&!cardMoving&&elapsed>(motionReduced?20:230)){
    r.phase='pan';r.since=now;
    r.returnYaw=Math.round(yaw/(2*Math.PI))*Math.PI*2;
    targetYaw=r.returnYaw-1.02;targetPitch=-.60;
  }else if(r.phase==='pan'&&elapsed>(motionReduced?30:300)){
    r.phase='transfer';r.since=now;buildFlights(r);displayResult(r);
  }else if(r.phase==='transfer'&&flyBags(r,elapsed)&&elapsed>(motionReduced?360:830)){
    r.phase='return';r.since=now;
    if(!focusTable){setTableFocus(true);returnYaw=r.returnYaw;returnPitch=-.28;}
    targetYaw=r.returnYaw;targetPitch=-1.34;
  }else if(r.phase==='return'&&elapsed>(motionReduced?30:390)){
    disposeGroup(bagFlights);outcome=null;gameRoot.classList.remove('round-mode');
    $('roundDisplay').hidden=true;render();
  }
}


const fateScreen=$('fateScreen'),fateCursor=$('fateCursor');
const lastPointer=new THREE.Vector2(innerWidth*.5,innerHeight*.59);
const projected=new THREE.Vector3(),tramPoint=new THREE.Vector3();
const slowTrainPosition=new THREE.Vector3(.55,3.54,5.25);
const NORMAL_TRAIN_MS=2300,DEFEAT_TRAIN_MS=7900;
let fate=null,trainDuration=NORMAL_TRAIN_MS;
function showSceneError(message){
  const node=document.createElement('p');node.className='error-overlay';node.setAttribute('role','alert');node.textContent=message;host.append(node);
}
document.addEventListener('pointermove',event=>{
  if(fate?.phase==='waiting'){
    fate.pull.x=clamp(fate.pull.x+(event.clientX-lastPointer.x)*.18,-38,38);
    fate.pull.y=clamp(fate.pull.y+(event.clientY-lastPointer.y)*.18,-38,38);
    animate();
  }
  if(event.pointerType!=='touch')lastPointer.set(event.clientX,event.clientY);
},{passive:true});
function showFate(phase){
  if(!fate){
    const bounds=host.getBoundingClientRect();
    const start=new THREE.Vector2(clamp(lastPointer.x,30,bounds.width-30),clamp(lastPointer.y,30,bounds.height-30));
    fate={phase,appeared:performance.now(),cursor:start,pull:new THREE.Vector2(),ready:false};
    releasePointer();mouseLook=false;held.clear();drag=null;
    if(focusTable)setTableFocus(false,{restore:false});
    gameRoot.classList.add('fate-mode');fateScreen.style.setProperty('--shade','0');fateScreen.hidden=false;
  }
  fate.phase=phase;fate.ready=false;
  fateScreen.classList.remove('ready');
  fateScreen.classList.toggle('rolling',phase==='rolling');
  $('fateAnnouncement').textContent=phase==='waiting'?'Рычаг. Нажми мышью или E.':'Вагонетка в пути.';
  const full=Math.round(yaw/(2*Math.PI))*Math.PI*2;
  targetYaw=full-(phase==='waiting'?1.09:1.04);targetPitch=phase==='waiting'?-.34:-.55;
  animate();
}
function clearFate(){
  if(!fate)return;
  fate=null;fateScreen.hidden=true;fateScreen.classList.remove('ready','rolling');
  gameRoot.classList.remove('fate-mode');$('fateAnnouncement').textContent='';
}
function drawFate(now,dt){
  if(!fate)return;
  const waiting=fate.phase==='waiting';
  if(waiting)grip.getWorldPosition(projected);
  else {
    tram.getWorldPosition(tramPoint);
    projected.set(tramPoint.x,.62,clamp(tramPoint.z,-.5,5));
  }
  projected.project(camera);
  const w=host.clientWidth,h=host.clientHeight;
  const x=clamp((projected.x+1)*w*.5,w*.10,w*.9),y=clamp((1-projected.y)*h*.5,h*.1,h*.9);
  const elapsed=now-fate.appeared;
  fateScreen.style.setProperty('--light-x',x+'px');fateScreen.style.setProperty('--light-y',y+'px');
  fateScreen.style.setProperty('--shade',String(motionReduced?1:clamp(elapsed/780,0,1)));
  if(!waiting)return;
  fate.pull.multiplyScalar(Math.exp(-dt*7));
  const strength=motionReduced?1:Math.min(1,dt*(elapsed>365?7:2.6));
  fate.cursor.x+=(x+fate.pull.x-fate.cursor.x)*strength;
  fate.cursor.y+=(y+fate.pull.y-fate.cursor.y)*strength;
  fateCursor.style.setProperty('--cursor-x',fate.cursor.x+'px');fateCursor.style.setProperty('--cursor-y',fate.cursor.y+'px');
  if(!fate.ready&&elapsed>(motionReduced?45:760)&&Math.hypot(fate.cursor.x-x,fate.cursor.y-y)<34){
    fate.ready=true;fateScreen.classList.add('ready');
  }
}
gameRoot.addEventListener('click',event=>{
  if(!fate)return;
  event.preventDefault();event.stopImmediatePropagation();
  if(fate.phase==='waiting'&&fate.ready)perform('lever');
},true);

let trainStart=null,trainMark=0;
function resetTrain(){trainStart=null;tram.position.z=-2.36;handle.rotation.z=0;}
function updateTrain(now){
  const t=motionReduced&&trainDuration===NORMAL_TRAIN_MS?1:clamp((now-trainStart)/trainDuration,0,1);
  tram.position.z=-2.36+t**1.25*10.9;handle.rotation.z=-Math.min(1,t*13)*.75;
  if(t>[.38,.55,.72,1.1][trainMark]){playSound(trainMark===0?'lever':'crush',.47,.84+trainMark*.12);trainMark++;}
  railBags.forEach(b=>{if(tram.position.z+1.06>b.position.z)b.visible=false;});
  if(t===1){trainStart=null;game.finishLever();clearFate();render();}
}
function can(id){
  if(fate)return id==='lever'&&fate.phase==='waiting'&&fate.ready;
  if(outcome)return false;
  if(id!=='tableFocus'&&performance.now()+3<cardsUntil)return false;
  const s=game.state,playing=s.phase==='playing',bet=game.canBet(),station=STATIONS[s.index];
  switch(id){
    case 'tableFocus':return s.phase!=='crushing';
    case 'deal':return bet;
    case 'hit':case 'stand':return playing;
    case 'double':return game.canDouble();
    case 'split':return game.canSplit();
    case 'minus':return bet&&s.bet>station.minimum;
    case 'plus':return bet&&s.bet<s.wallet;
    case 'shield':return game.has('shield')&&!s.shieldUsed&&['playing','ready','resolved'].includes(s.phase);
    case 'lever':return ['ready','resolved'].includes(s.phase);
  }
  return false;
}
function perform(id){
  if(!can(id))return;
  if(id==='tableFocus'){setTableFocus(true);return;}
  if(id==='lever'){
    const slow=game.leverEndsRun();
    if(!game.beginLever())return;
    if(!renderer){game.finishLever();render();return;}
    trainDuration=slow?DEFEAT_TRAIN_MS:NORMAL_TRAIN_MS;
    if(slow)showFate('rolling');else look('rail');
    trainMark=0;playSound('lever',.7);trainStart=performance.now();render();return;
  }
  const previous=game.state.lastRound;
  if(id==='minus'||id==='plus')game.changeBet(id==='minus'?-1:1);
  else if(id==='shield')game.toggleShield();
  else if(id==='deal'&&game.canBet()){clearCards();game.deal();}
  else game[id]();
  if(game.state.lastRound&&game.state.lastRound!==previous)beginRound(game.state.lastRound);
  render();
}
let shelfContents='';
function renderControls(){
  const s=game.state,station=STATIONS[s.index];
  const minus='−'+Math.min(station.step,Math.max(0,s.bet-station.minimum));
  const plus='+'+Math.min(station.step,Math.max(0,s.wallet-s.bet));
  const labels={minus:can('minus')?minus:'−'+station.step,plus:can('plus')?plus:'+'+station.step};
  for(const [id,{label,surface}] of gameControls){
    const text=labels[id]??(id==='shield'&&s.shieldArmed?'ЩИТ ✓':label);
    surface.userData.paint(text,{disabled:!can(id)});
  }
  betLabel.userData.paint(s.bet);
  updateTouchControls(labels,s);
}
function render(){
  const s=game.state;
  setDealer(s.index);
  gameRoot.classList.toggle('train-mode',s.phase==='crushing');
  $('station').textContent=(s.index+1)+'/'+STATIONS.length+' · '+STATIONS[s.index].name;
  $('wallet').textContent=s.wallet;
  $('dealerBalance').textContent=s.dealerBalance;
  $('minBet').textContent=STATIONS[s.index].minimum;
  if(s.items.join(',')!==shelfContents){
    shelfContents=s.items.join(',');
    shelfSlots.forEach(({token},i)=>{
      disposeGroup(token);
      const item=items.find(item=>item.id===s.items[i]);
      if(item)shelfToken(token,item);
    });
  }
  if(s.phase!=='crushing'&&!outcome)showPiles(quantities());
  renderCards(s);renderControls();animate();
  if(!outcome&&s.phase==='lost'&&!s.leverUsed&&renderer){
    if(!fate)showFate('waiting');
  }else if(!outcome&&['shop','won','lost'].includes(s.phase))showDialog();
}
let opener=null;
function showDialog(){
  held.clear();mouseLook=false;releasePointer();
  const s=game.state,isShop=s.phase==='shop',wasClosed=$('overlay').hidden,focus=document.activeElement?.dataset.focus;
  if(wasClosed)opener=document.activeElement;
  $('overlay').hidden=false;gameRoot.inert=true;
  if(!isShop){
    $('dialog').innerHTML='<h2 id="dialogTitle">'+(s.phase==='won'?'Золото спасено':'Поражение')+'</h2><p>'+(s.lossReason||'Восемь станций позади.')+'</p><p>Твой баланс <b>'+s.wallet+'</b> · Дилер <b>'+s.dealerBalance+'</b>.</p><button data-act="reset">Новый забег</button>';
  }else{
    const next=STATIONS[s.index+1],checkout=nextEntryCost(s.index);
    $('dialog').innerHTML='<h2 id="dialogTitle">Лавка у путей</h2><p>Рычаг уничтожил <b>'+s.crushed+'</b> · Твой баланс <b>'+s.wallet+'</b></p><div class="shop-grid">'+s.offers.map(offer=>
      '<div class="offer"><strong>'+offer.name+'</strong><p>'+offer.description+'</p><button data-act="buy" data-focus="'+offer.id+'" '+(game.canBuy(offer)?'':'disabled')+'>'+(s.purchases.has(offer.id)?'Куплено':'Купить · '+offer.price)+'</button></div>').join('')+
      '</div>'+(s.items.length?'<div class="shopbag">Освободить слот: '+s.items.map(id=>'<button data-act="discard" data-focus="'+id+'">'+items.find(item=>item.id===id).name+' ×</button>').join('')+'</div>':'')+
      '<div class="shopbottom"><p>На покупки <b>'+(s.wallet-checkout)+'</b><br>Следующий стол <b>'+checkout+'</b> · взнос '+next.ante+' и ставка '+next.minimum+'</p><button data-act="next" data-focus="next">Следующая станция</button></div>';
  }
  const candidate=[...$('dialog').querySelectorAll('button')].find(button=>button.dataset.focus===focus&&!button.disabled);
  (candidate||(wasClosed?$('dialog'):$('dialog').querySelector('[data-act=next]'))||$('dialog')).focus();
}
function trapFocus(event,dialog=$('dialog')){
  const buttons=[...dialog.querySelectorAll('button:not(:disabled)')];if(!buttons.length)return;
  const i=buttons.indexOf(document.activeElement);
  if(i<0||(!event.shiftKey&&i===buttons.length-1)||(event.shiftKey&&i===0)){
    event.preventDefault();buttons[event.shiftKey?buttons.length-1:0].focus();
  }
}
function hideDialog(){$('overlay').hidden=true;gameRoot.inert=false;opener?.focus();}
function restart(){closeMenu({restore:false});hideDialog();clearFate();clearCards();game=createGame();resetTrain();look('front');render();host.focus();}
$('dialog').onclick=event=>{
  const button=event.target.closest('button[data-act]');if(!button)return;
  switch(button.dataset.act){
    case 'buy':game.buy(button.dataset.focus);render();break;
    case 'discard':game.discard(button.dataset.focus);render();break;
    case 'next':game.next();hideDialog();clearCards();resetTrain();look('front');render();host.focus();break;
    case 'reset':restart();break;
  }
};

let menuOpener=null;
function canOpenMenu(){return !outcome&&!fate&&game.state.phase!=='crushing';}
function openMenu(){
  menuOpener=document.activeElement;
  releasePointer();mouseLook=false;held.clear();drag=null;
  $('menuOverlay').hidden=false;
  $('overlay').inert=true;gameRoot.inert=true;
  $('rulesMenu').focus();
}
function closeMenu({restore=true}={}){
  if($('menuOverlay').hidden)return;
  $('menuOverlay').hidden=true;
  $('overlay').inert=false;gameRoot.inert=!$('overlay').hidden;
  if(restore&&menuOpener){menuOpener.focus();}
  menuOpener=null;
}
$('restartRun').onclick=restart;
$('menuOverlay').addEventListener('click',event=>{if(event.target===$('menuOverlay'))closeMenu();});

const touchTable=$('touchTable');
const touchActions={minus:'−',plus:'+',deal:'Раздать',hit:'Карту',stand:'Хватит',double:'Удвоить',split:'Сплит',shield:'Щит'};
const touchBet=document.createElement('output');
touchBet.setAttribute('aria-label','Ставка');
touchTable.append(touchBet);
const touchButtons=new Map();
for(const [id,label] of Object.entries(touchActions)){
  const button=document.createElement('button');button.type='button';button.textContent=label;
  button.onclick=()=>perform(id);touchTable.append(button);touchButtons.set(id,button);
}
$('touchClose').onclick=()=>closeMenu();
$('touchMenu').onclick=()=>{if(canOpenMenu())openMenu();};
function updateTouchControls(labels,s){
  touchBet.textContent='Ставка '+s.bet;
  for(const [id,button] of touchButtons){
    button.disabled=!can(id);
    button.hidden=id==='shield'&&!game.has('shield');
    button.textContent=id==='shield'&&s.shieldArmed?'Щит ✓':labels[id]??touchActions[id];
  }
}
if(renderer){
  host.prepend(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden','true');
  renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();showSceneError('Графический контекст потерян. Перезагрузи страницу.');});
  new ResizeObserver(resize).observe(host);
  syncTableLabels();look('front');resize();render();
}
