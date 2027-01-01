"use strict";
// Fixed-step simulation. All positions are world pixels, with actors anchored at the feet.
const step=1/120;
class Run {
 constructor(index,sound=()=>{}) {
   Object.assign(this,makeLevel(index));
   this.originalTiles=this.tiles.slice();
   this.sound=sound;this.clock=0;this.camera={x:0,y:0};
   this.stack=[];this.cp=0;this.kills={};this.score=0;this.rescues=0;this.deaths=0;this.blocks=0;
   this.shots=[];this.effects=[];this.zones=[];this.timers=[];this.shake=0;this.toastTime=0;
   this.state="live";this.spawn(index%heroes.length,3);
 }
 spawn(id,ammo){
   const at=this.cp?this.flags[this.cp-1]:this.start;
   const xx=Math.floor(at.x/T), yy=at.y/T;
   // Reinstate only lost footholds in the current stretch. Preserve craters and kills.
   if(this.deaths){
     const end=this.flags[this.cp]?.x??this.cols*T;
     for(let i=xx;i<end/T;i++){
       let j=ROWS-1;
       while(j>=0&&!this.tile(i,j))j--;
       if(j>=0)continue;
       for(let row=0;row<ROWS;row++){
         const u=row*this.cols+i;
         this.tiles[u]=this.originalTiles[u];
       }
     }
     for(let w of this.wires)if(w.x>=at.x&&w.x<end)w.dead=false;
   }
   for(let i=xx-2;i<=xx+2;i++){
     this.tiles[yy*this.cols+i]=1;
     for(let j=yy-2;j<yy;j++)this.tiles[j*this.cols+i]=0;
   }
   this.p={x:at.x,y:at.y,w:6,h:22,vy:0,vx:0,face:1,ground:true,id,hp:3,ammo,
     hurt:0,inv:1.65,dash:0,dashCD:0,fast:0,fire:0,special:0,air:0,jump:0,
     walk:0,wall:0,ladder:false,zip:null,detach:0,boost:0,blade:0};
   this.follow(1);this.shots=this.shots.filter(b=>!b.hostile);
 }
 follow(speed){
   let p=this.p,c=this.camera;
   const x=clamp(p.x-W*(p.face>0?.36:.59),0,this.cols*T-W);
   c.x+=(x-c.x)*speed;
   c.y+=(clamp(p.y-H*.69,0,ROWS*T-H)-c.y)*speed;
 }
 tile(x,y){return x<0||x>=this.cols||y<0||y>=ROWS?0:this.tiles[x+this.cols*y]}
 solid(x,y){let v=this.tile(Math.floor(x/T),Math.floor(y/T));return v!==0&&v!==5}
 vertical(a,x){
   for(let yy=a.y-1;yy>a.y-a.h;yy-=7)if(this.solid(x,yy))return true;
   return this.solid(x,a.y-a.h+.1)
 }
 horizontal(a,y,top){
   const samples=Math.ceil(2*a.w/T);
   for(let n=0;n<=samples;n++){
     let x=a.x-a.w+.05+(2*a.w-.1)*n/samples;
     if(this.solid(x,y))return true;
     let i=Math.floor(x/T),j=Math.floor(y/T);
     if(top&&this.tile(i,j)===5&&!this.tile(i,j-1)&&a.y<=j*T+.01)return true;
   }
   return false
 }
 canHop(p,d){
   // Check the space above the player as well as above the step.
   const front=p.x+d*(p.w+3);
   if(!this.solid(front,p.y-1)||p.y<p.h+22)return false;
   for(let y=p.y-T-1;y>=p.y-p.h-22;y-=3){
     if(this.solid(front,y)||this.horizontal(p,y,false))return false;
   }
   return true
 }
 move(a,dt,gravity=805){
   a.vy=Math.min(465,a.vy+gravity*dt);
   let nx=clamp(a.x+a.vx*dt,a.w,this.cols*T-a.w),f=Math.sign(a.vx);
   a.wall=0;
   if(f&&this.vertical(a,nx+f*a.w)){
     a.wall=f;a.vx=0;nx=(Math.floor((nx+f*a.w)/T)+(f<0?1:0))*T-f*(a.w+.01);
   }
   a.x=nx;a.ground=false;
   let ny=a.y+a.vy*dt;
   if(a.vy>=0&&this.horizontal(a,ny,true)){
     a.ground=true;a.vy=0;ny=Math.floor(ny/T)*T
   }else if(a.vy<0&&this.horizontal(a,ny-a.h,false)){
     a.vy=0;ny=(Math.floor((ny-a.h)/T)+1)*T+a.h+.01;
   }
   a.y=Math.max(a.h,ny);
 }
 say(text,time=1.6){this.toast=text;this.toastTime=time}
 fx(x,y,type,life,options={}){this.effects.push({x,y,type,life,max:life,vx:0,vy:0,...options})}
 dust(x,y,color,n,s=110){
   for(let i=0;i<n;i++)this.fx(x,y,"chip",.15+Math.random()*.45,{vx:(Math.random()-.5)*s*2,vy:-Math.random()*s*1.7,color,size:1+Math.random()*3})
 }
 later(t,fn){this.timers.push({t,fn})}
 tick(keys={},press={},dt=step){
   if(this.state!=="live")return;
   this.clock+=dt;this.shake=Math.max(0,this.shake-dt*25);this.toastTime-=dt;
   for(let i=this.effects.length-1;i>=0;i--){
     const e=this.effects[i]; e.life-=dt;e.x+=e.vx*dt;e.y+=e.vy*dt;
     if(e.type==="chip")e.vy+=440*dt;
     if(e.type==="rubble"){
       e.vy+=610*dt;
       if(!e.bounced&&e.vy>0&&this.solid(e.x+3,e.y+6)){
         e.y=Math.floor((e.y+6)/T)*T-6;
         e.vy*=-.33;e.vx*=.62;e.bounced=true;e.life=Math.min(e.life,.26)
       }
     }
     if(e.type==="fracture"&&e.life<=0)this.scatterTile(e);
     if(e.life<=0)this.effects.splice(i,1)
   }
   if(this.done){
     this.done-=dt;
     if(this.done<=0)this.state="won";
     return;
   }
   if(this.revive){
     this.revive-=dt;
     if(this.revive<=0){
       this.revive=0;
       if(!this.stack.length){this.state="lost";return}
       let r=this.stack.pop();this.spawn(r.id,r.ammo);this.say(heroes[r.id].name+" returns");this.sound("save")
     }
     return;
   }
   for(let i=this.timers.length-1;i>=0;i--){
     let event=this.timers[i];event.t-=dt;
     if(event.t<=0){this.timers.splice(i,1);event.fn()}
   }
   if(this.structuralDamage){
     this.structuralDamage=false;this.checkBuildings()
   }
   this.player(keys,press,dt);
   this.follow(1-Math.exp(-dt*7));
   let p=this.p;
   this.updateDoors(dt);
   for(let a of this.units){
     if(a.dead||Math.abs(a.x-p.x)>W*.93)continue;
     this.ai(a,dt);
   }
   for(let e of this.props){
     if(e.dead||Math.abs(e.x-p.x)>W*.8)continue;
     if(!this.solid(e.x,e.y+.1)){
       e.vy+=dt*805;e.y+=e.vy*dt;
       if(this.solid(e.x,e.y)){e.y=Math.floor(e.y/T)*T;e.vy=0}
       if(e.y>ROWS*T+30)e.dead=true;
     }
     if(this.revive||Math.abs(e.x-p.x)>14||p.y<e.y-(e.kind==="mine"?4:21)||p.y>e.y+21)continue;
     if(e.kind==="cage"){
       e.dead=true;this.stack.push({id:p.id,ammo:p.ammo});this.rescues++;
       Object.assign(p,{id:e.hero,hp:3,ammo:3,inv:1.35,boost:0,blade:0,special:0,fire:0});
       this.dust(e.x,e.y-14,"#ffe559",16);
       this.say(heroes[p.id].name+"   +1 life");this.sound("save")
     } else if(e.kind==="supply"&&(p.ammo<3||p.hp<3)){
       p.ammo=3;p.hp=3;e.dead=true;this.say("Health + specials full");this.sound("save");
     } else if(e.kind==="mine"&&Math.abs(e.x-p.x)<10)this.ignite(e,.08);
   }
   if(this.cp<4&&p.x>=this.flags[this.cp].x-4&&!this.revive){
     this.cp++;this.say("Checkpoint "+this.cp+" / 4");this.sound("save");
     p.hp=3;
   }
   for(let i=this.zones.length-1;i>=0;i--){
     let z=this.zones[i];z.t-=dt;z.cd-=dt;
     if(z.cd<=0){
       z.cd=.3;for(let a of this.near(z.x,z.y,z.r))this.hit(a,2);
       this.dust(z.x+(Math.random()-.5)*90,z.y+12,"#a8ec34",10,45);
     }
     if(z.t<=0)this.zones.splice(i,1)
   }
   for(let i=this.shots.length-1;i>=0&&!this.done;i--)if(!this.projectile(this.shots[i],dt))this.shots.splice(i,1);
   if(this.effects.length>650)this.effects.splice(0,this.effects.length-650)
 }
 player(k,t,dt){
   let p=this.p,d=(k.right?1:0)-(k.left?1:0);
   for(let a of ["inv","hurt","dash","dashCD","fast","fire","special","jump","air","detach","boost","blade"])p[a]=Math.max(0,p[a]-dt);
   if(d&&!p.dash)p.face=d;
   if(t.dash&&!p.dashCD){
     p.dash=.17;p.fast=.50;p.dashCD=.8;p.zip=null;p.ladder=false;p.detach=.2;this.sound("dash");
     if(!p.ground)p.vy=Math.min(0,p.vy);
   }
   if(t.up)p.jump=.115;
   let i=Math.floor(p.x/T),j=Math.floor((p.y-1)/T);
   let on=this.tile(i,j)===5||this.tile(i,Math.floor((p.y-12)/T))===5,down=this.tile(i,Math.floor((p.y+2)/T))===5;
   if(!p.zip&&!p.detach&&!d&&((k.down&&down)||(k.up&&on))&&!p.dash)p.ladder=true;
   if(p.ladder&&(d||(!on&&!down)))p.ladder=false;
   if(p.zip){
     let w=p.zip;p.x+=dt*246;p.y=w.y+(p.x-w.x)*(w.y2-w.y)/(w.x2-w.x)+24;p.face=1;p.vx=246;p.vy=0;p.ground=false;
     if(t.up||k.down||p.x>=w.x2-5||w.dead){
       p.zip=null;p.detach=.37;p.vy=t.up?-295:-85;p.fast=.31;p.jump=0
     }
   }else if(p.ladder){
     p.x=(i+.5)*T;p.vy=(k.up?-1:k.down?1:0)*99;p.vx=0;p.jump=0;
     p.y+=p.vy*dt;p.walk+=dt*12;
     if(p.vy<0&&this.tile(i,Math.floor((p.y-.2)/T))!==5){p.y=Math.round(p.y/T)*T;p.ladder=false;p.ground=true;p.vy=0}
     if(p.vy>0&&this.solid(p.x,p.y)){p.y=Math.floor(p.y/T)*T;p.ladder=false;p.ground=true;p.vy=0}
   }else{
     if(p.ground)p.air=.092;
     let sticking=!p.ground&&d&&this.vertical(p,p.x+d*(p.w+1));
     if(p.jump&&(p.air||sticking)){
       p.vy=sticking?-278:-334;p.air=0;p.jump=0;p.ground=false;this.sound("jump");
       this.dust(p.x,p.y,"#ffe6a3",4,37)
     }else if(p.ground&&d&&!k.down&&this.canHop(p,d)){
       p.vy=-190;p.ground=false;p.air=0;
       this.dust(p.x,p.y,"#ffe6a3",2,22)
     }else if(sticking&&p.vy>0){
       if(k.up){p.vy=-221;this.sound("knife")}
       else p.vy=Math.min(p.vy,38)
     }
     const target=p.blade?p.face*285:p.dash?p.face*262:d*(p.fast?194:132);
     p.vx+=clamp(target-p.vx,-dt*(p.dash?6000:1450),dt*(p.dash?6000:1450));
     if(p.dash||p.blade)this.fx(p.x,p.y-12,"trail",.13,{color:heroes[p.id].color});
     this.move(p,dt);
     if(p.ground)p.walk+=Math.abs(p.vx)*dt*.09;
     if(!p.detach&&!p.ground&&!k.down)for(let w of this.wires){
       if(w.dead||p.x<w.x-6||p.x>w.x2-12)continue;
       const height=w.y+(p.x-w.x)*(w.y2-w.y)/(w.x2-w.x);
       if(p.y-height>=9&&p.y-height<=35){p.zip=w;p.jump=0;this.sound("knife");break}
     }
   }
   if(p.y>ROWS*T+20){this.hurt(9,true);return}
   if(this.boss.active&&!this.boss.dead)p.x=Math.min(p.x,this.end+48);
   if(p.blade)for(let a of this.near(p.x,p.y-11,29))if(!a.cut||this.clock-a.cut>.4){a.cut=this.clock;this.hit(a,12)}
   if((k.fire||t.fire)&&!p.fire)this.fire(k);
   if(t.special&&!p.special&&p.ammo>0)this.special();
 }
 hurt(amount,fall=false){
   let p=this.p;if(this.done||this.revive||(!fall&&p.inv))return;
   p.hp-=amount;p.inv=1.2;p.hurt=.23;this.shake=4;this.sound("hurt");
   if(p.hp<=0){
     this.dust(p.x,p.y-14,"#ff485c",21);this.deaths++;this.revive=.92;
     this.say(this.stack.length?"Bro down":"Squad down",.85)
   }
 }
 near(x,y,r){
   return this.units.filter(a=>!a.dead&&(a!==this.boss||a.active)&&dist(a.x-x,a.y-a.h/2-y)<r+a.w)
 }
 hit(a,n){
   if(a.dead||a===this.boss&&!a.active)return;
   a.hp-=n;a.hit=.095;
   this.dust(a.x,a.y-a.h*.55,"#ffad4a",3,48);
   if(a.hp>0)return;
   a.dead=true;this.kills[a.kind]=(this.kills[a.kind]||0)+1;
   this.dust(a.x,a.y-12,"#e63750",14);
   const points=a===this.boss?1000:a.kind==="truck"?300:100;
   this.score+=points;
   this.fx(a.x,a.y-a.h,"score",.65,{text:"+"+points,vy:-27});
   if(a===this.boss){
     this.done=2.25;this.shots.length=0;this.sound("boom");
     this.shake=8;this.say("Target eliminated",2);
     for(let i=0;i<9;i++)this.fx(a.x+(Math.random()-.5)*69,a.y-Math.random()*a.h,"blast",.35+i*.11,{r:20+Math.random()*30});
   }else if(a.kind==="truck"||a.kind==="runner")this.blast(a.x,a.y-12,a.kind==="truck"?46:32,6,true);
   else this.sound("hit");
 }
 updateDoors(dt){
   for(const door of this.doors){
     if(door.dead)continue;
     const {x,y,col,row}=door;
     if(!this.solid(x,y+1)||!this.back[(row-1)*this.cols+col]||!this.back[(row-2)*this.cols+col]){
       door.dead=true;continue
     }
     if(door.sent===door.wave.length||Math.abs(x-this.p.x)>245||Math.abs(y-this.p.y)>141)continue;
     if(!door.active){door.active=true;door.cd=.55;this.sound("fuse")}
     door.cd-=dt;
     if(door.cd>0||Math.abs(x-this.p.x)<23&&Math.abs(y-this.p.y)<30)continue;
     const troop=newUnit(door.wave[door.sent++],x,y,this.index,.42);
     troop.dir=troop.face=x>this.p.x?-1:1;
     troop.ground=true;troop.emerged=this.clock;
     this.units.push(troop);door.cd=1.18;
     this.dust(x,y-2,"#9b8791",5,36);
   }
 }
 checkBuildings(){
   for(const house of this.buildings){
     const {left,base,width,height}=house,roof=base-height-1;
     if(!house.dirty)continue;
     house.dirty=false;
     // Carry load up each column. A neighboring post can brace a short
     // overhang, but that overhang cannot hold up an entire missing wing.
     const load=new Uint8Array(width+2);
     for(let n=1;n<=width;n++)if(this.tile(left+n-1,base))load[n]=3;
     for(let j=base-1;j>=roof;j--){
       const present=n=>{
         const u=left+n-1+j*this.cols;
         return (j===roof||n>0&&n<=width)&&(this.tiles[u]||this.back[u])&&!house.loose.has(u);
       };
       for(let n=0;n<load.length;n++)if(!present(n))load[n]=0;
       for(let n=1;n<load.length;n++)if(present(n)&&load[n-1]>1)load[n]=Math.max(load[n],load[n-1]-1);
       for(let n=width;n>=0;n--)if(present(n)&&load[n+1]>1)load[n]=Math.max(load[n],load[n+1]-1);
       for(let n=0;n<load.length;n++){
         if(!present(n)||load[n])continue;
         const i=left+n-1,u=i+j*this.cols;
         house.loose.add(u);
         this.later(.055*(base-j)+.018*(n%3),()=>{
           house.loose.delete(u);
           this.breakTile(i,j,4);
         })
       }
     }
   }
 }
 scatterTile(e){
   const rand=seeded(e.seed);
   for(let n=0;n<4;n++){
     const sx=n%2,sy=n>>1;
     const vx=(sx?1:-1)*(15+rand()*42)+e.push;
     this.fx(e.x+sx*8,e.y+sy*8,"rubble",.48+rand()*.32,{
       vx,vy:sy*55-45-rand()*95+e.drop,material:e.material,part:n,spin:(rand()-.5)*12
     })
   }
 }
 breakTile(i,j,force=1,source=null){
   if(i<0||j<0||i>=this.cols||j>=ROWS)return;
   const u=i+j*this.cols,v=this.tiles[u],wall=this.back[u];
   if(!v&&(!wall||force<2)||v===5&&force<2)return;
   if((v===2||v===3)&&force<2){this.tiles[u]=6;return}
   if(force>1)this.back[u]=0;
   this.tiles[u]=0;this.blocks++;
   for(const h of this.buildings)if(i>=h.left-1&&i<=h.left+h.width&&j>=h.base-h.height-1&&j<=h.base){
     h.dirty=true;this.structuralDamage=true;
   }
   const x=i*T,y=j*T;
   const push=source?clamp((x+8-source.x)*1.6,-70,70):0;
   this.fx(x,y,"fracture",.065+(u%5)*.014,{
     seed:u,material:v||7,push,drop:force===4?80:source?-24:0
   });
 }
 ignite(e,delay=.04){
   if(e.dead)return;e.dead=true;
   this.later(delay,()=>this.blast(e.x,e.y-6,e.kind==="mine"?34:52,8,true))
 }
 blast(x,y,r,damage,danger=false){
   this.shake=Math.max(this.shake,r/10);this.sound("boom");
   this.fx(x,y,"blast",.38,{r});this.dust(x,y,"#ffb832",19,130);
   // Extend the crater without extending the lethal radius.
   const reach=r*1.22,source={x,y};
   for(let i=Math.floor((x-reach)/T);i<=(x+reach)/T;i++)for(let j=Math.floor((y-reach)/T);j<=(y+reach)/T;j++)
     if(dist(i*T+8-x,j*T+8-y)<reach)this.breakTile(i,j,3,source);
   for(let a of this.near(x,y,r))this.hit(a,damage);
   for(let e of this.props)if(!e.dead&&(e.kind==="barrel"||e.kind==="mine")&&dist(e.x-x,e.y-7-y)<r+12)this.ignite(e,.095);
   for(let w of this.wires)if(dist(x-w.x,y-w.y)<r||dist(x-w.x2,y-w.y2)<r)w.dead=true;
   if(danger&&dist(this.p.x-x,this.p.y-11-y)<r+3)this.hurt(2)
 }
 shoot(x,y,vx,vy,opts={}){
   this.shots.push({x,y,vx,vy,life:2.8,color:"#fff862",dmg:1,gravity:0,hit:[],...opts})
 }
 fire(k){
   let p=this.p,h=heroes[p.id],id=p.id,x=p.x,y=p.y-12;
   // Chip a shoulder-height opening when firing directly into a wall.
   // This prevents a one-tile slit from trapping a taller actor under a low roof.
   if(!k.down&&!k.aim&&this.vertical(p,x+p.face*(p.w+3))){
     const i=Math.floor((x+p.face*(p.w+3))/T);
     const top=Math.floor((p.y-p.h)/T),bottom=Math.floor((p.y-1)/T);
     for(let j=top;j<=bottom;j++)this.breakTile(i,j,h.dmg);
     p.fire=Math.min(.22,h.delay);p.angle=0;p.flash=this.clock;
     this.sound("knife");return
   }
   const angle=k.down&&!p.ladder?Math.PI/2:k.aim?-Math.PI/2:0;
   p.fire=h.delay*(p.boost?.5:1);p.angle=angle;p.flash=this.clock;
   let num=id===4?5:id===8?3:id===10?2:1, speed=[490,285,610,420,430,280,495,440,340,245,530,820][id];
   for(let u=0;u<num;u++){
     const a=angle+(u-(num-1)/2)*(id===4?.106:id===8?.13:0);
     const offset=id===10?(u-.5)*5:0;
     this.shoot(x+p.face*Math.cos(a)*5-offset*Math.sin(a),y+Math.sin(a)*5+offset*Math.cos(a),Math.cos(a)*speed*p.face,Math.sin(a)*speed,{
       life:h.range/speed,dmg:h.dmg,color:id===0?"#ffec70":h.color,hero:id,boom:id===1?25:0,
       size:[1,3,2,2,1,3,2,2,2,4,1,2][id],pierce:id===11?4:id===3||id===2?1:0
     })
   }
   this.sound(id===1||id===4||id===11?"heavy":id===2||id===6||id===7?"laser":"fire")
 }
 special(){
   let p=this.p,x=p.x,y=p.y-14,f=p.face,h=heroes[p.id],c=h.color;
   p.ammo--;p.special=.55;this.sound("power");this.say(h.power,1.1);
   const list=this.near(x,y,282).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x));
   const target=list.find(a=>(a.x-x)*f>0)||list[0];
   switch(p.id){
     case 0:
       for(let i=0;i<6;i++)this.later(i*.12,()=>this.shoot(x+(55+i*44)*f,y-193,0,444,{boom:39,dmg:7,size:4,color:c}));break;
     case 1:
       for(let i=0;i<7;i++)this.shoot(x,y,f*(65+i*33),-185-i*9,{gravity:635,boom:37,dmg:5,color:c,size:3,bounce:1,life:1.05});break;
     case 2:
       for(let i=-5;i<=5;i++)this.shoot(x,y,600*f,i*84,{dmg:5,pierce:6,size:3,color:c,life:.7});break;
     case 3:
       for(let i=0;i<5;i++)this.shoot(x,y-i*13,375*f,0,{dmg:5,pierce:20,size:8,color:c,life:.8});break;
     case 4:
       for(let i=0;i<6;i++)this.later(i*.075,()=>this.shoot(x,y,f*480,0,{pierce:2,dmg:3,color:c,size:2,life:.8}));break;
     case 5:
       this.zones.push({x:target?target.x:x+85*f,y:target?target.y-12:y,r:67,t:3,cd:0});break;
     case 6:case 7:
       for(let a of list){
         this.fx(x,y,"bolt",.29,{x2:a.x,y2:a.y-a.h/2,color:c});
         if(p.id===7)a.freeze=a===this.boss?1.5:5;
         this.hit(a,p.id===6?12:6);
       }
       this.fx(x,y,"pulse",.39,{r:246,color:c});
       this.shots=this.shots.filter(b=>!b.hostile);break;
     case 8:p.blade=.48;p.dash=.48;p.inv=.85;p.vy=-85;break;
     case 9:
       for(let i=0;i<12;i++)this.later(i*.07,()=>this.shoot(x,y,f*(66+15*i),-325,{gravity:752,boom:26,dmg:4,size:4,color:c}));break;
     case 10:p.inv=p.boost=3;break;
     case 11:{
       let tx=target?target.x:x+f*170,ty=target?target.y-12:y;
       this.fx(tx,ty,"beam",.45,{color:c});this.blast(tx,ty,55,20);break;
     }
   }
 }
 projectile(b,dt){
   dt=Math.min(dt,b.life);
   b.life-=dt;b.vy+=b.gravity*dt;
   b.x+=b.vx*dt;b.y+=b.vy*dt;
   let p=this.p,impact=b.life<=0;
   if(b.boom&&Math.random()<.43)this.fx(b.x,b.y,"smoke",.26,{vy:-16});
   if(this.solid(b.x,b.y)){
     if(b.bounce>0&&b.life>0){
       b.y-=b.vy*dt;b.x-=b.vx*dt;b.vy=-Math.abs(b.vy)*.51;b.bounce--;return true
     }
     if(!b.boom){
       this.breakTile(Math.floor(b.x/T),Math.floor(b.y/T),b.dmg);
       if(b.pierce>0)b.pierce--;else return false
     }else impact=true;
   }
   for(let e of this.props){
     if(e.dead||!(e.kind==="barrel"||e.kind==="mine")||Math.abs(b.x-e.x)>8||b.y>e.y+1||b.y<e.y-(e.kind==="mine"?6:17))continue;
     this.ignite(e);impact=true;break;
   }
   if(b.hostile){
     if(!p.inv&&Math.abs(b.x-p.x)<p.w+2&&b.y>p.y-p.h&&b.y<p.y){
       if(!b.boom)this.hurt(1);impact=true
     }
   }else{
     for(let a of this.units){
       if(a.dead||a===this.boss&&!a.active||Math.abs(b.x-a.x)>a.w+(b.size||1)||b.y>a.y+2||b.y<a.y-a.h-(b.size||1)||b.hit.includes(a))continue;
       if(!b.boom){
         this.hit(a,b.dmg);b.hit.push(a);
         if(b.hero===7)a.freeze=a===this.boss?.08:.32;
         if(b.hero===6){let other=this.near(a.x,a.y-10,59).find(e=>e!==a);if(other){this.hit(other,1);this.fx(a.x,a.y-10,"bolt",.12,{x2:other.x,y2:other.y-10,color:b.color})}}
       }
       if(b.pierce>0)b.pierce--;else{impact=true;break}
     }
   }
   if(impact&&b.boom)this.blast(b.x,b.y,b.boom,b.dmg,b.hostile);
   return !impact
 }
}

function shotRange(kind,boss=false){
 return T*(boss?20:kind==="rocket"||kind==="grenade"?16:kind==="scatter"?8:13)
}
// Aiming cues stay fixed during the wind-up, leaving room to dodge.
Run.prototype.aim=function(a,kind,spread=0,offset=0){
 const x=a.x,y=a.y-a.h*.55,dx=a.ax-x,dy=a.ay-y;
 const bomb=kind==="grenade",rocket=kind==="rocket",speed=(rocket?122:167)+this.index*2.8;
 const range=shotRange(kind,a===this.boss);
 const ang=Math.atan2(!bomb&&Math.abs(dy)<T*.7?0:dy,dx)+offset,flight=clamp(Math.abs(dx)/172,.57,1.34);
 for(let i=-spread;i<=spread;i++){
   let v=ang+i*.19;
   this.shoot(x,y,bomb?dx/flight:speed*Math.cos(v),bomb?dy/flight-274*flight:speed*Math.sin(v),
     {hostile:true,dmg:rocket?4:bomb?3:1,boom:rocket?33:bomb?29:0,size:rocket||bomb?3:2,
       gravity:bomb?548:0,color:rocket?"#ff873d":"#ff4135",life:bomb?flight+.1:range/speed})
 }
 this.sound(rocket||bomb?"heavy":"enemy");
};
Run.prototype.ai=function(a,dt){
 const p=this.p,k=a.kind,dx=p.x-a.x,dy=p.y-a.y,f=dx<0?-1:1,d=Math.abs(dx);
 a.hit-=dt;a.freeze-=dt;
 if(a.freeze>0)return;
 const boss=a===this.boss;
 if(!a.active){
   if(boss){
     if(p.x<this.arena)return;
     this.say(this.m.target+"  incoming",1.45);this.sound("alert")
   }else if(d>(k==="truck"?368:292))return;
   a.active=true;a.age=0
 }
 a.age+=dt;a.cd-=dt;
 if(boss){
   let ratio=a.hp/a.max,phase=ratio<.33?3:ratio<.66?2:1;
   a.face=f;
   if(k==="chopper"){
     a.x=a.baseX+Math.sin(a.age*1.05)*101;
     a.y=a.baseY-64+Math.cos(a.age*1.65)*37;
   }else if(k==="beast"){
     a.x=a.baseX+Math.sin(a.age*.87)*73;a.y=a.baseY+Math.min(0,Math.sin(a.age*2)*27);
     if(phase!==(a.phase||1)){
       this.shake=6;this.sound("alert");this.say(phase===2?"Dreadmaw enraged":"Final onslaught");
       a.phase=phase;a.cd=1.25;a.ready=false;
       this.fx(a.x,a.y-35,"pulse",.65,{r:176,color:"#ff4877"});
     }
   }else{
     a.vx=Math.abs(a.x-a.baseX)>128?Math.sign(a.baseX-a.x)*55:d>92?f*(k==="tank"?26:46):0;
     if(!this.solid(a.x+Math.sign(a.vx)*(a.w+1),a.y+5))a.vx=0;
     if(k==="captain"&&a.ground&&a.cd<.43&&a.cd>.35&&a.cycle%2)a.vy=-260;
     this.move(a,dt);
     if(a.y>a.baseY+78){a.x=a.baseX;a.y=a.baseY-68;a.vy=0}
   }
   if(d<a.w+3&&dy<19&&dy>-a.h)this.hurt(1);
   if(a.cd<.54&&!a.ready){a.ready=true;a.ax=p.x;a.ay=p.y-12}
   if(a.cd<=0){
     let n=a.cycle++;a.ready=false;
     if(k==="captain"){
       this.aim(a,["rifle","grenade","rifle","rocket"][(n+this.index)%4],n%2?0:1);
       a.cd=1.68-this.index*.026
     }else if(k==="tank"){
       if(n%3===2)this.aim(a,"rifle",phase);
       else this.aim(a,n%3===0?"rocket":"grenade");
       a.cd=1.78-phase*.23
     }else if(k==="chopper"){
       if(n%3===1){
         for(let i=-phase;i<=phase;i++)this.shoot(a.x,a.y,i*50,85,{hostile:true,boom:23,size:3,dmg:3,gravity:150,color:"#ff5334"});
       }else this.aim(a,n%3===2?"rocket":"rifle",n%3?0:phase+1);
       a.cd=1.54-phase*.18
     }else{
       if(n%3===0)this.aim(a,"rifle",phase+1);
       if(n%3===1){
         let zx=a.ax;
         for(let i=-phase;i<=phase;i++){
           let cx=zx+i*61;
           this.fx(cx,this.ground,"warning",.8);
           this.later(.7,()=>this.shoot(cx,this.ground-230,0,310,{hostile:true,size:5,dmg:5,boom:24,color:"#ff3461"}))
         }
       }
       if(n%3===2){
         this.aim(a,"rocket",phase===3?1:0);
         if(phase>=2)this.units.push(newUnit("runner",a.x,a.baseY-25,this.index,.3))
       }
       if(phase===3&&n%3===0){
         const x=a.x,y=a.baseY-8;
         this.later(.42,()=>this.shoot(x,y,156*f,0,{hostile:true,size:6,dmg:3,boom:19,color:"#fa36ad"}))
       }
       a.cd=1.65-.23*phase
     }
   }
   return
 }
 a.face=f;a.walk+=dt*10;
 if(k==="truck"){
   a.vx=a.deployed?0:-77;
   if(!a.deployed&&(d<125||a.wall||a.age>3.2)){
     a.deployed=true;a.vx=0;
     for(let i=0;i<4;i++)this.later(i*.49,()=>{
       if(a.dead)return;
       let troop=newUnit(["rifle","runner","rifle","grenade"][i],a.x-26,a.y-16,this.index,.2);
       troop.vy=-155;this.units.push(troop)
     })
   }
   if(!a.deployed&&d<29&&Math.abs(dy)<24)this.hurt(2);
 }else if(k==="runner"){
   a.vx=f*(76+this.index*1.3);
   if(a.wall&&a.ground)a.vy=-267;
   if(d<27&&Math.abs(dy)<25&&!a.ready){a.ready=true;a.cd=.32;this.sound("fuse")}
   if(a.ready&&a.cd<=0){this.hit(a,10);return}
 }else{
   const rushing=k==="scout"||k==="scatter";
   if(rushing&&d>52)a.dir=f;
   else if(Math.abs(a.x-a.baseX)>27)a.dir=Math.sign(a.baseX-a.x);
   const edge=a.wall||!this.solid(a.x+10*a.dir,a.y+3);
   if(edge)a.dir*=-1;
   a.vx=a.ready||rushing&&edge?0:a.dir*(k==="scout"?69:k==="scatter"?39:18);
   if(dist(dx,dy)<shotRange(k)&&Math.abs(dy)<155){
     if(!a.ready&&a.cd<=0){
       a.ax=p.x;a.ay=p.y-11;a.ready=true;a.cd=.49-this.index*.011;
     }else if(a.ready&&a.cd<=0){
       if(k==="heavy"){
         for(let i=0;i<4;i++)this.later(i*.12,()=>{if(!a.dead)this.aim(a,"rifle",0,(i-1)*.067)})
       }else this.aim(a,k,k==="scatter"?1:0);
       a.ready=false;a.cd=(k==="rifle"?1.43:2.2)-this.index*.033;
     }
   }else if(a.ready){a.ready=false;a.cd=.18}
   if(d<10&&Math.abs(dy)<18)this.hurt(1)
 }
 this.move(a,dt);
 if(a.y>ROWS*T+12)this.hit(a,1000);
};
