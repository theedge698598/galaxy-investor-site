"use strict";
const canvas=document.getElementById("game"),screenBox=document.getElementById("screen");
const ctx=canvas.getContext("2d",{alpha:false});ctx.imageSmoothingEnabled=false;
const titleImg=new Image(),skyImg=new Image(),mapImg=new Image();
titleImg.src="assets/title.webp?v=dcd4658ef7ce";skyImg.src="assets/regions.webp?v=733a5c9b94ed";mapImg.src="assets/islands.webp?v=77aa2b8207c4";
const ink="#120e24",ivory="#fff4d2",gold="#ffca24",orange="#ed6823",pink="#ff4667",mint="#5bfbd1";
const round=Math.round;
function rect(x,y,w,h,c){
 ctx.fillStyle=c;ctx.fillRect(round(x),round(y),round(w),round(h))
}
function line(x,y,x2,y2,c,w=1){
 let n=Math.max(Math.abs(x2-x),Math.abs(y2-y),1);
 for(let i=0;i<=n;i++)rect(x+(x2-x)*i/n,y+(y2-y)*i/n,w,w,c)
}
function disk(x,y,r,c){
 for(let i=-Math.floor(r);i<=r;i++){let d=round(Math.sqrt(r*r-i*i));rect(x-d,y+i,2*d+1,1,c)}
}
function box(x,y,w,h,c,b=2){
 rect(x+b,y,w-2*b,h,c);rect(x,y+b,w,h-b*2,c)
}
const glyphs={
 A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[15,16,16,16,16,16,15],
 D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],
 G:[15,16,16,23,17,17,15],H:[17,17,17,31,17,17,17],I:[31,4,4,4,4,4,31],
 J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],
 M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],
 P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],
 S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],
 V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,27,17],X:[17,17,10,4,10,17,17],
 Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
 0:[14,17,19,21,25,17,14],1:[4,12,4,4,4,4,14],2:[30,1,1,14,16,16,31],
 3:[30,1,1,14,1,1,30],4:[18,18,18,31,2,2,2],5:[31,16,16,30,1,1,30],
 6:[15,16,16,30,17,17,14],7:[31,1,2,4,8,8,8],8:[14,17,17,14,17,17,14],9:[14,17,17,15,1,1,30],
 ".":[0,0,0,0,0,12,12],":":[0,12,12,0,12,12,0],"/":[1,1,2,4,8,16,16],
 "+":[0,4,4,31,4,4,0],"-":[0,0,0,31,0,0,0], "!":[4,4,4,4,4,0,4],"?":[14,17,1,2,4,0,4],
 "<":[2,4,8,16,8,4,2],">":[8,4,2,1,2,4,8],"%":[25,25,2,4,8,19,19],"'":[4,4,0,0,0,0,0]
};
function letters(str,x,y,size=1,c=ivory,align="center",bold=0,shadow=0){
 str=String(str).toUpperCase();
 let width=(str.length*6-1)*size+bold;
 if(align==="center")x-=width/2;else if(align==="right")x-=width;
 if(shadow)letters(str,x,y+shadow,size,ink,"left",bold);
 ctx.fillStyle=c;
 x=Math.round(x*2)/2;y=Math.round(y*2)/2;
 for(let ch of str){
   let a=glyphs[ch];
   if(a)for(let j=0;j<7;j++){
     let start=-1;
     for(let u=0;u<6;u++){
       if(u<5&&(a[j]&(16>>u))){if(start===-1)start=u}
       else if(start>-1){ctx.fillRect(x+start*size,y+j*size,(u-start)*size+bold,size);start=-1}
     }
   }
   x+=size*6;
 }
}
function sprite(rows,x,y,pal){
 for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;i++){
   let c=pal[rows[j][i]]; if(c)rect(x+i,y+j,1,1,c)
 }
}
function heart(x,y,c){
 sprite([".xx.xx.","xxxxxxx","xxxxxxx",".xxxxx.","..xxx..","...x..."],x,y,{x:c})
}
function skull(x,y,c){
 sprite(["..xxxxx..",".xxxxxxx.","xxxxxxxxx","x..xxx..x","x..xxx..x",".xxx.xxx.","..xxxxx..","..x.x.x.."],x-4,y-4,{x:c})
}
function helicopter(x,y,t,c,scale=1,face=1){
 ctx.save();ctx.translate(round(x),round(y));ctx.scale(scale*face,scale);
 rect(-2,-8,3,4,ink);rect(-17,-9,33,1,ink);rect(-14*Math.cos(t*45),-10,12,1,ivory);
 rect(-19,-2,17,3,ink);rect(-20,-5,3,6,ink);rect(-22,-4,7,1,"#c5def2");
 box(-10,-6,21,12,ink,3);box(-9,-5,17,9,c);rect(-9,-4,6,2,"#f8d35b");
 rect(6,-3,5,6,ink);rect(2,-4,4,4,"#4cdbea");rect(7,-2,2,2,"#e0ffff");
 rect(-7,-1,7,4,ink);rect(-6,0,4,2,"#9aabd1");rect(-5,5,2,3,ink);rect(5,5,2,3,ink);
 rect(-9,8,19,1,ink);rect(9,7,3,1,ink);rect(9,1,2,2,gold);
 ctx.restore()
}
function heroHead(id,x,y){
 const skin=["#aa5330","#fbac68","#f29c62","#b96a40","#ffc078","#efae79","#9a4629","#e4aa8c","#f3af7b","#c06435","#ffd3a0","#bd6d41"][id];
 const c=heroes[id].color;
 const hair=["#302237","#a51b56","#296986","#e5faff","#713d24","#263655","#ffd837","#d0f3ff","#2f1856","#61392a","#fcdb8e","#32535d"][id];
 ctx.save();ctx.translate(x,y);
 box(-7,-12,14,13,ink);rect(-6,-10,12,9,skin);rect(-5,-10,5,6,"#ffcf84");rect(4,-7,2,5,"#ffcb8e");
 rect(-6,-11,12,4,hair);rect(-6,-7,3,4,hair);rect(-6,-4,2,2,skin);
 rect(0,-7,6,1,ink);rect(3,-6,2,2,ivory);rect(5,-6,1,2,ink);rect(3,-3,2,1,ink);
 switch(id){
 case 0:case 6:
   rect(-4,-14,10,5,ink);rect(-4,-13,9,3,hair);rect(-3,-15,4,3,hair);
   rect(-5,-8,13,4,ink);rect(0,-7,7,2,gold);rect(1,-7,2,1,ivory);rect(4,-6,2,1,orange);
   rect(-3,-4,3,3,ink);rect(-1,-2,7,1,ink);rect(1,-3,4,1,ivory);break;
 case 1:case 10:
   box(-12,-14,8,7,ink);rect(-11,-13,7,4,c);rect(-13,-11,4,3,hair);rect(-12,-9,2,4,c);
   rect(-5,-12,11,4,c);rect(-5,-9,4,5,hair);
   rect(-2,-12,10,4,ink);rect(-1,-11,4,2,"#31b6e0");rect(5,-11,2,2,"#6beeff");rect(0,-11,1,2,ivory);break;
 case 2:case 5:case 7:
   box(-7,-12,14,10,hair);rect(-4,-9,11,6,ink);rect(-1,-8,8,3,c);rect(2,-8,2,2,ivory);
   rect(-5,-5,4,4,"#304064");rect(-1,-4,7,4,ink);rect(1,-3,4,1,c);rect(-8,-8,3,5,c);break;
 case 3:case 9:
   rect(-6,-13,9,4,hair);rect(-3,-14,4,2,hair);rect(-6,-9,12,2,c);rect(-3,-4,6,5,hair);rect(2,-3,5,3,hair);rect(-3,1,6,2,hair);break;
 case 4:rect(-10,-10,21,2,ink);rect(-9,-11,19,2,hair);rect(-5,-15,10,4,hair);rect(-5,-12,10,2,c);rect(0,-4,5,1,hair);break;
 case 8:rect(-7,-10,14,3,c);rect(-6,-5,13,5,hair);rect(-8,-9,3,6,c);rect(-2,-14,5,3,ink);break;
 case 11:rect(-7,-12,13,5,hair);rect(1,-9,9,2,c);rect(-2,-8,5,5,ink);rect(-1,-7,3,3,mint);break
 }
 ctx.restore()
}
function soldier(a,t,hero=false){
 const id=a.id||0,col=hero?heroes[id].color:enemies[a.kind][2],k=a.kind;
 const face=a.face||1,run=a.ground&&Math.abs(a.vx)>3||a.ladder;
 const cycle=run?round(Math.sin(a.walk)*3):a.ground?0:2;
 const bob=run?Math.abs(cycle)>1?1:0:Math.sin(t*5)>0?0:1;
 ctx.save();ctx.translate(round(a.x),round(a.y));ctx.scale(face,1);
 if(a.emerged!==undefined&&t-a.emerged<.28){
   const size=.53+(t-a.emerged)*1.68;
   ctx.scale(size,size);ctx.globalAlpha=.45+size*.55
 }
 if(k==="captain")ctx.scale(1.35,1.35);else if(k==="heavy")ctx.scale(1.16,1.16);
 if(hero&&a.inv>0&&Math.sin(t*38)>.25)ctx.globalAlpha=.54;
 for(let j of [-1,1]){
   let x=j*(3+cycle),y=(j*cycle>0?1:0);
   rect(x-2,-7-y,5,7,ink);rect(x-1,-7-y,3,4,"#5b6581");rect(x,-4-y,2,2,"#917154");rect(x-1,-2-y,5,2,ink)
 }
 ctx.translate(0,bob-1);
 box(-7,-15,14,11,ink);rect(-5,-13,9,7,hero?"#37536a":col);rect(-8,-12,3,7,ink);
 rect(-4,-7,9,2,"#332438");rect(0,-7,3,2,gold);
 if(hero){
   rect(-4,-13,2,5,"#67a2a2");rect(-6,-15,12,4,col);
   rect(-10,-14,6,2,col);rect(-14,-14+round(Math.sin(t*17)),6,2,col);
   heroHead(id,0,-13)
 }else{
   rect(-6,-23,12,10,ink);rect(-5,-19,10,5,"#542b32");rect(-1,-18,6,2,"#ffb781");
   rect(3,-18,2,2,"#ff3939");box(-7,-24,14,7,ink);rect(-6,-22,12,4,col);rect(-4,-23,8,2,col);
   rect(-4,-22,6,1,ivory);rect(-6,-19,14,2,ink);
   if(k==="captain"){rect(-7,-25,15,4,ink);rect(-5,-24,12,2,pink);rect(1,-24,3,3,gold);rect(-9,-16,4,10,pink)}
   if(k==="runner"){rect(-9,-15,7,9,pink);rect(-7,-14,2,7,ivory);rect(-9,-12,7,2,ink);rect(-10,-16,2,2,gold)}
   if(k==="rocket")rect(-8,-20,4,5,"#d6b832");
   if(k==="scout"){
     rect(-8,-23,8,2,ink);rect(-8,-21,5,2,col);rect(-4,-18,11,4,ink);
     rect(-2,-17,8,2,"#22bcf5");rect(2,-17,3,1,"#e4ffff");rect(-11,-13,7,2,col)
   }
   if(k==="scatter"){
     rect(-7,-22,14,7,"#6e363d");rect(-7,-23,14,5,col);rect(-1,-17,8,2,gold);
     rect(-5,-15,11,3,ink);rect(-8,-14,6,5,col);rect(-7,-13,4,1,"#ffce8f")
   }
 }
 if(a.zip||a.ladder||(hero&&a.wall&&!a.ground)){
   rect(5,-19,4,9,ink);rect(6,-19,2,5,"#f2a571");rect(6,-23,2,6,"#e7f8f9");
   if(a.wall)rect(7,-21,5,2,ivory)
 }
 if(k!=="runner"){
   let heavy=k==="rocket"||k==="heavy"||k==="scatter"||hero&&[1,3,9,11].includes(id);
   let length=hero?[17,17,16,19,14,13,11,18,10,15,11,23][id]:k==="scout"?10:heavy?17:14;
   let flash=hero&&t-a.flash<.08;
   ctx.save();ctx.translate(1,-12);
   if(hero&&flash)ctx.rotate(a.angle);
   if(flash)ctx.translate(-2,0);
   let h=heavy?7:5;
   rect(-3,-2,length,h,ink);rect(0,-1,length-4,h-3,hero?"#687293":"#59616d");rect(2,-1,7,1,"#bbccdf");
   rect(length-3,0,5,2,ink);rect(5,1,4,1,col);
   if(heavy){rect(-5,-3,4,8,ink);rect(-4,-2,2,6,col);rect(length-4,-2,4,6,ink)}
   if(hero&&id===11)rect(3,-5,7,3,col);
   if(hero&&id===8)rect(6,-2,9,2,ivory);
   rect(-5,0,6,5,ink);rect(-4,0,4,3,hero?"#fcab6c":col);rect(6,2,3,2,"#ffbe79");
   if(flash){rect(length+1,-1,6,4,gold);rect(length+2,-3,2,8,ivory);rect(length+4,0,6,2,ivory)}
   ctx.restore()
 }
 if(a.hit>0||a.freeze>0){ctx.globalAlpha=.6;box(-6,-23,13,19,a.freeze>0?"#60ebff":"#fff")}
 ctx.restore()
}
function vehicle(a,t){
 let k=a.kind;
 if(k==="chopper"){helicopter(a.x,a.y-19,t,a.hit>0?ivory:"#9955c7",4,a.face);return}
 ctx.save();ctx.translate(round(a.x),round(a.y));ctx.scale(a.face,1);
 let c=a.hit>0?ivory:enemies[k][2];
 if(k==="beast"){
   for(let side of [-1,1]){
     for(let j=0;j<9;j++){
       let x=side*(25+j*4),y=-21+round(Math.sin(t*4-j*.55)*11)-j*3;
       disk(x,y,10-j*.5,ink);disk(x,y,7-j*.5,c);rect(x-2,y-5,5,2,"#ffd3a2")
     }
     for(let j=0;j<6;j++){
       rect(side*(17+j*2)-4,-78-j*4,10-j,16,ink);rect(side*(17+j*2)-2,-76-j*4,7-j,13,gold)
     }
   }
   box(-30,-76,60,72,ink,9);box(-26,-73,52,60,"#8c264f",8);box(-22,-71,44,41,c,6);
   rect(-26,-56,53,13,ink);rect(-18,-52,11,6,gold);rect(8,-52,11,6,gold);
   box(-21,-39,42,27,ink,4);rect(-13,-23,27,8,pink);
   for(let i=-17;i<20;i+=8){rect(i,-38,5,7,ivory);rect(i,-36,3,8,ivory);rect(i,-21,4,8,ivory)}
   disk(0,-65,7,ink);disk(0,-65,4,gold);
 }else{
   let tank=k==="tank",w=tank?41:28;
   box(-w,-26,2*w,22,ink,4);rect(-w+2,-23,2*w-5,12,c);rect(-w+2,-21,2*w-5,4,"#50616a");
   if(tank){
     box(-25,-44,50,19,ink);rect(-22,-41,43,14,c);rect(7,-36,53,9,ink);rect(9,-35,49,4,"#697487");rect(51,-38,12,13,ink);
     rect(-14,-47,18,5,ink);rect(-13,-38,12,4,"#fe492a");rect(-33,-15,65,3,"#734336")
   }else{
     box(-28,-33,36,22,ink);rect(-26,-31,32,17,c);rect(-26,-29,32,14,"#384459");
     for(let j=0;j<4;j++)rect(-25+j*8,-30,2,15,c);
     rect(12,-22,11,6,"#6defff");rect(22,-13,5,3,gold)
   }
   for(let j=-w+9;j<w;j+=tank?16:19){disk(j,-7,7,ink);disk(j,-7,4,"#526274");rect(j-2,-9,4,4,"#252d42")}
   skull(-11,-23,ivory)
 }
 ctx.restore();
}

function terrain(g,lo,hi){
 let theme=g.m.region;
 let palette=[
  ["#292135","#42303c","#694344","#9d6450","#32784a","#78cd31","#ccff53"],
  ["#342038","#603243","#984944","#c36242","#b44b2a","#f5983e","#ffda68"],
  ["#161934","#222952","#3b477b","#5967a4","#4585ae","#7ec5fa","#fffaff"]
 ][theme];
 for(let i=Math.max(0,lo);i<=Math.min(hi,g.cols-1);i++){
   let x=i*T;
   for(let j=Math.floor(g.camera.y/T);j<Math.min(ROWS,Math.ceil((g.camera.y+H)/T)+1);j++){
     let u=j*g.cols+i,v=g.tiles[u],b=g.back[u],y=j*T;
     if(b){
       rect(x,y,16,16,"#2a2132");rect(x,y+2,15,12,"#3e3243");rect(x+2,y+2,1,12,"#594354");
       if(b===2){
         rect(x+1,y,14,14,ink);rect(x+2,y+1,12,11,"#4885a4");rect(x+3,y+2,3,9,"#78d2e6");
         rect(x+7,y+1,2,11,ink);rect(x+2,y+6,13,1,ink);rect(x,y+13,16,2,"#84606a")
       }else if(j%3===0){
         rect(x,y,16,2,"#655064");rect(x+3,y+3,2,2,"#201d30");rect(x+11,y+3,2,2,"#201d30")
       }
     }
     if(!v)continue;
     let z=((i*19573)^(j*7737))>>>0;
     if(v===1){
       let top=g.tile(i,j-1),side=!g.tile(i-1,j)||!g.tile(i+1,j);
       let edge=(!top||top===5),deep=g.tile(i,j-2)&&g.tile(i,j-3)&&!edge;
       rect(x,y,16,16,palette[0]);
       if(!deep||side){
         rect(x+1,y+1,14,12+z%3,palette[1]);rect(x+3,y+3,10,8,palette[2]);rect(x+3,y+3,6,2,palette[3]);
         rect(x+7,y+6,7,6,palette[1])
       }
       for(let q=0;q<5;q++){
         z=(Math.imul(16807,z)+7)>>>0;
         rect(x+z%13,y+(z>>>7)%14,1+(z>>>12)%3,1+(z>>>16)%2,palette[deep?1:q%3])
       }
       if(edge){
         rect(x,y,16,6,palette[4]);rect(x,y,16,4,palette[5]);rect(x,y-1,16,2,palette[6]);
         for(let q=0;q<4;q++){
           let a=(z>>q*3)&7;
           rect(x+q*4,y+2,2,a,palette[4]);rect(x+q*4+1,y,2,a%5,palette[5]);
           if(theme!==1)rect(x+q*4+1,y-a%4,1,a%4,palette[6])
         }
       }
     }else if(v===4){
       rect(x,y,16,16,ink);rect(x+1,y+1,14,14,"#c47638");rect(x+3,y+3,10,10,"#693c2b");
       line(x+3,y+3,x+11,y+11,"#e59a4f",2);line(x+11,y+3,x+3,y+11,"#c47638",2);
       rect(x+1,y+1,14,1,"#ffca6c")
     }else if(v===5){
       for(let d of [2,11]){rect(x+d,y,3,16,ink);rect(x+d+1,y,1,16,"#ffd583")}
       for(let q of [2,9]){rect(x+3,y+q,10,4,ink);rect(x+3,y+q,10,2,"#f0a34e")}
     }else{
       let steel=v===3;
       rect(x,y,16,16,ink);rect(x+1,y+1,14,14,steel?"#566880":"#78595a");
       rect(x+1,y+1,14,2,steel?"#a5b2b6":"#be8a68");rect(x+2,y+5,12,8,steel?"#293849":"#473443");
       if(steel){
         line(x+2,y+4,x+11,y+12,"#516078",2);line(x+11,y+4,x+3,y+12,"#516078",2);
         rect(x+1,y+1,5,2,"#feba3c")
       }else{rect(x+4,y+5,10,5,"#6f5154");rect(x+2,y+10,5,2,"#93675c")}
       if(v===6){line(x+3,y,x+9,y+7,ink,2);line(x+9,y+8,x+5,y+15,ink)}
     }
   }
 }
}
function plant(x,y,seed,theme){
 let r=seeded(seed),h=42+round(r()*48),trunk=["#412436","#772e36","#25234a"][theme];
 if(theme===1){
   rect(x-4,y-h,9,h,"#894347");rect(x-2,y-h,4,h,"#eb7641");
   for(let i of [-1,1]){rect(x+i*11,y-h*.69,5,22,trunk);rect(x-8+i*5,y-h*.69+17,18,6,trunk)}
   return
 }
 if(theme===2){
   rect(x-3,y-h,7,h,trunk);
   for(let i=0;i<5;i++)for(let j=0;j<12;j++){
     let w=2+i*2+j;rect(x-w,y-h-7+i*11+j,w*2,3,j<6?"#aed8ff":"#373d85")
   }
   return
 }
 let xx=x;
 for(let j=0;j<h;j+=5){
   xx=x+Math.sin(j/h*3)*9+j*.13;
   rect(xx-4,y-j-6,9,7,trunk);rect(xx-2,y-j-6,6,5,"#965044");rect(xx+2,y-j-5,2,4,"#d68252")
 }
 for(let i=0;i<10;i++){
   let vx=(i%2?1:-1)*(.65+r()*1.1),vy=r()*1.7-1.6;
   for(let j=0;j<24;j++){
     let px=xx+vx*j,py=y-h+vy*j+.05*j*j,width=j<17?6:3;
     rect(px,py,width,width+(j%5<2?3:0),"#104442");
     rect(px,py-1,width,width-1,i%3?"#23844c":"#37ac51");
     if(j<14)rect(px,py-2,3,2,"#97d94f")
   }
 }
}
function decorate(g,t){
 let theme=g.m.region;
 for(let o of g.decor){
   let {x,y,kind:k}=o;
   if(x<g.camera.x-90||x>g.camera.x+W+90||!g.solid(x,y+1))continue;
   if(k==="palm")plant(x,y,o.seed,theme);
   if(k==="grass")for(let i=-17;i<=17;i+=3){
     let h=Math.sin(i*134)*4+7;
     line(x+i,y-1,x+i*1.4,y-h,theme===0?"#2a9346":theme===1?"#b85c30":"#7fb2f5",3)
   }
   if(k==="arrow"||k==="alarm"){
     rect(x-2,y-24,4,24,ink);rect(x-11,y-28,22,15,ink);rect(x-10,y-27,20,12,k==="arrow"?gold:pink);
     if(k==="arrow"){rect(x-7,y-22,13,3,ink);line(x+2,y-25,x+6,y-21,ink,2);line(x+2,y-17,x+6,y-21,ink,2)}
     else skull(x,y-21,ink)
   }
   if(k==="antenna"||k==="tower"){
     let h=k==="tower"?88:37;rect(x-2,y-h,4,h,ink);rect(x-7,y-h+10,15,2,ink);
     rect(x-2,y-h-3,4,4,Math.sin(t*8)>0?pink:ivory);rect(x-6,y-h+5,1,8,ink);
     if(k==="tower"){rect(x-9,y-h+16,19,h-16,"#40374e");for(let i=0;i<5;i++)rect(x-7,y-h+19+i*14,14,5,pink)}
   }
   if(k==="beam"){rect(x-3,y,6,158,"#3d3046");rect(x,y,2,158,"#70546a");line(x-23,y+14,x,y+55,"#3d3046",4)}
 }
 for(let w of g.wires){
   if(w.dead||w.x2<g.camera.x||w.x>g.camera.x+W)continue;
   for(let [x,y] of [[w.x,w.y],[w.x2,w.y2]]){
     let j=y;while(j<y+62&&!g.solid(x,j))j+=2;
     rect(x-3,y,6,j-y,ink);rect(x-1,y,2,j-y,"#8493a9");rect(x-5,y-3,10,8,ink);rect(x-3,y-2,6,5,gold)
   }
   line(w.x,w.y,w.x2,w.y2,ink,3);line(w.x,w.y,w.x2,w.y2,"#ffd469")
 }
 for(let i=0;i<4;i++){
   let {x,y}=g.flags[i],claimed=i<g.cp;
   rect(x-2,y-69,4,69,ink);rect(x,y-69,1,69,ivory);rect(x-3,y-70,6,6,gold);
   for(let j=0;j<29;j++)rect(x+j+2,y-62+2*Math.sin(t*6+j*.2),1,18,claimed?mint:orange);
   letters(pad(i+1),x+17,y-56,1,ink,"center",.5)
 }
}
function doorway(d,t){
 const x=d.x,y=d.y,open=d.active&&d.sent<d.wave.length;
 const lamp=!open?(d.sent? "#443442":"#fc993d"):Math.sin(t*18)>0?"#ff3647":"#ffdd70";
 // Inset opening, metal jambs and a striped lintel.
 rect(x-17,y-39,34,39,ink);rect(x-13,y-34,26,34,"#070713");
 for(const dx of [-16,13]){
   rect(x+dx,y-34,4,34,"#657387");rect(x+dx,y-33,1,31,"#a5a9ac");
   for(let i=0;i<4;i++)rect(x+dx+1,y-5-i*8,2,2,"#2a2739")
 }
 rect(x-16,y-38,32,4,"#32273a");
 for(let j=-14;j<=12;j+=6)line(x+j,y-38,x+j-2,y-36,"#efad43",2);
 rect(x-7,y-44,14,6,ink);rect(x-5,y-43,10,4,lamp);
 if(open){
   rect(x-9,y-1,18,1,lamp);rect(x-4,y-42,8,1,ivory);
   if(d.cd<.35){rect(x-4,y-18,3,2,lamp);rect(x+1,y-18,3,2,lamp)}
 }
}
function item(e,t,compact=false){
 const {x,y,kind}=e;
 if(kind==="barrel"){
   box(x-8,y-19,16,19,ink,1);rect(x-6,y-17,12,15,"#ac2034");rect(x-5,y-17,7,15,"#f03d28");
   rect(x-7,y-16,14,2,"#ff9352");rect(x-7,y-5,14,2,"#712238");skull(x,y-10,ivory)
 }else if(kind==="mine"){
   box(x-7,y-6,15,6,ink);rect(x-6,y-4,12,3,"#ac4541");rect(x-3,y-8,6,4,Math.sin(t*11+x*.07)>0?pink:gold);
   for(let j=-1;j<2;j++)rect(x+j*5-1,y-3,2,2,gold)
 }else if(kind==="cage"){
   rect(x-15,y-34,31,34,ink);rect(x-13,y-31,27,28,"#493b59");
   soldier({id:e.hero,x,y:y-2,ground:true,vx:0},t,true);
   for(let i=-2;i<=2;i++){rect(x-1+i*6,y-33,3,31,ink);rect(x-1+i*6,y-33,1,31,"#93acc3")}
   for(let j of [-33,-4]){rect(x-14,y+j,29,3,"#91a0ad");rect(x-14,y+j,29,1,ivory)}
   rect(x+6,y-16,8,9,ink);rect(x+7,y-15,6,6,gold);
   if(compact)return;
   let top=y-54+round(Math.sin(5*t)*2);box(x-17,top,35,14,ink);letters("+1 UP",x,top+3,1,gold,"center",.5);
   rect(x-2,top+14,5,2,ink);rect(x,top+16,1,1,ink)
 }else{
   box(x-11,y-16,22,16,ink);rect(x-9,y-14,18,12,"#267567");rect(x-9,y-14,18,2,mint);
   rect(x-4,y-9,9,3,ivory);rect(x-1,y-12,3,9,ivory);rect(x-9,y-4,18,1,mint)
 }
}

const stoneColors=[
 ["#312334","#664340","#a2684d"],["#42263c","#9a4945","#ee8951"],["#1d2247","#475889","#86aee2"]
];
const shardColors=[null,null,["#47303e","#835d58","#d89775"],["#253042","#576b82","#bac5c9"],
 ["#583024","#b36932","#ffc671"],["#544336","#be7c4d","#ffe293"],
 ["#382d3d","#775460","#ba9195"],["#281f36","#4e3c53","#886779"]];
function debris(e,theme){
 const [dark,mid,bright]=shardColors[e.material]||stoneColors[theme];
 const prop=e.life/e.max;
 ctx.save();ctx.translate(round(e.x),round(e.y));
 if(e.type==="fracture"){
   const k=e.seed%4;
   rect(0,0,16,16,dark);rect(1,1,14,13,mid);rect(1,1,14,2,bright);
   line(4+k,0,9,6,ink,2);line(9,6,6,10,ink,2);line(6,10,9+k,15,ink,2);
   if(prop<.75){line(0,6,7,8,ink,2);line(8,8,15,4+k,ink,2)}
   if(prop<.38){line(1,13,7,10,ink,2);line(10,9,15,12,ink,2)}
 }else{
   ctx.translate(4,4);
   ctx.rotate(Math.round((e.max-e.life)*e.spin*5)/5);
   const s=clamp(e.life*6,0,1);
   ctx.scale(s,s);
   const w=e.part===0?9:7,h=e.part===3?5:8;
   box(-4,-4,w,h,dark,1);rect(-3,-4,w-3,h-2,mid);
   rect(-3,-4,w-4,1,bright);rect(-4,0,2,3,mid);
   if(e.life<.3){
     const split=round((.3-e.life)*22);
     rect(3+split,1,3,2,mid);rect(-5-split,-4,2,2,bright);
     rect(-1,-1,4,2,dark)
   }
 }
 ctx.restore()
}
function effects(g){
 for(let b of g.shots){
   let x=b.x,y=b.y,s=b.size||1,r=Math.atan2(b.vy,b.vx),l=b.hero===11?38:b.hostile?7:11;
   line(x,y,x-Math.cos(r)*l,y-Math.sin(r)*l,b.hostile?"#94183b":b.color,s);
   if(b.hostile)disk(x,y,s+2,ink);
   disk(x,y,s+1,b.color);rect(x-1,y-1,3,2,"#ffffe5")
 }
 for(let e of g.effects){
   let {x,y,type:k,r,color:c}=e,life=e.life/e.max,v=1-life;
   if(k==="blast"){
     let radius=r*Math.min(1,v*6)*(.66+life*.42);
     for(let i=0;i<8;i++){
       let a=i*2.4,px=x+Math.cos(a)*radius*.6,py=y+Math.sin(a)*radius*.6-v*19;
       disk(px,py,radius*.47,life<.34?"#473242":"#9f3027");
       disk(px,py,radius*.4,life<.34?"#795452":"#fc5721");
       disk(px,py,radius*.29*life,"#ffcf19")
     }
     disk(x,y,radius*life,gold);disk(x,y,radius*life*.8,"#fff4a2");disk(x,y,radius*life*.46,"#fff")
   }else if(k==="fracture"||k==="rubble"){
     debris(e,g.m.region)
   }else if(k==="chip")rect(x,y,e.size,e.size,c);
   else if(k==="trail"||k==="smoke"){ctx.globalAlpha=life*.57;box(x-5,y-4,10,k==="trail"?14:7,c||"#765865");ctx.globalAlpha=1}
   else if(k==="score")letters(e.text,x,y,1,gold,"center",0,1);
   else if(k==="warning"){ctx.globalAlpha=.32;rect(x-7,0,14,y,pink);ctx.globalAlpha=1;letters("!",x,y-36,2,ivory,"center",1,2)}
   else if(k==="bolt"){line(x,y,e.x2,e.y2,c,3);line(x,y,e.x2,e.y2,ivory)}
   else if(k==="beam"){rect(x-life*15,0,30*life,y,c);rect(x-life*8,0,16*life,y,ivory)}
   else if(k==="pulse")for(let i=0;i<120;i++)rect(x+Math.cos(i*.05236)*r*v,y+Math.sin(i*.05236)*r*v,3,3,c)
 }
}
function hud(g){
 let p=g.p,h=heroes[p.id],boss=g.boss;
 box(8,8,146,39,ink,3);box(10,10,33,34,"#3d375d");
 ctx.save();ctx.translate(26,40);ctx.scale(1.75,1.75);heroHead(p.id,0,0);ctx.restore();
 letters(h.name,48,13,1.5,ivory,"left",.5);
 for(let i=0;i<3;i++)heart(49+i*10,27,i<p.hp?pink:"#574056");
 letters("x"+(1+g.stack.length),83,27,1,gold,"left",.5);
 for(let i=0;i<3;i++){let x=118+i*10;rect(x,26,6,7,i<p.ammo?gold:"#544264");rect(x+1,24,4,2,i<p.ammo?ivory:"#544264")}
 letters(h.power,48,36,1,"#9cdaf5","left");
 box(161,8,255,26,ink);letters(pad(g.index+1)+" / "+g.m.name,169,13,1,ivory,"left",.5);
 const secs=Math.floor(g.clock);letters(pad(Math.floor(secs/60))+":"+pad(secs%60),407,13,1,gold,"right",.5);
 rect(169,26,234,3,"#514362");
 let width=clamp(234*p.x/g.end,0,234);
 rect(169,26,width,3,mint);
 for(let i=0;i<4;i++)rect(168+234*g.flags[i].x/g.end,24,4,7,g.cp>i?gold:"#a793b2");
 skull(407,27,pink);
 box(423,8,57,25,ink);skull(435,20,ivory);letters(String(Object.values(g.kills).reduce((a,b)=>a+b,0)),451,15,1.5,gold,"left",.5);
 if(boss.active&&!boss.dead){
   box(165,297,246,21,ink);letters(g.m.target,288,300,1,ivory,"center",.5);
   rect(171,310,234,4,"#572c48");rect(171,310,234*boss.hp/boss.max,4,pink)
 }
 if(g.toastTime>0){
   let w=g.toast.length*9+24;box(288-w/2,46,w,21,ink);
   letters(g.toast,288,51,1.5,gold,"center",.5)
 }
 if(!p.dashCD)return;
 rect(10,48,142,2,"#393251");rect(10,48,142*(1-p.dashCD/.8),2,mint)
}
function world(g){
 const cam=g.camera,t=g.clock,theme=g.m.region;
 rect(0,0,W,H,"#455781");
 if(skyImg.naturalWidth){
   let sh=Math.floor(skyImg.naturalHeight/3)-5,sy=round(skyImg.naturalHeight*theme/3)+2;
   let w=966,bx=round(cam.x*.145)%(w*2),by=round(-clamp(cam.y-64,0,145)*.11);
   for(let i=0;i<3;i++){
     ctx.save();ctx.translate(w*i-bx+(i%2?w:0),by);ctx.scale(i%2?-1:1,1);
     ctx.drawImage(skyImg,0,sy,skyImg.naturalWidth,sh,0,0,w,340);ctx.restore()
   }
   if(g.index%5){ctx.globalAlpha=.045*(g.index%5);rect(0,0,W,H,["#552897","#fe4017","#ec86df"][theme]);ctx.globalAlpha=1}
 }
 for(let i=0;i<4;i++){
   let x=((i*261+180+t*16-cam.x*.24)%970+970)%970-100;
   let y=66+Math.sin(t*.65+i)*4+i*7;
   line(x-3,y-1,x,y+round(Math.sin(t*8+i)*2),"#234160");line(x,y+round(Math.sin(t*8+i)*2),x+3,y-1,"#234160")
 }
 ctx.save();
 ctx.translate(round(-cam.x+g.shake*(Math.random()-.5)),round(-cam.y+g.shake*(Math.random()-.5)));
 decorate(g,t);terrain(g,Math.floor(cam.x/T)-1,Math.ceil((cam.x+W)/T)+1);
 for(let d of g.doors)if(!d.dead&&Math.abs(d.x-cam.x-W/2)<W*.55)doorway(d,t);
 for(let e of g.props)if(!e.dead&&Math.abs(e.x-cam.x-W/2)<W*.56)item(e,t);
 for(let a of g.units){
   if(a.dead||Math.abs(a.x-cam.x-W/2)>W*.65)continue;
   if(a.w>15)vehicle(a,t);else soldier(a,t);
   if(a.ready){
     box(a.x-5,a.y-a.h-15,11,12,"#b4233f");letters("!",a.x,a.y-a.h-13,1,ivory,"center",1);
     if(a===g.boss&&a.ax){let x=a.ax,y=a.ay;rect(x-7,y,15,1,pink);rect(x,y-7,1,15,pink)}
   }
 }
 if(!g.revive){
   let p=g.p;
   soldier(p,t,true);
   if(t<7||p.inv>0){
     let x=p.x,y=p.y-44;box(x-10,y,21,12,ink);letters("P1",x,y+2,1,gold,"center",1);
     rect(x-3,y+12,7,2,ink);rect(x-1,y+14,3,2,ink)
   }
 }
 effects(g);
 ctx.restore();
 if(g.p.hurt>0){ctx.globalAlpha=g.p.hurt;rect(0,0,W,H,pink);ctx.globalAlpha=1}
 hud(g)
}
