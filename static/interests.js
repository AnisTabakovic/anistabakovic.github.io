// Positions and velocities are in the same 560 × 280 coordinate system as the canvas.
function keepUps(storage) {
  const radius=43, floor=258-radius, gravity=770;
  const key="anis.keepUps.v2";
  let best=0;
  try {
    const value=Number(storage?.getItem(key));
    if(Number.isSafeInteger(value) && value>0) best=value;
  } catch {}
  const game={best,radius};
  function reset(){
    Object.assign(game,{state:"ready",aim:23,x:280,y:floor,vx:0,vy:0,spin:0,score:0,
      previous:game.best,flash:0,impact:null,trail:[]});
  }
  function launch(dx){
    // The force points away from the point of contact. Even a central strike drifts.
    const side=Math.abs(dx)<.001 ? (game.vx<0?-1:1) : -Math.sign(dx);
    const vx=side*(121+Math.abs(dx)/radius*166+Math.min(36,game.score*2));
    // Every contact counts, even on the way up. Soften short kicks near the ceiling.
    const vy=-Math.sqrt(2*gravity*Math.max(28,game.y-58));
    return {vx,vy};
  }
  function preview(t){
    const {vx,vy}=launch(game.aim);
    return [game.x+vx*t,game.y+vy*t+gravity*t*t/2];
  }
  function kick(px,py){
    if(game.state==="over") return false;
    const dx=px-game.x,dy=py-game.y;
    if(Math.hypot(dx,dy)>radius+3) return false;
    Object.assign(game,launch(dx));
    game.score++;
    game.state="playing";
    game.impact={x:px,y:py};
    game.flash=.35;
    if(game.score>game.best){
      game.best=game.score;
      try{storage?.setItem(key,String(game.best));}catch{}
    }
    return true;
  }
  function step(dt){
    if(game.state!=="playing" || dt<=0) return;
    game.flash=Math.max(0,game.flash-dt);
    const prev=game.trail[0];
    if(!prev || Math.hypot(game.x-prev.x,game.y-prev.y)>9){
      game.trail.unshift({x:game.x,y:game.y});
      if(game.trail.length>8)game.trail.pop();
    }
    game.spin+=game.vx*dt/radius;
    game.x+=game.vx*dt;
    for(const edge of [radius,560-radius]){
      if((edge===radius && game.x<edge)||(edge!==radius && game.x>edge)){
        game.x=2*edge-game.x;
        game.vx*=-1;
      }
    }
    game.y+=game.vy*dt+.5*gravity*dt*dt;
    game.vy+=gravity*dt;
    if(game.y<radius){
      game.y=2*radius-game.y;
      game.vy=Math.abs(game.vy)*.55;
    }
    if(game.vy>0 && game.y>=floor){
      game.y=floor;
      game.state="over";
      game.vx=game.vy=0;
      game.trail=[];
    }
  }
  reset();
  return Object.assign(game,{step,kick,reset,preview});
}

// All three objects share a transparent 560 × 280 stage.
function drawInterests(ctx) {
  const pi=Math.PI, tau=2*pi, clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>clamp(x)**2*(3-2*clamp(x));
  const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
  function paint(color,outline=0) {
    if(outline){ctx.strokeStyle=color;ctx.lineWidth=outline;ctx.stroke();}
    else{ctx.fillStyle=color;ctx.fill();}
  }
  function shape(points,color,outline=0,closed=true){
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
    if(closed)ctx.closePath();
    paint(color,outline);
  }
  function oval(x,y,rx,ry,color,outline=0){
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,tau);paint(color,outline);
  }
  function stops(gradient,colors){
    colors.forEach((c,i)=>gradient.addColorStop(i/(colors.length-1),c));
    return gradient;
  }
  function linear(x,y,u,v,...colors){return stops(ctx.createLinearGradient(x,y,u,v),colors);}
  function halo(x,y,r,...colors){return stops(ctx.createRadialGradient(x,y,0,x,y,r),colors);}
  function text(value,x,y,font,color){
    ctx.font=font;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle=color;
    ctx.fillText(value,x,y);
  }
  function shadow(x,y,w,r,alpha){
    ctx.save();
    ctx.scale(1,r/w);
    oval(x,y*w/r,w,w,halo(x,y*w/r,w,"rgba(2,7,18,"+alpha+")","rgba(2,7,18,0)"));
    ctx.restore();
  }
  function rounded(x,y,w,h,r) {
    const pts=[];
    for(const [a,b,angle] of [[x+w-r,y+r,-pi/2],[x+w-r,y+h-r,0],[x+r,y+h-r,pi/2],[x+r,y+r,pi]]){
      for(let i=0;i<=6;i++)pts.push([a+r*Math.cos(angle+i*pi/12),b+r*Math.sin(angle+i*pi/12)]);
    }
    return pts;
  }
  // Orthographic projection: each plate has a top and two visible bevelled edges.
  function processor(s){
    const chip=s.chip, t=s.reduced?0:s.time;
    const open=smooth(chip.progress);
    const angle=.61+chip.yaw+.08*Math.sin(.68*t)+chip.look*.21;
    const c=Math.cos(angle),d=Math.sin(angle);
    const die=29+43*open, lid=45+98*open;
    const elevation=Math.max(-pi/2,Math.min(pi/2,.57-.19*open+chip.elevation+chip.tilt*.05));
    const pitch=Math.sin(elevation),rise=Math.cos(elevation);
    const underside=pitch<0;
    const base=140+lid*.5*rise+(s.reduced?0:2*Math.sin(t*1.6));
    const height=z=>base-z*rise;
    const at=(x,y,z)=>[280+c*x-d*y,height(z)+pitch*(d*x+c*y)];
    // Keep the entire chip in frame, including its corners at a vertical viewing angle.
    const scale=Math.min(1,132/(145*Math.abs(pitch)+lid*.5*rise));
    ctx.save();
    ctx.translate(280,140);ctx.scale(scale,scale);ctx.translate(-280,-140);
    const corners=(size,z,cut=7)=>[
      [-size+cut,-size],[size-cut,-size],[size,-size+cut],[size,size-cut],
      [size-cut,size],[-size+cut,size],[-size,size-cut],[-size,-size+cut]
    ].map(([x,y])=>at(x,y,z));
    const metal=(y)=>linear(149,y-30,407,y+20,"#21314a","#a2c6e6","#345575","#172742","#8aabcb","#edfaff","#446185");
    function plate(size,z,h,fill,edge,rim){
      const low=corners(size,underside?z:z-h),high=corners(size,underside?z-h:z);
      for(let i=0;i<8;i++){
        const j=(i+1)%8;
        if(underside?high[i][0]>high[j][0]:high[i][0]<=high[j][0])continue;
        shape([high[i],high[j],low[j],low[i]],edge);
        shape([low[i],low[j]],"#071224aa",1,false);
      }
      shape(high,fill);
      shape(high,rim,1.25);
    }
    // Traces run beneath the package. Pulses travel between the contact pads and vias.
    const blue=s.light?"#236fb4":"#55baff";
    const cyan=s.light?"#135194":"#85eeff";
    const glow=halo(280,base,224,"#008cff50","#1572ff00");
    ctx.save();
    ctx.beginPath();ctx.rect(0,0,560,280);ctx.clip();
    oval(280,base,224,224,glow);
    for(let side=0;side<4;side++){
      function trace(x,y,z=0){
        if(side===0)return at(x,y,z);
        if(side===1)return at(-y,x,z);
        if(side===2)return at(-x,-y,z);
        return at(y,-x,z);
      }
      for(let i=-5;i<=5;i++){
        const a=i*15,b=a+i*7;
        const end=202+29*Math.cos(i*9+side*5);
        const path=[trace(93,a),trace(125+Math.abs(i)*4,a),trace(125+Math.abs(i)*11,b),trace(end,b)];
        const [x,y]=path[3];
        const fade=clamp((272-Math.abs(x-280))/55)*clamp((137-Math.abs(y-140))/42);
        ctx.globalAlpha=.13+.42*fade;
        shape(path,blue,1.25,false);
        ctx.globalAlpha=.75*fade;
        oval(x,y,3.4,2.4,blue,1.2);
        const phase=(t*.38+i*.217+side*.39+2)%1;
        const u=(side%2?phase:1-phase)*3;
        const k=Math.min(2,Math.floor(u));
        const [px,py]=mix(path[k],path[k+1],u-k);
        ctx.globalAlpha=fade*Math.sin(phase*pi);
        oval(px,py,12,9,halo(px,py,12,blue+"99",blue+"00"));
        oval(px,py,2.6,1.8,cyan);
      }
    }
    // Fade the circuit board into the page and leave the cutaway labels clear.
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation="destination-in";
    ctx.fillStyle=linear(0,0,0,280,"#0000","#000","#000","#000","#000","#0000");
    ctx.fillRect(0,0,560,280);
    ctx.globalAlpha=1;
    const end="rgba(0,0,0,"+(1-open)+")";
    ctx.fillStyle=linear(0,0,560,0,end,end,"#000","#000","#000",end,end);
    ctx.fillRect(0,0,560,280);
    ctx.restore();
    shadow(280,base+25,174,42,.62);
    if(underside)drawUnderside();
    else drawTop();
    ctx.restore();

    function drawTop(){
      // Substrate, gold contacts and the illuminated power rail.
      plate(104,10,10,"#183957","#051428","#5a82ac");
      plate(104,13,3,"#1c5473","#49dfff","#8ff4ff");
      plate(104,19,6,linear(155,base-76,405,base+56,"#102941","#20547a","#0d273d"),"#0a263c","#5b95b9");
      for(let side=0;side<4;side++){
        ctx.save();
        ctx.translate(280,height(19));
        ctx.scale(1,pitch);ctx.rotate(angle+side*pi/2);
        for(let i=-8;i<=8;i++){
          const y=i*10;
          shape([[60,y*.78],[77,y],[94,y]],"#63cee6a1",1,false);
          ctx.fillStyle=i%3?"#dba566":"#ffe4a6";
          ctx.fillRect(94,y-2.6,7,5.2);
          if(i%3===0){
            ctx.fillStyle="#091d32";ctx.fillRect(79,y-5,9,10);
            ctx.fillStyle="#94adc9";ctx.fillRect(79,y-5,9,2);ctx.fillRect(79,y+3,9,2);
          }
        }
        ctx.restore();
      }
      if(open>0){
        ctx.save();ctx.globalAlpha=open*.7;ctx.setLineDash([3,5]);
        for(const x of [-58,58])for(const y of [-58,58])shape([at(x,y,19),at(x,y,lid-9)],blue,1.1,false);
        ctx.restore();
      }
      plate(64,die,9,linear(200,height(die)-30,330,height(die)+25,"#133873","#42caff","#3346a3"),"#104476","#a1f9ff");
      ctx.save();ctx.translate(280,height(die));ctx.scale(1,pitch);ctx.rotate(angle);
      for(let i=0;i<6;i++)for(let j=0;j<6;j++){
        const x=-57+19*i,y=-57+19*j;
        ctx.fillStyle=["#165790","#1d4b88","#433c91","#0f74a4"][(i*2+j)%4];
        ctx.fillRect(x,y,17,17);
        ctx.fillStyle="rgba(127,248,255,"+(.48+.35*Math.sin(i+j+t*3))+")";
        for(let row=0;row<4;row++)ctx.fillRect(x+2,y+2+row*4,13,1.8);
      }
      ctx.restore();
      const cy=height(lid);
      ctx.save();
      ctx.translate(280,cy+13);ctx.scale(1,.46);
      oval(0,0,128,128,halo(0,0,128,"#3decffa8","#1b9aff00"));
      ctx.restore();
      plate(87,lid-9,6,"#173253","#081b36","#59daff");
      plate(89,lid,10,metal(cy),metal(cy+10),"#b6e5ff");
      const shine=chip.look*35+16*Math.sin(t*1.1);
      const finish=linear(164+shine,cy-20,401+shine,cy+40,"#0b162a","#244770","#101e36","#253f62","#0a1528");
      shape(corners(84,lid),finish);
      shape(corners(83,lid),"#142637",1.5);
      shape(corners(81,lid),"#a2dafe60",1);
      // The same signature curve as the chrome A on the homepage.
      ctx.save();
      ctx.translate(280,cy);ctx.scale(1,pitch);ctx.rotate(angle);ctx.scale(.66,.66);
      ctx.beginPath();ctx.moveTo(-76,51);
      ctx.bezierCurveTo(-44,51,-18,-60,12.5,-60);
      ctx.bezierCurveTo(39.5,-60,21.5,50,53,50);
      ctx.bezierCurveTo(82,50,98,1.5,52,4.5);
      ctx.bezierCurveTo(12,7,-24,8,-57.5,9);
      ctx.bezierCurveTo(-101.5,10,-104,51,-76,51);
      paint("#061730",25);
      paint(linear(-85+shine,-42,78+shine,44,"#49a5e7","#edfcff","#6eafff","#ecffff","#6ca1ee"),19);
      ctx.restore();
    }
    function drawUnderside(){
      // From below, the carrier occludes the die and the lid. The outer face has a
      // land grid array around a central recess with surface-mount components.
      plate(89,lid,10,metal(height(lid)),metal(height(lid)),"#acdcff");
      plate(87,lid-10,5,"#274264","#0b2542","#7adfff");
      shape(corners(61,lid-15),"#91b8ce");
      plate(64,die,9,"#3472ac","#0f4168","#8deaff");
      shape(corners(58,die-9),"#19305a");
      plate(104,19,6,"#20547a","#0a263c","#5b95b9");
      plate(104,13,3,"#49dfff","#49dfff","#8ff4ff");
      plate(104,10,10,linear(145,base-80,411,base+75,"#123851","#091a2c","#215069"),"#071324","#689fc1");
      if(Math.abs(pitch)<.015)return;
      ctx.save();ctx.translate(280,base);ctx.scale(1,pitch);ctx.rotate(angle);
      const gold=linear(-95,-65,83,91,"#b66b2c","#ffde81","#fff4c2","#d09034","#ffdf87");
      ctx.fillStyle=gold;
      ctx.beginPath();
      for(let row=-12;row<=12;row++)for(let col=-12;col<=12;col++){
        if((Math.abs(col)<=5 && Math.abs(row)<=5) || Math.abs(col)+Math.abs(row)>=24)continue;
        ctx.rect(col*7.7-2.5,row*7.7-2.5,5,5);
      }
      ctx.fill();
      shape(rounded(-40,-40,80,80,5),"#060e1c");
      shape(rounded(-40,-40,80,80,5),"#5287a4",1.5);
      for(let x=-27;x<=27;x+=18)for(let y=-30;y<=30;y+=10){
        ctx.fillStyle="#b0c5d8";ctx.fillRect(x-6,y-3,12,6);
        ctx.fillStyle=y%20?"#845835":"#33445b";ctx.fillRect(x-3.5,y-3,7,6);
      }
      shape([[-96,89],[-96,96],[-89,96]],"#fff8d1");
      ctx.restore();
    }
    const readable=clamp((rise-.48)*4);
    if(open>.03 && readable>0){
      ctx.save();ctx.globalAlpha=open*readable;
      const ink=s.light?"#133966":"#def3ff";
      function label(name,z,size,right){
        const sign=right?1:-1, y=140+(height(z)-140)*scale;
        const x=280+sign*scale*(size*(Math.abs(c)+Math.abs(d))-14);
        shape([[x,y],[280+sign*154,y]],blue,1.5,false);
        oval(x,y,3.3,3.3,cyan);
        text(name,280+sign*214,y,"bold 16px Arial",ink);
      }
      label(s.de?"Kühlplatte":"Heat spreader",lid,89,true);
      label(s.de?"Siliziumchip":"Silicon die",die,64,false);
      label(underside?(s.de?"Kontakte":"Contacts"):(s.de?"Trägerplatte":"Substrate"),underside?0:19,104,true);
      ctx.restore();
    }
  }

  // Truncate an icosahedron at each edge to make the ball's twelve pentagons and twenty hexagons.
  function football(){
    const phi=(1+Math.sqrt(5))/2, vertices=[],faces=[];
    for(const i of [-1,1])for(const j of [-phi,phi])vertices.push([0,i,j],[j,0,i],[i,j,0]);
    const unit=a=>{const n=Math.hypot(...a);return a.map(x=>x/n);};
    const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
    const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
    const near=(a,b)=>Math.abs(dot(a,b)-phi)<.01;
    const cut=(a,b)=>unit(mix(a,b,1/3));
    for(const [i,a] of vertices.entries()){
      const u=unit(cross(a,[1,0,0])),v=cross(unit(a),u);
      const angle=b=>Math.atan2(dot(b,v),dot(b,u));
      const neighbours=vertices.filter(b=>near(a,b)).sort((a,b)=>angle(a)-angle(b));
      faces.push(neighbours.map(b=>cut(a,b)));
      neighbours.forEach((b,k)=>{
        const c=neighbours[(k+1)%5];
        if(i<vertices.indexOf(b)&&i<vertices.indexOf(c)){
          faces.push([cut(a,b),cut(b,a),cut(b,c),cut(c,b),cut(c,a),cut(a,c)]);
        }
      });
    }
    return faces.map(face=>({
      dark:face.length===5,
      vertices:face.flatMap((a,i)=>Array.from({length:8},(_,j)=>unit(mix(a,face[(i+1)%face.length],j/8))))
    }));
  }
  const panels=football();
  function ball(s){
    const g=s.game;
    const {x,y,radius:r}=g;
    const mint=s.light?"#137a60":"#82edc9";
    const ink=s.light?"#152e37":"#ebf8ff";
    if(g.state==="over"){
      const record=g.score>g.previous;
      const gold=s.light?"#9b600e":"#ffd485";
      const color=record?gold:mint;
      if(record){
        for(let i=0;i<32;i++){
          const a=i*2.4;
          const d=1+.11*Math.sin(i*12);
          if(Math.abs(Math.cos(a))<.53)continue;
          oval(280+209*d*Math.cos(a),140+104*d*Math.sin(a),2+i%3,2+i%3,i%2?gold:mint);
        }
      }
      text("GAME OVER",280,51,"bold 23px Consolas,monospace",ink);
      text(String(g.score),280,120,"bold 84px Arial",color);
      text(record?(s.de?"Neuer Rekord!":"New record!"):(s.de?"Bestleistung  ":"Personal best  ")+g.best,
        280,180,"bold 24px Arial",color);
      shape(rounded(188,211,184,48,24),color);
      text(s.de?"Nochmal":"Play again",280,236,"bold 21px Arial",s.light?"#ffffff":"#11251f");
      return;
    }
    shape([[28,259],[532,259]],s.light?"#35675960":"#81ffd05e",1.5,false);
    shadow(x,257,73-(215-y)*.25,10,.58-(215-y)*.0025);
    if(!s.reduced){
      g.trail.forEach((point,i)=>{
        ctx.globalAlpha=.095*(1-i/8);
        oval(point.x,point.y,39-i*3,39-i*3,mint);
      });
      ctx.globalAlpha=1;
      if(g.flash>0){
        const phase=1-g.flash/.35;
        ctx.globalAlpha=1-phase;
        oval(g.impact.x,g.impact.y,13+phase*38,13+phase*38,mint,2);
        text("+1",Math.max(22,Math.min(538,g.impact.x)),g.impact.y+20-phase*24,"bold 24px Arial",mint);
        ctx.globalAlpha=1;
      }
    }
    if(g.state==="ready"){
      text(s.de?"Ball antippen":"Tap the ball",280,30,"bold 24px Arial",ink);
      for(let i=0;i<=11;i++){
        const [px,py]=g.preview(.135+i*.041);
        ctx.globalAlpha=.4+i*.05;
        oval(px,py,2.1,2.1,mint);
      }
      ctx.globalAlpha=1;
      const [px,py]=g.preview(.637);
      const dir=g.aim>.001?-1:1;
      shape([[px-dir*7,py-6],[px,py],[px-dir*7,py+6]],mint,2.5,false);
    }
    const a=g.spin+.4,b=.34+g.spin*.45,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);

    oval(x,y,r,r,"#e1f9f2");
    ctx.save();ctx.clip();
    for(const panel of panels){
      const p=panel.vertices.map(([u,v,w])=>{
        const z=w*ca-u*sa;
        return [u*ca+w*sa,v*cb-z*sb,v*sb+z*cb];
      });
      // Clip the panel against the visible hemisphere.
      const visible=[];
      for(let i=0;i<p.length;i++){
        const curr=p[i],next=p[(i+1)%p.length];
        if(curr[2]>=0)visible.push(curr);
        if((curr[2]<0)!==(next[2]<0))visible.push(mix(curr,next,curr[2]/(curr[2]-next[2])));
      }
      if(visible.length<3)continue;
      const pts=visible.map(([u,v])=>[x+u*r,y+v*r]);
      if(panel.dark)shape(pts,"#103640");
      shape(pts,"#32535f80",1);
    }
    oval(x,y,r,r,halo(x-14,y-18,67,"#ffffff44","#e4ffff00","#04192ab5"));
    oval(x,y,r,r,"#9af4d5b0",2);
    ctx.restore();
    if(g.state==="ready"){
      const px=x+g.aim*.8;
      oval(px,y,8,8,"#102737",3);
      oval(px,y,7,7,"#71f7cb",2);
      oval(px,y,3,3,"#71f7cb");
    }
  }
  function travel(s){
    const progress=smooth((s.time-s.flight)/.55);
    const shift=s.drag+s.startOffset*(1-progress);
    const n=s.places.length;
    function ticket(index,x){
      ctx.save();
      ctx.translate(x,0);
      const [city,country,when]=s.places[index];
      const ink="#151c29",paper="#fbf3e4";
      // Tear-off stub with a punched edge. Leave the skyline free of type.
      ctx.beginPath();
      ctx.roundRect(0,0,560,348,18);
      for(const y of [0,348]){
        ctx.moveTo(434,y);ctx.arc(423,y,11,0,tau);
      }
      ctx.clip("evenodd");
      drawPostcard(ctx,city,s.reduced?0:s.time,s.pointer);
      ctx.fillStyle=paper;ctx.fillRect(0,236,560,112);
      ctx.fillStyle="#efe5d2";ctx.fillRect(423,236,137,112);
      ctx.save();
      ctx.setLineDash([4,5]);
      shape([[423,240],[423,334]],"#947e6477",1.5,false);
      ctx.restore();
      ctx.fillStyle=ink;
      ctx.textBaseline="middle";ctx.textAlign="left";
      ctx.font="bold 51px Arial,sans-serif";
      ctx.letterSpacing="-2px";
      ctx.fillText(city,25,277,367);
      ctx.letterSpacing="0px";
      ctx.font="bold 18px Arial,sans-serif";
      ctx.fillStyle="#525564";ctx.fillText(country,28,320);
      text(when,491,275,when.length===4?"bold 29px Consolas,monospace":"bold 18px Arial",ink);
      // Decorative bars, unique to each illustration.
      ctx.fillStyle=ink;
      for(let x=445,i=0;x<535;i++){
        const w=1+((i*17+index*5+i*i)%5);
        ctx.fillRect(x,301,w,23);x+=w+1+(i%3);
      }
      ctx.restore();
    }
    ctx.save();
    ctx.beginPath();ctx.rect(0,0,560,348);ctx.clip();
    ticket(s.destination,shift);
    if(Math.abs(shift)>.1){
      const direction=shift<0?1:-1;
      const other=progress<1 && s.startOffset*shift>0?s.previous:(s.destination+direction+n)%n;
      ticket(other,shift+direction*560);
    }
    ctx.restore();
  }
  return (s)=>{
    ctx.setTransform(ctx.canvas.width/560,0,0,ctx.canvas.width/560,0,0);
    ctx.clearRect(0,0,560,348);
    ctx.lineCap=ctx.lineJoin="round";
    const hues=["83,153,254","75,221,173","255,154,75"];
    const rgb=hues[s.index];
    if(s.index===1)oval(280,140,275,140,halo(280,140,140,"rgba("+rgb+",.18)","rgba("+rgb+",0)"));
    ctx.save();
    const intro=s.index!==0?1:smooth((s.time-s.since)/.32);
    ctx.translate(280,140+(1-intro)*12);
    ctx.scale(.94+intro*.06,.94+intro*.06);
    ctx.translate(-280,-140);
    [processor,ball,travel][s.index](s);
    ctx.restore();
  };
}
(() => {
  const root=document.querySelector(".interests");
  const choices=[...root.querySelectorAll(".interest-list button")];
  const scene=root.querySelector(".play"), canvas=scene.querySelector("canvas");
  const status=root.querySelector("output"), caption=root.querySelector("#interest-caption");
  const hint=scene.querySelector(".play-hint span");
  const stats=root.querySelector(".keep-stats"), cities=root.querySelector(".destinations");
  const current=stats.querySelector(".current-score"), best=stats.querySelector(".best-score");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const de=document.documentElement.lang==="de";
  const draw=drawInterests(canvas.getContext("2d"));
  let storage;
  try{storage=window.localStorage;}catch{}
  const game=keepUps(storage);
  const chip={expanded:false,progress:0,elevation:0,yaw:0,look:0,tilt:0};
  let turn=null;
  const s={
    index:0,time:0,since:-1,pointer:0,de,reduced:reduced.matches,
    game,chip,destination:0,previous:0,flight:-4,drag:0,startOffset:0,
    places:[
      ["Amsterdam",de?"Niederlande":"Netherlands","2018"],
      ["London",de?"Vereinigtes Königreich":"United Kingdom","2025"],
      ["Porto","Portugal","2025"],
      ["Dubrovnik",de?"Kroatien":"Croatia","2025"],
      ["Paris",de?"Frankreich":"France","2026"],
      ["Mallorca",de?"Spanien":"Spain","2026"],
      ["Sarajevo",de?"Bosnien und Herzegowina":"Bosnia and Herzegovina",de?"Oft besucht":"Many visits"]
    ]
  };
  const destinations=s.places.map(([city,,when],i)=>{
    const button=document.createElement("button");
    button.type="button";
    button.title=city+" ("+when+")";
    button.setAttribute("aria-label",button.title);
    const thumb=document.createElement("canvas");
    thumb.width=168;thumb.height=84;
    thumb.setAttribute("aria-hidden","true");
    const ctx=thumb.getContext("2d");
    ctx.scale(.3,.3);
    drawPostcard(ctx,city);
    button.append(thumb);
    button.onclick=()=>visit(i);
    cities.append(button);
    return button;
  });
  root.querySelector(".travel-prev").onclick=()=>visit(s.destination-1);
  root.querySelector(".travel-next").onclick=()=>visit(s.destination+1);
  let frame=0,last=0,visible=true;
  if("IntersectionObserver" in window){
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      if(visible)refresh();
    }).observe(canvas);
  }
  function refresh(){if(!frame)frame=requestAnimationFrame(animate);}
  function animate(now){
    frame=0;
    if(document.hidden)return;
    const dt=last?Math.min(.1,(now-last)/1000):0;
    last=now;
    s.time+=dt;
    s.light=document.documentElement.dataset.theme==="light";
    if(s.index===1 && game.state==="playing"){
      game.step(dt);
      if(game.state==="over")updateScore();
    }
    if(s.index===0){
      const target=Number(chip.expanded);
      const step=Math.min(dt*1.75,Math.abs(target-chip.progress));
      chip.progress=s.reduced?target:chip.progress+Math.sign(target-chip.progress)*step;
      if(chip.returnFrom!=null){
        const end=chip.returnFrom<0 ? -.76 : 0;
        chip.elevation=chip.returnFrom+(end-chip.returnFrom)*chip.progress;
        if(chip.progress===1)chip.returnFrom=null;
      }
    }
    draw(s);
    const active=visible && (s.index===0 || s.index===2);
    if((s.index===1 && game.state==="playing") || (!s.reduced && (active || s.time-s.since<.35)))refresh();
    else last=0;
  }
  function updateScore(){
    const over=game.state==="over";
    current.textContent=game.score;
    best.textContent=game.best;
    stats.dataset.record=String(game.score>game.previous);
    const label=over?(de?"Nochmal":"Play again"):choices[1].dataset.action;
    scene.setAttribute("aria-label",label);
    status.textContent=(over?"Game Over. ":"")+(de?"Treffer ":"Touches ")+game.score+
      (de?". Rekord ":". Best ")+game.best;
    caption.textContent=choices[1].dataset.caption;
  }
  function describe(){
    const tab=choices[s.index];
    hint.textContent=tab.dataset.action;
    caption.textContent=tab.dataset.caption;
    status.textContent="";
    if(s.index===0){
      if(chip.expanded){
        hint.textContent=de?"Chip zusammensetzen":"Reassemble chip";
        caption.textContent=de?"Der Siliziumchip liegt zwischen Kühlplatte und Trägerplatte.":"The silicon die sits between the heat spreader and the substrate.";
      }
      status.textContent=caption.textContent;
    }else if(s.index===1){
      updateScore();
      return;
    }else{
      destinations.forEach((button,i)=>button.setAttribute("aria-pressed",String(i===s.destination)));
      const [city,country,when]=s.places[s.destination];
      caption.textContent=String(s.destination+1).padStart(2,"0")+" / "+String(s.places.length).padStart(2,"0");
      status.textContent=city+" ("+when+"), "+country;
    }
    scene.setAttribute("aria-label",hint.textContent);
  }
  function select(index){
    if(index===s.index && root.dataset.index===String(index))return;
    game.reset();
    s.index=index;
    canvas.height=index===2?696:560;
    s.pointer=0;
    s.since=s.time-(s.reduced?1:0);
    s.flight=s.time-4;
    s.drag=s.startOffset=0;
    swipe=turn=null;
    chip.look=chip.tilt=0;
    root.dataset.index=String(index);
    choices.forEach((el,i)=>el.setAttribute("aria-pressed",String(i===index)));
    stats.hidden=index!==1;
    cities.hidden=index!==2;
    describe();
    refresh();
  }
  function visit(index){
    const direction=Math.sign(index-s.destination);
    s.previous=s.destination;
    s.destination=(index+s.places.length)%s.places.length;
    s.startOffset=s.reduced?0:s.drag+direction*560;
    s.drag=0;
    s.flight=s.time-(s.reduced?4:0);
    describe();
    refresh();
  }
  choices.forEach((button,i)=>{
    button.onclick=()=>select(i);
    button.onkeydown=e=>{
      const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[e.key];
      if(!delta)return;
      e.preventDefault();
      const j=(i+delta+choices.length)%choices.length;
      choices[j].focus();
      select(j);
    };
  });
  function strike(x,y){
    if(game.kick(x,y)){
      updateScore();
      refresh();
    }
  }
  function tiltChip(value){
    chip.returnFrom=null;
    const offset=.57-.19*chip.progress;
    chip.elevation=Math.max(-Math.PI/2-offset,Math.min(Math.PI/2-offset,value));
    chip.tilt=0;
  }
  function toggleChip(){
    chip.expanded=!chip.expanded;
    chip.returnFrom=null;
    if(chip.expanded && Math.abs(.57+chip.elevation)>.85){
      // A straight-on view hides the layers. Return to an oblique view on the same side.
      chip.returnFrom=chip.elevation;
    }
    describe();refresh();
  }
  let swipe=null;
  scene.onpointerdown=e=>{
    if(e.button!==0 || e.isPrimary===false)return;
    if(s.index===0){
      turn={x:e.clientX,y:e.clientY,id:e.pointerId,yaw:chip.yaw,elevation:chip.elevation,moved:false};
      scene.setPointerCapture(e.pointerId);
    }else if(s.index===1){
      if(game.state==="over"){
        game.reset();
        strike(game.x,game.y);
      }else{
        const r=canvas.getBoundingClientRect();
        strike((e.clientX-r.left)*560/r.width,(e.clientY-r.top)*280/r.height);
      }
    }else if(s.index===2){
      swipe={x:e.clientX,id:e.pointerId};
      scene.setPointerCapture(e.pointerId);
      s.startOffset=0;
    }
  };
  scene.onclick=e=>{
    // Pointer events are handled separately so releasing a drag never toggles the view.
    if(e.detail!==0 || e.pointerType)return;
    if(s.index===0){
      toggleChip();
    }else if(s.index===1){
      if(game.state==="over")game.reset();
      strike(game.x,game.y);
    }else visit(s.destination+1);
  };
  scene.onkeydown=e=>{
    if(s.index===0 && ["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home"].includes(e.key)){
      e.preventDefault();
      if(e.key==="Home"){chip.yaw=0;tiltChip(0);}
      else if(e.key==="ArrowUp" || e.key==="ArrowDown")tiltChip(chip.elevation+(e.key==="ArrowUp"?.25:-.25));
      else chip.yaw+=e.key==="ArrowLeft"?-.3:.3;
      refresh();
    }
    if(s.index!==2 && e.repeat && (e.key==="Enter" || e.key===" "))e.preventDefault();
    if(s.index===2 && ["ArrowLeft","ArrowRight"].includes(e.key)){
      e.preventDefault();
      visit(s.destination+(e.key==="ArrowLeft"?-1:1));
    }
  };
  scene.onpointermove=e=>{
    const r=canvas.getBoundingClientRect();
    if(s.index===1){
      if(game.state==="ready" && e.pointerType==="mouse"){
        const dx=(e.clientX-r.left)*560/r.width-game.x;
        const dy=(e.clientY-r.top)*280/r.height-game.y;
        game.aim=Math.hypot(dx,dy)<=game.radius+3?dx:23;
        refresh();
      }
      return;
    }
    if(s.index===0){
      if(turn && e.pointerId===turn.id){
        const dx=e.clientX-turn.x;
        if(Math.hypot(dx,e.clientY-turn.y)>5)turn.moved=true;
        if(turn.moved){
          chip.yaw=turn.yaw+dx/r.width*2*Math.PI;
          tiltChip(turn.elevation+(turn.y-e.clientY)/r.height*Math.PI);
        }
      }else if(e.pointerType==="mouse" && !s.reduced){
        chip.look=Math.max(-1,Math.min(1,2*(e.clientX-r.left)/r.width-1));
        chip.tilt=Math.max(-1,Math.min(1,2*(e.clientY-r.top)/r.height-1));
      }
      refresh();
      return;
    }
    if(swipe && swipe.id===e.pointerId){
      s.drag=s.reduced?0:Math.max(-560,Math.min(560,(e.clientX-swipe.x)*560/r.width));
    }else if(e.pointerType==="mouse" && !s.reduced){
      s.pointer=2*(e.clientX-r.left)/r.width-1;
    }
    refresh();
  };
  function release(e){
    if(turn && turn.id===e.pointerId){
      const tap=e.type==="pointerup" && !turn.moved && Math.hypot(e.clientX-turn.x,e.clientY-turn.y)<=5;
      turn=null;
      if(tap)toggleChip();
      return;
    }
    if(!swipe || e.pointerId!==swipe.id)return;
    const dx=e.clientX-swipe.x;
    swipe=null;

    if(e.type==="pointerup" && (Math.abs(dx)>25 || Math.abs(dx)<6)){
      const r=canvas.getBoundingClientRect();
      const back=Math.abs(dx)<6?e.clientX<r.left+r.width*.25:dx>25;
      visit(s.destination+(back?-1:1));
    }else{
      s.startOffset=s.drag;s.drag=0;s.flight=s.time;
      s.previous=(s.destination+(s.startOffset<0?1:-1)+s.places.length)%s.places.length;
      refresh();
    }
  }
  scene.onpointerup=scene.onpointercancel=scene.onlostpointercapture=release;
  scene.onpointerleave=()=>{game.aim=23;chip.look=chip.tilt=s.pointer=0;refresh();};
  reduced.addEventListener("change",()=>{
    s.reduced=reduced.matches;
    s.since=s.flight=s.time-4;
    chip.look=chip.tilt=s.pointer=s.drag=s.startOffset=0;
    refresh();
  });
  document.addEventListener("visibilitychange",()=>{last=0;refresh();});
  new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
  select(0);
})();
