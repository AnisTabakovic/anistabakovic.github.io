// Tiny travel posters. All geometry uses the same 560 × 280 view as the game.
function drawPostcard(ctx,city,time=0,look=0){
  // Keep each palette, silhouette and random seed independent of the travel order.
  const index=["London","Paris","Porto","Sarajevo","Mallorca","Dubrovnik","Amsterdam"].indexOf(city);
  const [sky,horizon,far,mid,ink,water,sunX,sunY]=[
    ["#364787","#ffb087","#ab637e","#653d63","#211e3b","#88587b",290,106],
    ["#bf6680","#ffce8b","#d77b64","#8a4656","#382039","#a45462",305,95],
    ["#256d94","#ffdaa1","#bf7972","#904b45","#213349","#24979f",165,78],
    ["#2e4272","#ffac89","#977095","#524670","#24203a","#61588a",225,97],
    ["#2685bf","#ffeba4","#61959b","#305c69","#113444","#12caba",340,76],
    ["#456fac","#ffc490","#94708a","#b56652","#3e344d","#3189a3",218,100],
    ["#474483","#f79078","#96557b","#573352","#221e36","#995271",335,78]
  ][index];
  let seed=index+41;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const glow="#fff2bb",light="#ffd484";
  const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  function disc(x,y,r,c){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();
  }
  function poly(c,...pts){
    ctx.beginPath();ctx.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1]);
    ctx.closePath();ctx.fillStyle=c;ctx.fill();
  }
  function stroke(c,w,...pts){
    ctx.beginPath();ctx.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1]);
    ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();
  }
  function gradient(top,bottom,a,b){
    const g=ctx.createLinearGradient(0,top,0,bottom);
    g.addColorStop(0,a);g.addColorStop(1,b);return g;
  }
  function layer(depth,render){
    ctx.save();ctx.translate(look*depth,0);render();ctx.restore();
  }
  function windows(x,y,cols,rows,dx,dy,w,h){
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      box(x+i*dx,y+j*dy,w,h,random()<.45?light:ink);
    }
  }
  function hills(base,height,c){
    const points=[];
    for(let x=-40;x<=610;x+=10){
      points.push(x,base-height*(.52+.25*Math.sin(x*.021+index)+.13*Math.sin(x*.051)+random()*.12));
    }
    poly(c,...points,610,191,-40,191);
  }
  function town(base,height,c){
    for(let x=-28;x<600;){
      const w=9+random()*20,y=base-random()*height-7;
      box(x,y,w+1,base-y+1,c);
      poly(c,x-1,y,x+w*.4,y-3-random()*9,x+w+1,y);
      if(random()<.42)box(x+3,y-9,2,10,c);
      windows(x+3,y+4,Math.floor(w/6),Math.max(1,Math.floor((base-y-2)/8)),6,8,2,3);
      x+=w;
    }
  }
  function skyline(){
    hills(156,44,far);town(186,38,mid);
  }
  function london(){
    skyline();
    // London Eye and the Palace of Westminster.
    ctx.beginPath();ctx.arc(110,118,58,0,2*Math.PI);ctx.strokeStyle=mid;ctx.lineWidth=3;ctx.stroke();
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12+time*.018;
      const x=110+58*Math.cos(a),y=118+58*Math.sin(a);
      stroke(mid,.65,110,118,x,y);disc(x,y,3,mid);disc(x,y,1.3,glow);
    }
    stroke(mid,5,90,186,110,118,130,186);
    box(236,149,356,39,ink);
    for(let x=240;x<595;x+=12){
      box(x,142,8,31,ink);poly(ink,x,142,x+4,130,x+8,142);
      box(x+2,154,3,14,light);box(x+2,172,3,6,light);
    }
    for(const x of [254,318,491,548]){
      box(x,121,22,66,ink);windows(x+4,130,3,4,6,11,2,6);
      for(let d=0;d<23;d+=10)poly(ink,x+d,123,x+d+1,99,x+d+4,123);
    }
    box(387,76,37,112,ink);box(389,112,33,64,"#ac6050");
    for(let x=392;x<424;x+=6)box(x,115,3,60,ink);
    poly(ink,382,78,393,61,405,20,418,61,429,78);
    poly("#bc6159",405,25,416,62,405,61);
    box(404,10,2,19,ink);
    for(const y of [61,68,76,108,176])box(383,y,45,2,light);
    disc(405,92,14,light);disc(405,92,12,glow);
    for(let i=0;i<12;i++)disc(405+10*Math.sin(i*Math.PI/6),92+10*Math.cos(i*Math.PI/6),.85,ink);
    stroke(ink,1.8,400,88,405,92,411,85);
  }
  function paris(){
    skyline();
    for(let x=-8;x<600;x+=36){
      if(x>290 && x<459)continue;
      const y=151+8*Math.sin(x);
      box(x-2,y,5,38,ink);
      for(let i=0;i<15;i++)disc(x+random()*29-14,y-random()*24,6+random()*9,ink);
    }
    const x=380;
    for(const d of [-1,1]){
      const edge=(y)=>x+d*(2+55*Math.pow((y-31)/156,2.65));
      for(let y=32;y<187;y+=6){
        const w=d*(2+y*.052);
        stroke(ink,2.5,edge(y),y,edge(y+6),y+6);
        stroke(ink,2,edge(y)-w,y,edge(y+6)-w,y+6);
        stroke(ink,1.4,edge(y),y,edge(y+6)-w,y+6,edge(y+6),y+6);
      }
    }
    for(const [y,w] of [[32,9],[89,20],[125,49],[153,78]]){
      box(x-w/2,y,w,5,ink);box(x-w/2,y+1,w,1,light);
    }
    stroke(ink,2,x,18,x,35);
    stroke(ink,4,346,156,414,156);
    ctx.beginPath();ctx.arc(x,194,37,Math.PI,Math.PI*2);ctx.strokeStyle=ink;ctx.lineWidth=5;ctx.stroke();
    for(let i=0;i<14;i++)disc(x-33+i*5,156,1,glow);

  }
  function porto(){
    hills(162,72,far);
    for(let row=0;row<3;row++)for(let x=-25;x<595;x+=21){
      const y=66+row*30+Math.min(70,Math.min(x+8,590-x)*.52)-random()*20;
      const c=["#ffb365","#ead6a6","#c45546","#68959b"][Math.floor(random()*4)];
      box(x,y,22,50,c);poly(mid,x-2,y,x+6,y-7,x+17,y-7,x+23,y);
      windows(x+4,y+4,3,3,6,10,3,6);
    }
    // The steel arch and two decks of Ponte Luís I.
    for(let x=91;x<455;x+=14){
      const y=a=>95+108*((a-273)/182)**2;
      stroke(ink,3,x,y(x),x+14,y(x+14));
      stroke(ink,2,x,y(x)+12,x+14,y(x+14)+12);
      stroke(ink,1,x,y(x),x+14,y(x+14)+12,x+14,y(x+14));
      if((x-91)%28===0)stroke(ink,2,x,86,x,y(x));
    }
    for(const y of [82,171]){
      box(-25,y,610,5,ink);
      for(let x=0;x<590;x+=12)stroke(ink,1,x,y,x+6,y-6,x+12,y,x+12,y-6);
      box(-25,y-6,610,1,ink);
    }
    for(const x of [82,457])box(x,83,10,110,ink);
    box(282,65,67,11,"#ffd169");windows(285,67,8,1,8,0,5,5);
  }
  function sarajevo(){
    hills(138,109,far);hills(157,86,mid);
    town(185,49,"#9b5161");town(194,34,ink);
    for(const x of [114,338,480]){
      const y=x===338?40:82;
      box(x,y+30,9,123,ink);poly(ink,x-1,y+31,x+4,y-8,x+10,y+31);
      box(x-4,y+47,17,5,ink);box(x-3,y+45,15,2,light);
      disc(x+4,y-7,1.7,glow);
    }
    for(const [x,y,r] of [[408,148,48],[359,158,23],[464,159,24],[145,156,24]]){
      disc(x,y,r,ink);box(x-r,y-3,r*2,48,ink);
      box(x-1,y-r-11,2,14,ink);disc(x,y-r-11,2,light);
      for(let i=-2;i<=2;i++)box(x+i*r*.33,y-8,3,7,light);
    }
    stroke(ink,1.4,-30,33,90,57,196,71,293,77,407,71,598,46);
    for(const x of [125,240]){
      const y=x===125?62:74;
      box(x,y,2,11,ink);box(x-10,y+10,22,15,ink);box(x-7,y+12,16,6,light);
    }
  }
  function mallorca(){
    hills(193,45,far);
    poly(mid,-30,72,68,98,95,142,132,140,174,174,221,188,-30,196);
    poly(mid,589,96,504,118,464,142,455,166,410,187,590,190);
    poly("#f8b86d",498,132,554,103,590,103,590,196,446,188,478,165);
    box(527,72,12,45,"#ffe1ac");box(524,70,18,5,ink);box(529,63,8,7,light);
    poly(ink,524,63,533,55,542,63);
    for(let i=0;i<42;i++)disc(503+random()*94,117-random()*17,6+random()*9,mid);
  }
  function dubrovnik(){
    hills(154,94,far);
    for(let row=0;row<3;row++)for(let x=-30;x<584;x+=24){
      const y=103+row*25-17*Math.sin(x*.014)-random()*17;
      box(x,y,25,64,"#f5c58e");poly("#c85533",x-3,y,x+4,y-12,x+19,y-12,x+28,y);
      poly("#e57b3e",x,y,x+4,y-12,x+8,y);
      windows(x+5,y+4,3,2,7,9,3,5);
    }
    box(340,72,20,85,"#ffdea7");windows(343,78,2,1,8,0,5,13);
    poly(ink,336,72,350,41,364,72);box(337,97,26,4,mid);
    disc(414,120,29,ink);box(385,118,58,36,"#ffe0a6");box(410,80,8,17,ink);
    box(-25,150,625,43,"#dc8d65");
    for(let x=-22;x<598;x+=12)box(x,144,7,7,"#dc8d65");
    for(const x of [42,230,470]){
      box(x,120,59,69,"#f2b97c");box(x+44,120,15,69,mid);box(x-4,121,67,8,"#ffc484");
      for(let k=-3;k<64;k+=12)box(x+k,115,6,9,"#ffc484");
      windows(x+7,135,3,1,13,0,3,9);
    }
    poly(ink,-22,162,84,179,166,171,279,179,377,167,432,176,498,159,590,169,594,204,-22,202);
  }
  function amsterdam(){
    town(190,68,far);
    for(let x=-24,i=0;x<590;x+=48,i++){
      const y=81+Math.sin(i*3.7)*18+Math.cos(i*2)*11;
      const c=[mid,"#b05350","#55345a","#8c494d",ink][i%5];
      box(x,y,46,191-y,c);
      if(i%3===0){
        for(let j=0;j<4;j++)box(x+j*5,y-j*7,46-10*j,8,c);
      }else if(i%3===1){
        disc(x+23,y-10,12,c);box(x+10,y-11,26,14,c);
      }else poly(c,x,y+1,x+23,y-24,x+46,y+1);
      box(x+20,y-10,6,9,light);
      for(let k=0;k<4;k++){
        const row=y+7+k*(166-y)/4;
        windows(x+6,row,3,1,13,0,7,12);box(x+4,row+12,38,1,"#ffc58999");
      }
      box(x+16,166,14,24,ink);
    }
    box(-30,183,620,9,ink);
    for(const x of [20,188,477,540]){
      box(x,140,3,46,ink);disc(x+1,137,5,light);
    }
  }

  ctx.save();
  ctx.beginPath();ctx.rect(0,0,560,280);ctx.clip();
  box(0,0,560,190,gradient(0,160,sky,horizon));
  layer(3,()=>{
    const glowSky=ctx.createRadialGradient(sunX,sunY,27,sunX,sunY,139);
    glowSky.addColorStop(0,"#fff19d88");glowSky.addColorStop(1,"#fff19d00");
    box(0,0,560,190,glowSky);disc(sunX,sunY,39,glow);
    for(let i=0;i<18;i++){
      const x=random()*640-80+10*Math.sin(time*.24+i),y=random()*105+10;
      poly("#fff1cc38",x-40,y,x,y-random()*5,x+random()*100,y+1);
    }
  });
  layer(8,()=>[london,paris,porto,sarajevo,mallorca,dubrovnik,amsterdam][index]());
  const sea=index===3?191:186;
  box(0,sea,560,280-sea,gradient(sea,280,water,ink));
  for(let i=0;i<165;i++){
    const y=sea+random()*85;
    const x=random()*560+5*Math.sin(time*1.4+i);
    box(x,y,random()*27+2,1+random()*2,i%2?"#ffffff34":"#160c3335");
  }
  for(let i=0;i<33;i++){
    const x=sunX+3*look+Math.sin(time+i)*8;
    const w=random()*56+3;
    box(x-w/2,sea+i*2,w,1.4,"#ffe09699");
  }
  layer(16,()=>{
    if(index===4){
      poly(ink,-30,191,9,154,81,178,139,207,218,231,322,288,-30,288);
      stroke(ink,12,41,203,62,131,43,85,63,53);
      stroke(ink,6,57,143,106,106,123,61);
      for(let i=0;i<130;i++){
        const x=random()*210-40;
        disc(x,48+Math.sin(x*.06)*7+random()*29,7+random()*13,ink);
      }
    }
    if([2,4,5].includes(index)){
      const x=392+12*Math.sin(time*.25),y=223+1.5*Math.sin(time*1.6);
      poly(ink,x-31,y,x+34,y,x+19,y+8,x-21,y+8);
      poly("#fff1d4",x-1,y-52,x-1,y-3,x-28,y-3);
      poly("#ffd997",x+3,y-44,x+22,y-4,x+3,y-4);
    }else{
      // A foreground bridge frames the far bank.
      for(let i=0;i<4;i++){
        ctx.beginPath();ctx.arc(87+i*172,283,93,Math.PI,Math.PI*2);
        ctx.strokeStyle=ink;ctx.lineWidth=13;ctx.stroke();
      }
      box(-24,181,610,8,ink);
      for(let x=-20;x<605;x+=13)box(x,174,1,8,ink);
      box(-24,173,610,1.5,ink);
    }
    for(let i=0;i<5;i++){
      const x=126+24*i+36*Math.sin(time*.22),y=34+Math.sin(i*1.8)*14+5*Math.cos(time*.7+i);
      const wing=3+2*Math.sin(time*3+i);
      stroke(ink,1.7,x-6,y-wing,x,y,x+6,y-wing);
    }
  });
  ctx.restore();
}
