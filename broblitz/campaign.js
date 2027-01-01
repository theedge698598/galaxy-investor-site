"use strict";
const W=576, H=324, T=16, ROWS=41;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(x,y)=>Math.sqrt(x*x+y*y);
const pad=n=>String(n).padStart(2,"0");
function seeded(seed) {
  return ()=>{ seed=(Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296 };
}

// Primary damage, cooldown and reach are tuned separately from the three-use powers.
const heroes=[
  ["Brovado","Assault rifle","Air strike","#f44332",.115,1,405,"Bombs sweep the path ahead."],
  ["Nitrobro","Pop rockets","Cluster bomb","#ff4089",.54,4,320,"A bomb bursts into bouncing charges."],
  ["Brocade","Laser carbine","Prism fan","#32f8ed",.235,2,430,"Fire a fan of penetrating rays."],
  ["Broseidon","Harpoon","Tidal surge","#48a5ff",.42,4,360,"A wave tears through cover."],
  ["Brodeo","Coach gun","Deadeye","#ffae39",.49,1,169,"Fire six piercing slugs straight ahead."],
  ["Bromine","Acid sprayer","Toxic cloud","#a2eb3e",.085,1,130,"Leave a damaging cloud ahead."],
  ["Broltage","Arc pistol","Chain lightning","#ffe153",.30,2,259,"Shock every nearby enemy."],
  ["Brozen","Frost rifle","Deep freeze","#a2eaff",.22,2,350,"Freeze nearby troops and shots."],
  ["Brokatana","Throwing blades","Blade rush","#ac73ff",.33,1,210,"Cut through enemies in a dash."],
  ["Broiler","Flame cannon","Firestorm","#ff762d",.105,1,113,"Rain incendiary rounds overhead."],
  ["Broverdrive","Twin pistols","Overclock","#fc5479",.205,1,335,"Rapid fire with a brief shield."],
  ["Broscope","Rail sniper","Orbital lance","#6de9ae",.62,5,540,"Call a beam onto a distant target."]
].map(([name,gun,power,color,delay,dmg,range,info],id)=>({name,gun,power,color,delay,dmg,range,info,id}));
const enemies={
  rifle:["Riflemen",2,"#7e9561"], runner:["Bombers",2,"#ee493c"], rocket:["Rocketeers",3,"#e7a43e"],
  grenade:["Grenadiers",3,"#aa83fb"], heavy:["Gunners",5,"#68c6c6"], truck:["Transports",10,"#90a999"],
  scout:["Scouts",2,"#47c9ff"], scatter:["Breachers",3,"#ff7858"],
  captain:["Commanders",24,"#f63858"], tank:["Iron tusk",112,"#d99149"], chopper:["Sky reaper",112,"#bfb7f9"], beast:["Dreadmaw",220,"#ff3866"]
};
const regions=["Emerald Coast","Rust Canyon","Frostspire"];
// Coordinates in the 576 x 324 world map. The route strings set the rhythm of each sector.
const missions=[
 ["Beach breach",67,228,"OHBSPRC","Granite"],
 ["Canopy run",133,186,"ZTPBHFO","Cutlass"],
 ["Flood tunnels",56,142,"UBCHGZR","Undertow"],
 ["Fire ridge",140,100,"GPTSVZC","Redback"],
 ["Caldera siege",85,65,"VFHRGTP","Iron tusk"],
 ["Dust patrol",228,89,"RSVFHUB","Viper"],
 ["Broken mesa",339,85,"PZGTBSR","Sidewinder"],
 ["The pipeline",242,143,"UCHVZOF","Fuse"],
 ["Fuel riot",227,212,"VFRBSPG","Shrapnel"],
 ["Skyfall dam",334,200,"ZPTVHFU","Sky reaper"],
 ["Frozen dock",445,204,"BOSVUFZ","Glacier"],
 ["Deep signal",540,148,"UCFHRTP","Specter"],
 ["Whiteout",442,121,"PTGZFSH","Fang"],
 ["Black ice",521,103,"HVCFPZG","Zero"],
 ["Last eclipse",493,55,"FGTPVUH","Dreadmaw"]
].map(([name,mx,my,pattern,target],i)=>({name,mx,my,pattern,target,region:Math.floor(i/5),number:i+1,boss:["tank","chopper","beast"][(i+1)/5-1]||"captain"}));

function makeLevel(index) {
 const m=missions[index],rand=seeded(77537+index*4211),pick=a=>a[Math.floor(rand()*a.length)];
 const cells=6+Math.floor(index/5), span=cells*36+10;
 const cols=span*5+65, tiles=new Uint8Array(cols*ROWS), back=new Uint8Array(cols*ROWS);
 const units=[], props=[], wires=[], decor=[], flags=[], sections=[], buildings=[], doors=[];
 // Additional sky above the highest roofs, plus nine extra rows of earth.
 let x=0,g=21, lastHero=index%heroes.length;
 const put=(i,j,v)=>{if(i>=0&&i<cols&&j>=0&&j<ROWS)tiles[j*cols+i]=v};
 const block=(a,b,w,h,v=1)=>{ for(let j=b;j<b+h;j++)for(let i=a;i<a+w;i++)put(i+x,j,v) };
 const floor=(a,w,y=g)=>block(a,y,w,ROWS-y);
 const ladder=(a,y,end)=>block(a,y,1,end-y,5);
 const px=a=>(a+x+.5)*T;
 const scenery=(kind,a,y,h=0)=>decor.push({kind,x:px(a),y:y*T,h,seed:Math.floor(rand()*10000)});
 const prop=(kind,a,y=g,hero=-1)=>props.push({kind,x:px(a),y:y*T,hero,vy:0,dead:false});
 const mines=a=>{for(let i=0;i<4;i++)prop("mine",a+i)};
 const cage=(a,y=g)=>{
   lastHero=(lastHero+1+Math.floor(rand()*5))%heroes.length;
   if(index===0&&props.every(p=>p.kind!=="cage"))lastHero=1;
   prop("cage",a,y,lastHero)
 };
 const enemy=(a,y=g,kind)=>{
   let pool=["rifle","rifle","runner","rifle","grenade","rocket"];
   if(index>=2)pool.push("heavy","grenade");
   if(index>=6)pool.push("rocket","heavy","runner");
   units.push(newUnit(kind||pick(pool),px(a),y*T,index,rand()));
 };
 const house=(a,y,w,h,entry=true)=>{
   buildings.push({left:x+a,base:y,width:w,height:h,loose:new Set()});
   if(entry){
     const col=x+a+Math.round(w*.6);
     doors.push({col,row:y,x:col*T+8,y:y*T,dead:false,cd:0,active:false,
       wave:doors.length%2?["scatter","scout"]:["scout","scatter"],sent:0});
   }
   for(let i=a;i<a+w;i++)for(let j=y-h;j<y;j++)back[(x+i)+j*cols]=(j==y-h+1&&(i-a)%3==1)?2:1;
   block(a-1,y-h-1,w+2,1,3);
   block(a,y-h,1,h-2,2);block(a+w-1,y-h,1,h-2,2);
   ladder(a+2,y-h-1,y);
   scenery("antenna",a+w-2,y-h-1);
 };
 const crate=(a,y=g,n=1)=>block(a,y-n,1,n,4);
 const gap=(a,w)=>block(a,g,w,ROWS-g,0);
 const zip=(a,b,h1,h2)=>{
   wires.push({x:px(a),y:(g-h1)*T,x2:px(b),y2:(g-h2)*T,dead:false});
 };
 const snapshot=()=>({x:px(0),y:g*T});
 const start={x:5*T,y:g*T};
 floor(0,10); scenery("palm",1,g);scenery("grass",7,g);scenery("arrow",8,g);
 x=10;
 for(let s=0;s<5;s++){
   let order=m.pattern.split("");
   for(let k=order.length-1;k>0;k--){
     let j=Math.floor(rand()*(k+1)); [order[k],order[j]]=[order[j],order[k]];
   }
   // The first stretch teaches shorter jumps before the high routes.
   if(!s)order=m.pattern.split("");
   if(cells===8)order.push(pick("BUOZSC"));
   // Rotate two set pieces into later stretches of every operation.
   if(s){
     const extra=["ULDM","MBDN","NGLD","ULNM","MDNL","DLMN","NDML","LMND","MNDL","DGNL","DMLN","LNMD","MNLD","NDLM","LDMN"][index];
     order[1]=extra[s-1];
     order[cells-2]=extra[s%4];
   }
   for(let n=0;n<cells;n++){
     const kind=order[n],intro=!index&&!s&&!n;
     sections.push({x,g,kind});
     floor(0,36);
     if(n===0&&!intro)cage(3);
     if(n===Math.floor(cells/2))cage(2);
     if(n===2||n===cells-1)prop("supply",3);
     if(intro)cage(4);
     scenery("grass",0,g);
     scenery("palm",rand()<.5?5:32,g);
     scenery("grass",31,g);
     switch(kind){
       case "O": // Barracks
         house(16,g,10,5);enemy(12,g,"rifle");enemy(20,g);enemy(23,g-6,intro?"rifle":"grenade");
         prop("barrel",14);prop("barrel",25);crate(19);crate(27,g,2);
         mines(30);
         break;
       case "H": // Climb through two floors or go around
         house(9,g,14,6);house(13,g-7,8,5,false);
         enemy(15);enemy(19,g-7);enemy(18,g-13,"rocket");prop("barrel",16,g-7);
         prop("supply",14,g-13);enemy(28);crate(25,g,2);mines(5);
         break;
       case "M": // Minefield, with a high route along the catwalk
         for(let i of [6,14,24])mines(i);
         block(10,g-4,8,1,3);block(21,g-5,6,1,3);ladder(10,g-4,g);
         enemy(14,g-4,"rifle");enemy(19,g,"runner");enemy(25,g-5,"grenade");
         prop("barrel",17,g-4);crate(29,g,2);break;
       case "D": // Split-level fuel depot
         gap(8,20);floor(8,20,g+4);
         ladder(8,g,g+4);ladder(27,g,g+4);
         house(12,g+4,12,7);prop("barrel",13,g+4);prop("barrel",16,g+4);
         prop("barrel",21,g+4);prop("barrel",22,g+4);prop("supply",25,g+4);
         enemy(15,g-4,"rifle");enemy(17,g+4,"runner");enemy(23,g-4,"rocket");enemy(30);
         break;
       case "L": // Cable over a convoy
         block(7,g-6,3,6,2);ladder(6,g-6,g);block(25,g-3,6,1,3);
         zip(9,28,9,5);enemy(24,g,"truck");enemy(29,g-3);mines(14);
         prop("barrel",21);scenery("alarm",5,g);break;
       case "N": // Switchback tunnels and a lookout post
         block(7,g-7,7,7);block(20,g-5,10,5);
         block(7,g-2,7,2,0);block(20,g-3,10,3,0);ladder(6,g-7,g);
         ladder(19,g-5,g);house(21,g-5,8,5);crate(12,g,2);prop("barrel",10);
         enemy(11,g-7);enemy(17,g,"runner");enemy(25,g-5);enemy(27,g-11,"rocket");break;
       case "B":
         gap(9,18);block(9,g,18,1,3);
         for(let i of [10,18,25]){block(i,g+1,1,6,2);prop("barrel",i)}
         // Footings below the blast zone leave a low route past a torn bridge.
         for(let i of [11,17,23])floor(i,2,g+5);
         scenery("beam",12,g);scenery("beam",22,g);zip(7,28,5,3);
         enemy(16,g,"runner");enemy(24,g,"rifle");enemy(30);crate(28);
         break;
       case "P":
         gap(8,21);floor(12,3,g-1);floor(19,2,g-3);floor(25,2,g);
         scenery("arrow",6,g);enemy(19,g-3,"rifle");enemy(32);prop("supply",13,g-1);
         break;
       case "Z":
         block(6,g-4,5,4);ladder(5,g-4,g);gap(11,16);
         floor(15,3,g+2);floor(21,3,g+2);floor(26,1,g+3);zip(9,29,7,3);enemy(27);enemy(32,g,"rocket");
         prop("barrel",31);scenery("arrow",7,g-4);break;
       case "R":
         for(let i of [7,14,21,28]){crate(i,g,1+Math.floor(rand()*2));prop("barrel",i+1)}
         enemy(10,g,"runner");enemy(17);enemy(24,g,"grenade");enemy(30);
         break;
       case "S":
         for(let i=0;i<4;i++)block(7+i*4,g-2*i-2,4,2*i+2);
         enemy(12,g-4);enemy(20,g-8,"rifle");prop("barrel",21,g-8);
         ladder(23,g-8,g);block(24,g-4,6,1,3);enemy(28,g-4);mines(25);
         break;
       case "T":
         for(let i of [9,23]){
           block(i,g-6,2,6,2);block(i-2,g-7,6,1,3);ladder(i-3,g-7,g);
           enemy(i,g-7,i===9?"grenade":"rocket");prop("barrel",i+2,g-7)
         }
         zip(12,21,10,9);enemy(16,g,"runner");mines(16);break;
       case "U":
         gap(6,24);floor(6,24,g+6);block(8,g,20,1,2);ladder(7,g,g+6);ladder(28,g,g+6);
         for(let i=12;i<=22;i++)for(let j=g+1;j<g+6;j++)back[(x+i)+j*cols]=1;
         enemy(13,g+6);prop("barrel",18,g+6);prop("supply",24,g+6);
         block(15,g-4,3,4,2);enemy(22);enemy(16,g-4);mines(10);
         break;
       case "C":
         block(10,g-6,16,6);block(9,g-3,18,3,0);ladder(9,g-6,g);
         crate(13,g,2);prop("barrel",14);enemy(20);enemy(16,g-6);enemy(23,g-6,"rocket");
         crate(21,g-6,2);mines(28);break;
       case "G":
         gap(8,20);
         for(let i of [11,17,23])floor(i,2,g+5);
         for(let i of [8,15,22]){block(i,g-(i===15?2:0),4,1,3);scenery("beam",i+1,g-(i===15?2:0))}
         enemy(17,g-2);enemy(29,g,"grenade");prop("barrel",30);zip(7,27,6,4);break;
       case "F":
         house(15,g,11,6);block(8,g-3,5,1,3);block(27,g-3,4,1,3);
         enemy(10,g-3);enemy(20,g-7,"heavy");enemy(18);enemy(28,g-3);
         prop("barrel",22,g-7);prop("barrel",24);mines(10);
         break;
       case "V":
         scenery("alarm",6,g);enemy(26,g,"truck");enemy(31,g,"rocket");prop("barrel",29);
         break;
     }
     if(kind==="P"||kind==="Z"||kind==="V"||kind==="C"){
       const guard=kind==="C"?8:kind==="V"?10:kind==="Z"?8:6;
       units.push(newUnit(kind==="P"||kind==="C"?"scatter":"scout",px(guard),(kind==="Z"?g-4:g)*T,index,.6));
     }
     if(n===1&&!order.slice(0,cells).includes("V"))enemy(33,g,"truck");
     const next=clamp(g+pick([-2,-1,0,1,2]),19,23);
     if(next<g)block(34,next,2,g-next);
     g=next;x+=36;
   }
   if(s<4){
     floor(0,10);x+=5;flags.push(snapshot());scenery("grass",2,g);x+=5;
   }
 }
 floor(0,cols-x);cage(3);prop("supply",8);scenery("alarm",11,g);
 const arena=px(14),end=px(38);
 block(17,g-4,5,1,3);block(34,g-4,5,1,3);
 if(m.boss!=="captain"){
   block(23,g-7,4,1,3);block(31,g-7,4,1,3);prop("supply",36,g-4);
 }else{enemy(21,g-4,"rifle");enemy(36,g-4,"grenade");crate(25,g,2);prop("barrel",26)}
 const boss=newUnit(m.boss,px(30),g*T,index,.5);units.push(boss);
 scenery("tower",40,g);scenery("tower",43,g);
 return {index,m,cols,tiles,back,units,props,wires,decor,flags,sections,start,boss,arena,end,ground:g*T,buildings,doors};
}
function newUnit(kind,x,y,index,r){
 const heavy=kind==="heavy",lead=kind==="captain",truck=kind==="truck",tank=kind==="tank",air=kind==="chopper",beast=kind==="beast";
 let hp=enemies[kind][1]+(lead?index*1.3:0);
 return {kind,x,y,baseX:x,baseY:y,hp,max:hp,vx:0,vy:0,face:-1,cd:.5+r*.7,hit:0,freeze:0,cycle:0,
   w:truck?28:tank?42:air?38:beast?32:heavy||lead?9:6,h:truck?31:tank?49:air?39:beast?81:lead?32:heavy?27:22,
   dead:false,active:false,ground:false,walk:r*5,dir:r<.5?-1:1};
}
