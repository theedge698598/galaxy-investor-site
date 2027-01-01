"use strict";
const load=()=>{try{return JSON.parse(localStorage.getItem("broblitz-campaign-1"))||{}}catch{return {}}};
const saveData={best:{},next:0,muted:false,...load()};
function save(){try{localStorage.setItem("broblitz-campaign-1",JSON.stringify(saveData))}catch{}}
let mode="title",page=0,returnTo="title",selection=0,run=null,flight=null,now=0,buttons=[],actions=[];
let held={},pressed={},lastTap={},audioCtx,noise;
function audioStart(){
 if(saveData.muted||!window.AudioContext)return;
 if(!audioCtx){
   audioCtx=new AudioContext();
   noise=audioCtx.createBuffer(1,audioCtx.sampleRate*.6,audioCtx.sampleRate);
   let buffer=noise.getChannelData(0);for(let i=0;i<buffer.length;i++)buffer[i]=Math.random()*2-1;
 }
 if(audioCtx.state==="suspended")audioCtx.resume()
}
// Synthesized game effects, played only in response to actions.
function sound(name){
 if(saveData.muted||!audioCtx)return;
 const ac=audioCtx,t=ac.currentTime;
 function burst(hz,to,sec,level,type="square",delay=0){
   let src,filter,start=t+delay,gain=ac.createGain();
   if(type==="noise"){
     src=ac.createBufferSource();src.buffer=noise;filter=ac.createBiquadFilter();
     filter.type="lowpass";src.connect(filter);filter.connect(gain)
   }else{
     src=ac.createOscillator();src.type=type;src.connect(gain)
   }
   let freq=(filter||src).frequency;freq.setValueAtTime(hz,start);freq.exponentialRampToValueAtTime(to,start+sec);
   gain.gain.setValueAtTime(level,start);gain.gain.exponentialRampToValueAtTime(.0001,start+sec);
   gain.connect(ac.destination);src.start(start);src.stop(start+sec)
 }
 switch(name){
   case "fire":case "enemy":burst(6300,500,.11,.108,"noise");burst(name==="fire"?210:125,40,.09,.052);break;
   case "heavy":burst(4500,110,.26,.23,"noise");burst(142,30,.22,.092,"triangle");break;
   case "boom":burst(2300,88,.58,.39,"noise");burst(104,22,.49,.23,"triangle");break;
   case "power":burst(172,1060,.25,.06,"sawtooth");burst(6800,250,.3,.14,"noise");break;
   case "knife":case "dash":burst(4450,510,.21,.11,"noise");break;
   case "jump":burst(171,554,.17,.043,"triangle");break;
   case "hurt":burst(210,39,.28,.075,"sawtooth");break;
   case "laser":burst(890,102,.135,.045);break;
   case "hit":burst(1950,123,.13,.13,"noise");break;
   case "save":case "go":burst(376,1280,.21,.047);break;
   case "fuse":case "alert":burst(890,495,.43,.04);break;
   default:burst(545,390,.065,.036)
 }
}
function zone(x,y,w,h,fn,index=-1){buttons.push({x,y,w,h,fn,index})}
function action(fn){actions.push(fn);return actions.length-1}
function switchTo(next){
 mode=next;held={};pressed={};lastTap={};buttons=[];actions=[];selection=0;
 canvas.style.cursor="default";screenBox.className=mode;
}
function deploy(i){run=new Run(i,sound);switchTo("play");sound("go")}
function goMap(i=saveData.next){
 let m=missions[i];flight={x:m.mx,y:m.my,face:1,idx:i,to:null};switchTo("map")
}
function manual(from){returnTo=from;page=0;switchTo("manual")}
function pause(){if(mode==="play")switchTo("pause");else if(mode==="pause")switchTo("play")}
function back(){
 if(mode==="manual")switchTo(returnTo);
 else if(mode==="play"||mode==="pause")pause();
 else if(mode==="map")switchTo("title");
 else if(mode==="lost"||mode==="won")goMap();
}
function finish(){
 if(run.state==="won"){
   let i=run.index;
   saveData.best[i]=Math.min(saveData.best[i]??Infinity,run.clock);
   saveData.next=Math.min(14,Math.max(saveData.next,i+1));save();
 }
 switchTo(run.state)
}
function toggleSound(){saveData.muted=!saveData.muted;save();audioStart();sound("select")}
function fullscreen(){
 if(document.fullscreenElement)document.exitFullscreen();
 else document.documentElement.requestFullscreen?.().catch(()=>{})
}
function symbol(type,x,y,color){
 let pics={
  play:["xx.......","xxxx.....","xxxxxx...","xxxxxxxx.","xxxxxxxxx","xxxxxxxx.","xxxxxx...","xxxx.....","xx......."],
  map:["..xxxxx..",".x..x..x.","x..x.x..x","x..x.x..x","xxxxxxxxx","x..x.x..x","x..x.x..x",".x..x..x.","..xxxxx.."],
  help:["..xxxxx..",".xx...xx.",".xx...xx.",".....xxx.","...xxx...","...xx....",".........","...xx....","...xx...."],
  sound:["....x....","...xx..x.","..xxx...x","xxxxx.x.x","xxxxx.x.x","xxxxx.x.x","..xxx...x","...xx..x.","....x...."],
  mute:["....x....","...xx....","..xxx....","xxxxx.x.x","xxxxx..x.","xxxxx.x.x","..xxx....","...xx....","....x...."],
  full:["xxx...xxx","x.......x","x.......x",".........",".........",".........","x.......x","x.......x","xxx...xxx"],
  pause:[".........",".xx...xx.",".xx...xx.",".xx...xx.",".xx...xx.",".xx...xx.",".xx...xx.",".xx...xx.","........."],
  back:["...xx....","..xx.....",".xx......","xxxxxxxxx","xxxxxxxxx",".xx......","..xx.....","...xx....","........."]
 };
 sprite(pics[type],x-4,y-4,{x:color})
}
function iconButton(type,x,y,fn){
 box(x-12,y-11,24,25,ink);box(x-11,y-10,22,22,"#856490");box(x-10,y-9,20,20,"#28223e");
 ctx.save();ctx.translate(x,y);ctx.scale(1.5,1.5);symbol(type,0,0,ivory);ctx.restore();zone(x-13,y-12,27,27,fn)
}
function cornerButtons(){
 let game=mode==="play";
 iconButton(saveData.muted?"mute":"sound",game?503:520,game?19:23,toggleSound);
 iconButton("full",game?531:550,game?19:23,fullscreen);
 if(game)iconButton("pause",559,19,pause)
}
function menuButton(y,label,fn,icon="",width=148,x=288,height=28){
 const index=action(fn),active=index===selection;
 let a=x-width/2,c=active?ink:ivory;
 box(a-2,y-2,width+4,height+7,ink,4);
 box(a,y,width,height+2,active?"#bb4525":"#362449",3);
 box(a,y,width,height-1,active?"#ff9c17":"#76618d",3);
 box(a+2,y+2,width-4,height-5,active?"#ffcb2d":"#302540",2);
 rect(a+4,y,width-8,2,active?"#fff195":"#a384a7");
 rect(a+4,y+height-4,width-8,2,active?"#ffaf1c":"#251937");
 if(icon){
   ctx.save();ctx.translate(a+18,y+height/2-1);ctx.scale(1.5,1.5);
   symbol(icon,0,0,active?ink:gold);ctx.restore()
 }
 let size=label.length>12?1.5:2;
 letters(label,x+(icon?13:0),y+(height-size*7)/2-1,size,c,"center",size===2?1:.5,active?0:1);
 if(active){
   for(let s of [-1,1]){
     let px=x+s*(width/2+12+Math.round(1.6*Math.sin(now*6)));
     ctx.save();ctx.translate(px,y+height/2);ctx.scale(-s,1);
     for(let i=0;i<3;i++){
       let d=9-i*2;for(let j=-d;j<=d;j++)rect(-7+i*2, j, d-Math.abs(j)+2,1,[ink,orange,gold][i])
     }
     ctx.restore()
   }
 }
 zone(a-3,y-3,width+6,height+6,fn,index)
}
const logoRows={
 B:["111111110","111111111","111000111","111000111","111111110","111111110","111000111","111000111","111000111","111111111","111111110"],
 R:["111111110","111111111","111000111","111000111","111000111","111111110","111111100","111011110","111001110","111001111","111000111"],
 O:["011111110","111111111","111000111","111000111","111000111","111000111","111000111","111000111","111000111","111111111","011111110"],
 L:[...Array(9).fill("11100000"),"11111111","11111111"],
 I:Array(11).fill("1111"),
 T:["111111111","111111111",...Array(9).fill("000111000")],
 Z:["111111111","111111111","000001111","000011110","000011100","000111000","001110000","011110000","111100000","111111111","111111111"]
};
function logo(){
 const star=["......x......",".....xxx.....",".....xxx.....","....xxxxx....","xxxxxxxxxxxxx",".xxxxxxxxxxx.","..xxxxxxxxx..","...xxxxxxx...","...xxxxxxx...","..xxxx.xxxx..","..xx.....xx..",".x.........x."];
 ctx.save();ctx.translate(288,23);ctx.scale(2,2);
 for(let s of [-1,1])for(let i=0;i<3;i++){
   let w=21-i*4;
   rect(s<0?-w-7:7,i*3-3,w,3,ink);rect(s<0?-w-6:7,i*3-3,w-1,2,i===2?"#ff7923":gold)
 }
 for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)sprite(star,-6+dx,-7+dy,{x:ink});
 sprite(star,-6,-7,{x:gold});sprite(star.slice(0,5),-6,-7,{x:"#fff184"});ctx.restore();
 ctx.save();ctx.translate(134,37);ctx.transform(.96,0,-.16,.95,5,0);
 let chars="BROBLITZ";
 for(let pass=0;pass<5;pass++){
   let x=0;
   for(let i=0;i<chars.length;i++){
     const grid=logoRows[chars[i]],cool=i<3;
     const ramp=cool?["#fffbea","#eae6d9","#b3b7cf","#8487a8"]:["#fff179","#ffcc21","#ff8e16","#ef4919"];
     for(let j=0;j<11;j++){
       let y=j*5,seq=grid[j],start=-1;
       for(let k=0;k<=seq.length;k++){
         if(seq[k]==="1"){if(start===-1)start=k;continue}
         if(start<0)continue;
         let a=x+start*4.4,w=(k-start)*4.4;
         if(pass===0)rect(a-4,y-4,w+8,23,ink);
         if(pass===1)rect(a-1,y+2,w+2,13,cool?"#514263":"#972733");
         if(pass===2)rect(a-1,y+1,w+2,9,ink);
         if(pass===3){
           rect(a,y,w,6,ramp[j<5?0:j<6?1:j<9?2:3]);
           rect(a,y,1,5,cool?"#ffffff":"#ffe559");rect(a+w-2,y,2,5,cool?"#9799af":"#dd511f");
         }
         if(pass===4){
           if(j===0)rect(a,y,w,2,ivory);
           if(j===10)rect(a,y+3,w,2,cool?"#686687":"#c5361c")
         }
         start=-1
       }
     }
     x+=(grid[0].length+1)*4.4;
   }
 }
 ctx.restore()
}
function title(){
 if(titleImg.naturalWidth)ctx.drawImage(titleImg,0,0,W,H);
 for(let i=0;i<48;i++){
   let y=H-((now*(9+i%10)+i*33)%173),x=(i*79+Math.sin(now*1.4+i)*6+now*6)%W;
   ctx.globalAlpha=Math.min(1,(y-145)/75)*(.55+.33*Math.sin(now*4+i));
   rect(x,y,1+i%2,1+i%3,i%3?gold:"#ff5734")
 }
 ctx.globalAlpha=1;
 logo();
 menuButton(161,saveData.next||saveData.best[0]?"CONTINUE":"START GAME",()=>deploy(saveData.next),"play",176,288,30);
 menuButton(202,"WORLD MAP",()=>goMap(),"map",176,288,30);
 menuButton(243,"HOW TO PLAY",()=>manual("title"),"help",176,288,30);
 cornerButtons();
 letters("W / S   SELECT      ENTER   CONFIRM",288,298,1,"#f7dfcb","center",.5,1)
}

function fly(dt){
 let f=flight,vx=(held.right?1:0)-(held.left?1:0),vy=(held.down?1:0)-(held.up?1:0);
 if(vx||vy)f.to=null;
 if(f.to){
   vx=f.to.mx-f.x;vy=f.to.my-f.y;
   if(dist(vx,vy)<3){f.x=f.to.mx;f.y=f.to.my;vx=vy=0;f.to=null}
 }
 let speed=dt*(f.to?345:149)/(dist(vx,vy)||1);
 f.x=clamp(f.x+speed*vx,15,561);f.y=clamp(f.y+speed*vy,40,249);
 if(vx)f.face=Math.sign(vx);
 let closest=Infinity;
 missions.forEach((m,i)=>{let d=dist(f.x-m.mx,f.y-m.my);if(d<closest){closest=d;f.idx=i}});
 f.distance=closest
}
function land(){
 const i=flight.idx;
 if(flight.distance>22){flight.to=missions[i];return}
 if(i<=saveData.next)deploy(i);else sound("fuse")
}
function mapScreen(){
 if(mapImg.naturalWidth)ctx.drawImage(mapImg,0,0,W,H);
 let f=flight;
 box(179,6,218,25,ink);letters("CAMPAIGN MAP",288,11,2,ivory,"center",1);
 iconButton("back",24,22,back);cornerButtons();
 for(let i=1;i<missions.length;i++){
   let a=missions[i-1],b=missions[i],len=dist(b.mx-a.mx,b.my-a.my);
   for(let j=5;j<len;j+=8){
     let x=a.mx+(b.mx-a.mx)*j/len,y=a.my+(b.my-a.my)*j/len;
     rect(x-2,y-2,5,5,ink);rect(x-1,y-1,3,3,i<=saveData.next?gold:"#d0c8ba")
   }
 }
 missions.forEach((m,i)=>{
   let x=m.mx,y=m.my,active=i===f.idx,locked=i>saveData.next;
   if(active){disk(x,y,15,gold);disk(x,y,13,ivory)}
   disk(x,y,12,ink);disk(x,y,10,locked?"#524562":saveData.best[i]?"#139579":"#fa7927");
   if(m.boss!=="captain")skull(x,y,locked?"#ff8f9e":ivory);
   else letters(pad(i+1),x,y-4,1,locked?"#c2bbd5":ivory,"center",.5,1);
   zone(x-14,y-14,28,28,()=>{if(active&&f.distance<=22)land();else{f.to=m;sound("select")}})
 });
 helicopter(f.x,f.y-25+Math.sin(now*5)*1.6,now,"#60854c",1.4,f.face);
 box(13,261,550,56,ink,4);box(15,263,546,52,"#38304e",3);rect(17,265,542,48,"#211b34");
 let i=f.idx,m=missions[i],locked=i>saveData.next;
 letters(regions[m.region]+"   /   "+pad(i+1)+" OF 15",27,272,1,mint,"left",.5);
 letters(m.name,27,285,2,ivory,"left",1);
 const best=Math.floor(saveData.best[i]);
 letters("TARGET  "+m.target+(best?"    BEST "+pad(Math.floor(best/60))+":"+pad(best%60):""),27,303,1,gold,"left",.5);
 letters("WASD  FLY",321,277,1.5,ivory,"center",.5);
 letters("ENTER  LAND",321,294,1.5,ivory,"center",.5);
 if(!locked)menuButton(274,f.distance>22?"FLY TO":"DEPLOY",land,"play",121,476,28);
 else{
   letters("LOCKED",476,276,2,pink,"center",1);letters("CLEAR "+pad(i)+" FIRST",476,297,1,ivory)
 }
}
function panel(x,y,w,h){
 rect(0,0,W,H,"#0d051b9c");
 box(x-3,y-3,w+6,h+9,ink,6);box(x,y,w,h,"#927291",4);box(x+2,y+2,w-4,h-4,"#221a36",3);
 rect(x+5,y+3,w-10,1,"#493853")
}
function manualScreen(){
 if(titleImg.naturalWidth)ctx.drawImage(titleImg,0,0,W,H);
 panel(36,12,504,298);iconButton("back",58,34,back);
 letters("FIELD MANUAL",288,24,2.5,gold,"center",1,2);
 ["CONTROLS","RESCUES","HEROES 1","HEROES 2"].forEach((label,i)=>{
   let x=119+i*113;
   box(x-54,56,108,22,page===i?gold:"#423655");
   letters(label,x,62,1.5,page===i?ink:ivory,"center",.5);
   zone(x-54,54,109,27,()=>{page=i})
 });
 if(page===0){
   const rows=[
     ["A / D","Auto-hop one block. Double tap to dash."],
     ["W","Jump. Hold into a wall to knife-climb."],
     ["W / S","Climb a ladder up or down."],
     ["SPACE","Dash. Jump during a dash for more reach."],
     ["ENTER","Hold to fire straight. Shoot through cover."],
     ["S / UP ARROW","Aim down or up while firing."],
     ["SHIFT","Use one of three special charges."],
     ["ZIP LINE","Jump onto a cable. W jumps off."],
     ["ESC","Pause or go back. M toggles sound."]
   ];
   rows.forEach(([key,desc],i)=>{
     let y=90+i*21;
     box(67,y-3,119,17,"#403358");letters(key,126,y,1.5,gold,"center",.5);
     letters(desc,198,y+2,1.25,ivory,"left",.25)
   })
 }else if(page===1){
   [["cage","Walk into a cage","Take over as the captive and gain a life."],
    ["hero","Fall in battle","Your previous hero returns with their saved ammo."],
    ["flag","Cross four flags","Flags save your position and restore health."],
    ["supply","Find a supply crate","Restore health and all three special charges."],
    ["mine","Avoid the blast","Jump all four mines. Blast doors to stop troops."]].forEach(([kind,a,b],i)=>{
     let y=91+i*38;
     ctx.save();ctx.translate(98,y+22);
     if(kind==="hero")soldier({id:1,x:0,y:0,ground:true},now,true);
     else if(kind==="flag"){rect(-5,-24,2,24,ivory);rect(-3,-24,18,13,mint)}
     else{ctx.scale(.8,.8);item({kind,hero:0,x:0,y:0},now,true)}
     ctx.restore();
     letters(a,135,y,1.5,gold,"left",.5);letters(b,135,y+15,1.25,ivory,"left",.25)
   })
 }else{
   for(let j=0;j<6;j++){
     let h=heroes[(page-2)*6+j],y=90+j*32;
     heroHead(h.id,81,y+18);letters(h.name,99,y+4,1.5,h.color,"left",.5);
     letters(h.gun+"  /  "+h.power,210,y,1.5,ivory,"left",.5);
     letters(h.info,210,y+14,1,"#c9c4ea","left",.5)
   }
 }
 letters("<   A / D   PAGES   >",170,288,1,ivory,"center",.5);
 letters("ESC   BACK",441,288,1,gold,"center",.5)
}
function pauseScreen(){
 world(run);panel(160,34,256,256);
 letters("PAUSED",288,52,3,gold,"center",1,2);
 letters(heroes[run.p.id].gun+"  /  "+heroes[run.p.id].power,288,85,1,ivory,"center",.5);
 menuButton(106,"RESUME",pause,"play",176);menuButton(149,"HOW TO PLAY",()=>manual("pause"),"help",176);
 menuButton(192,"RESTART",()=>deploy(run.index),"back",176);
 menuButton(235,"EXIT TO MAP",()=>goMap(run.index),"map",176)
}
function report(){
 world(run);panel(107,17,362,288);
 let won=mode==="won",last=run.index===14;
 letters(won?(last?"ISLANDS FREED":"MISSION CLEAR"):"SQUAD DOWN",288,34,3,won?gold:pink,"center",1,2);
 let s=Math.floor(run.clock);
 letters(pad(run.index+1)+"  /  "+run.m.name+"    "+pad(Math.floor(s/60))+":"+pad(s%60),288,66,1.5,ivory,"center",.5);
 rect(126,86,324,1,"#715679");
 const rows=["rifle","runner","rocket","grenade","heavy","truck","scout","scatter",run.m.boss];
 rows.forEach((k,i)=>{
   let x=135+(i%2)*165,y=96+Math.floor(i/2)*19;
   skull(x,y+4,enemies[k][2]);letters(k===run.m.boss?run.m.target:enemies[k][0],x+11,y,1,ivory,"left",.5);letters(run.kills[k]||0,x+125,y,1,gold,"right",.5)
 });
 letters("SCORE",311,172,1,gold,"left",.5);letters(run.score,425,172,1,gold,"right",.5);
 rect(126,190,324,1,"#715679");
 letters("KILLS  "+Object.values(run.kills).reduce((a,b)=>a+b,0)+"     RESCUES  "+run.rescues+"     FALLEN  "+run.deaths,288,201,1.5,mint,"center",.5);
 letters(run.blocks+" BLOCKS DESTROYED   /   "+run.cp+" OF 4 FLAGS",288,222,1,"#c9c4ea","center",.5);
 menuButton(248,won?(last?"TITLE":"NEXT"):"RETRY",()=>won?(last?switchTo("title"):goMap(run.index+1)):deploy(run.index),"play",124,211);
 menuButton(248,"MAP",()=>goMap(run.index),"map",124,365)
}

const codes={
 KeyA:"left",KeyD:"right",KeyW:"up",KeyS:"down",ArrowLeft:"left",ArrowRight:"right",
 ArrowDown:"down",ArrowUp:"up",Enter:"fire",NumpadEnter:"fire",ShiftLeft:"special",ShiftRight:"special",Space:"dash"
};
function input(code,down,repeat=false){
 let k=mode==="play"&&code==="ArrowUp"?"aim":codes[code];
 if(!down){delete held[k];return}
 if(repeat)return;
 audioStart();
 if(code==="Escape"){back();return}
 if(code==="KeyM"){toggleSound();return}
 if(code==="KeyF"){fullscreen();return}
 if(code==="KeyH"&&mode==="title"){manual(mode);return}
 if(code==="KeyP"){pause();return}
 if(!k)return;
 if(mode==="manual"){
   if(k==="fire"){back();return}
   page=(page+(k==="right"||k==="down"?1:-1)+4)%4;sound("select");return
 }
 if(mode==="map"&&k==="fire"){land();return}
 if(mode!=="play"&&mode!=="map"){
   if(!actions.length)return;
   if(k==="fire"||k==="dash"){let fn=actions[selection];if(fn)fn();return}
   if(["up","left","down","right"].includes(k)){
     selection=(selection+(k==="up"||k==="left"?-1:1)+actions.length)%actions.length;sound("select")
   }
   return
 }
 if(k==="right"||k==="left"){
   if(now-(lastTap[k]??-1)<.235)pressed.dash=true;
   lastTap[k]=now
 }
 held[k]=true;pressed[k]=true
}
window.addEventListener("keydown",e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 if(codes[e.code]||e.code==="Escape")e.preventDefault();
 input(e.code,true,e.repeat)
});
window.addEventListener("keyup",e=>input(e.code,false));
function blurGame(){held={};pressed={};if(mode==="play")pause()}
window.addEventListener("blur",blurGame);
document.addEventListener("visibilitychange",()=>{if(document.hidden)blurGame()});
function locate(e){
 let b=canvas.getBoundingClientRect(),x=(e.clientX-b.x)*W/b.width,y=(e.clientY-b.y)*H/b.height;
 return buttons.find(o=>x>=o.x&&x<=o.x+o.w&&y>=o.y&&y<=o.y+o.h)
}
canvas.addEventListener("pointermove",e=>{
 let b=locate(e);canvas.style.cursor=b?"pointer":"default";
 if(b&&b.index>=0&&selection!==b.index){selection=b.index;sound("select")}
});
canvas.addEventListener("pointerdown",e=>{
 if(e.button!==0)return;
 let b=locate(e);audioStart();canvas.focus({preventScroll:true});
 if(b){sound("select");b.fn()}
});
for(let el of document.querySelectorAll("#touch button")){
 el.addEventListener("pointerdown",e=>{e.preventDefault();el.setPointerCapture(e.pointerId);el.classList.add("on");input(el.dataset.key,true)});
 el.addEventListener("lostpointercapture",()=>{el.classList.remove("on");input(el.dataset.key,false)})
}
let prev=0,acc=0;
function draw(timestamp){
 let delta=Math.max(0,Math.min(.08,(timestamp-prev)/1000));prev=timestamp;now=timestamp*.001;
 if(mode==="play"){
   acc+=delta;
   while(acc>=step){run.tick(held,pressed);pressed={};acc-=step}
   if(run.state!=="live")finish()
 }else if(mode==="map")fly(delta);
 buttons=[];actions=[];
 ctx.setTransform(2,0,0,2,0,0);ctx.globalAlpha=1;
 switch(mode){
   case "title":title();break;
   case "map":mapScreen();break;
   case "manual":manualScreen();break;
   case "play":world(run);cornerButtons();break;
   case "pause":pauseScreen();break;
   default:report()
 }
 requestAnimationFrame(draw)
}
requestAnimationFrame(draw);
