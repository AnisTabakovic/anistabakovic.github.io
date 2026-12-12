(() => {
  const stage = $(".stage"), art = $(".art"), portrait = $(".portrait");
  const chrome = $("#chrome"), dust = $("#particles"), ctx = dust.getContext("2d");
  const small = matchMedia("(width < 560px), (width <= 1024px) and (orientation:portrait)");
  const clamp = v => Math.max(0,Math.min(1,v));
  function smooth(v) { const t=clamp(v); return t*t*(3-2*t); }
  let model, photo, textBand, height, ratio, w, h, painted=false;
  let tx=0, ty=0, x=0, y=0, draw, frame, last=0, progress=0;

  function points(map,columns,rows) {
    const list=[];
    for(let i=0;i<map.length;i++) {
      const value=map.charCodeAt(i);
      if(value) list.push([(i%columns+.5)/columns,(Math.floor(i/columns)+.5)/rows,value]);
    }
    return list;
  }
  const start=points(particleMaps[0],190,152), end=points(particleMaps[1],100,125);
  // Give each point a repeatable path, so reversing the scroll retraces the same motion.
  let seed=76;
  function random() {
    seed=(seed*16807)%2147483647;
    return seed/2147483647;
  }
  const dots=end.map((to,i)=>{
    const from=start[Math.floor(i*start.length/end.length)];
    return {from,to,angle:random()*Math.PI*2,depth:random(),radius:.045+.32*random()**1.7,
      shift:.11*from[0]+random()*.095,spark:random()<.065};
  });
  const shades=Array.from({length:64},(_,i)=>"rgb("+(23+i*3.55)+","+(38+i*3.36)+","+(59+i*3.1)+")");
  const highlights=["#76ecdf","#b8dfff","#69bbff","#a9abff","#eefaff"];

  function particles(p) {
    if(painted) ctx.clearRect(0,0,w,h);
    painted=p>.045 && p<.955 && motion.matches;
    if(!painted) return;
    const fade=smooth((p-.045)/.125)*(1-smooth((p-.76)/.195));
    const dark=document.documentElement.dataset.theme!=="light";
    const dimension=Math.min(model.width,h*.87);
    // Interpolate in a space with the copy and actions removed. Fade out at
    // the upper edge and reform below it, even when scrolling in reverse.
    const endY=photo.top-(textBand?.height ?? 0);
    const scale=Math.max(.8,Math.min(1.6,photo.width/345));
    const add=dark?"lighter":"source-over";
    ctx.globalCompositeOperation=add;
    for(const dot of dots){
      const t=smooth((p-.095-dot.shift)/.48);
      const wave=Math.sin(t*Math.PI);
      const spread=wave*dot.radius*dimension;
      const angle=dot.angle+t*3.3;
      const a=dot.from,b=dot.to;
      const dx=(model.left+a[0]*model.width)*(1-t)+(photo.left+b[0]*photo.width)*t+Math.cos(angle)*spread;
      let dy=(model.top+a[1]*model.height)*(1-t)+(endY+b[1]*photo.height)*t+Math.sin(angle)*spread*.87;
      let opacity=fade;
      if(textBand){
        const distance=dy-textBand.top;
        opacity*=smooth(Math.abs(distance)/36);
        if(distance>=0) dy+=textBand.height;
      }
      const tone=Math.min(255,Math.max(0,2.05*(b[2]-122)+122));
      const color=(a[2]*(1-t)+tone*t)|0;
      const settle=smooth((t-.74)/.26);
      const cloudSize=scale*(1.16+dot.depth*1.24+wave*(dot.spark?1.85:.62));
      const size=cloudSize*(1-settle)+photo.width*.00825*settle;
      ctx.fillStyle=wave>.18 && (dot.spark||dot.depth>.61)
        ? highlights[Math.floor(dot.angle*.79)] : shades[(dark?color:255-color)>>2];
      if(dot.spark && wave>.08){
        ctx.globalAlpha=opacity*.095*wave;
        ctx.fillRect(dx-size*1.8,dy-size*1.8,size*3.6,size*3.6);
        ctx.globalAlpha=opacity*.45*wave;
        ctx.fillRect(dx+Math.sin(angle)*size*1.6,dy-Math.cos(angle)*size*1.6,size*.68,size*.68);
      }
      ctx.globalAlpha=opacity*((.56+.43*dot.depth)*(1-settle)+.965*settle);
      ctx.fillRect(dx-size/2,dy-size/2,size,size);
    }
    ctx.globalCompositeOperation="source-over";
    ctx.globalAlpha=1;
  }
  const handle=chrome.parentElement;
  let manual=false;
  let grip=null, moved=false, turn=0, tilt=0, speed=0, returning=false;
  const limit=value=>Math.max(-.74,Math.min(.74,value));

  let visible=true;
  if("IntersectionObserver" in window){
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      if(visible) redraw();
    }).observe(art);
  }
  function redraw(){
    if(frame || !draw || !visible || document.hidden || progress>=.29) return;
    frame=requestAnimationFrame(animate);
  }

  function animate(time) {
    frame=0;
    if(!draw || !visible || document.hidden || progress>=.29) return;
    const elapsed=time-last;
    if(!manual && !grip && motion.matches && elapsed<1000/(small.matches?30:48)){
      redraw();
      return;
    }
    const dt=Math.min(elapsed,50);
    last=time;
    const ease=motion.matches ? 1-Math.exp(-dt/170) : 1;
    x+=((motion.matches?tx:0)-x)*ease;
    y+=((motion.matches?ty:0)-y)*ease;
    if(!manual && !grip && motion.matches){
      turn+=speed*dt;
      if(Math.abs(turn)>Math.PI) turn-=Math.sign(turn)*Math.PI*2;
      speed*=Math.exp(-dt/175);
      if(returning){
        turn*=1-ease;
        tilt*=1-ease;
        if(Math.abs(turn)+Math.abs(tilt)<.001) returning=false;
      }
    }
    // Align the released ribbon with the start of the particle path.
    const align=1-smooth(progress/.18);
    draw(x*align,y*align,motion.matches && !manual ? time*.001 : 0,turn*align,tilt*align);
    handle.classList.add("live");
    if(motion.matches && !manual) redraw();
  }

  function resetView(){
    speed=tx=ty=0;
    turn=Math.atan2(Math.sin(turn),Math.cos(turn));
    returning=motion.matches && !manual;
    if(!returning) turn=tilt=0;
    redraw();
  }

  function release(e){
    if(!grip || (e && e.pointerId!==grip.id)) return;
    if(!e || e.type!=="pointerup" || e.timeStamp-grip.time>75 || !motion.matches) speed=0;
    const id=grip.id;
    grip=null;
    turn=Math.atan2(Math.sin(turn),Math.cos(turn));
    handle.classList.remove("dragging");
    if(handle.hasPointerCapture(id)) handle.releasePointerCapture(id);
    redraw();
  }

  function enableRotation(){
    if(!draw) init();
    if(!draw){
      draw=manualSignature(handle);
      manual=!!draw;
    }
  }
  handle.addEventListener("pointerdown",e=>{
    if(!e.isPrimary || e.button!==0 || grip || progress>.08) return;
    enableRotation();
    if(!draw) return;
    grip={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp};
    moved=returning=false;
    speed=0;
    handle.setPointerCapture(e.pointerId);
    handle.classList.add("dragging");
    redraw();
  });
  handle.addEventListener("pointermove",e=>{
    if(!grip || e.pointerId!==grip.id) return;
    const dx=e.clientX-grip.x, dy=e.clientY-grip.y;
    if(!moved && Math.hypot(dx,dy)<4) return;
    moved=true;
    const step=dx*5.6/model.width;
    turn+=step;
    tilt=limit(tilt-dy*2.7/model.height);
    speed=Math.max(-.012,Math.min(.012,step/Math.max(8,e.timeStamp-grip.time)));
    grip.x=e.clientX;
    grip.y=e.clientY;
    grip.time=e.timeStamp;
    redraw();
  });
  for(const event of ["pointerup","pointercancel","lostpointercapture"]){
    handle.addEventListener(event,release);
  }
  handle.addEventListener("click",e=>{
    if(!moved || e.detail===0) resetView();
    moved=false;
  });
  handle.addEventListener("keydown",e=>{
    if(e.key==="Home" || e.key==="Escape"){ resetView(); return; }
    const step={ArrowLeft:[-.26,0],ArrowRight:[.26,0],ArrowUp:[0,.16],ArrowDown:[0,-.16]}[e.key];
    if(!step) return;
    e.preventDefault();
    enableRotation();
    returning=false;
    speed=0;
    turn+=step[0];
    tilt=limit(tilt+step[1]);
    redraw();
  });
  window.addEventListener("blur",()=>release());
  let target=0, morphFrame=0, lastMorph=0;
  function update(){
    target=clamp(-$(".intro").getBoundingClientRect().top/height);
    if(!motion.matches || !lastMorph || Math.abs(target-progress)<.002){
      progress=target;
      paint();
    } else if(!morphFrame) {
      morphFrame=requestAnimationFrame(morph);
    }
  }
  function morph(now){
    morphFrame=0;
    const dt=Math.min(40,Math.max(1,now-lastMorph));
    lastMorph=now;
    progress+=(target-progress)*(1-Math.exp(-dt/72));
    if(Math.abs(target-progress)<.002) progress=target;
    paint();
    if(target!==progress) morphFrame=requestAnimationFrame(morph);
  }
  function paint() {
    const stackedStill=small.matches && !motion.matches;
    art.style.opacity=1-smooth((progress-.085)/.185);
    portrait.style.opacity=smooth((progress-.755)/.19);
    if(!motion.matches) {
      // With reduced motion, both images follow their own section instead of
      // switching to a fixed portrait while the text is still passing through.
      art.style.opacity=Number(stackedStill ? progress<1 : progress<.45);
      portrait.style.opacity=Number(stackedStill ? progress>0 : progress>=.45);
      speed=0;
    }
    if(progress>.08) release();
    if(progress>=.18) turn=tilt=speed=0;
    handle.disabled=progress>.08;
    particles(progress);
    redraw();
  }
  function measure() {
    const about=$("#about");
    height=$(".hero").offsetHeight;
    if(small.matches){
      // Pin the drawing surface to the document, not the viewport. Its edges
      // follow the name and About text without waiting for a scroll event.
      const title=$(".identity"), pitch=$(".pitch");
      const top=title.offsetTop+title.offsetHeight;
      const bottom=height+$(".about>div").offsetTop;
      const pitchY=pitch.offsetTop-top;
      stage.style.position="absolute";
      stage.style.width="100%";
      stage.style.top=top+"px";
      stage.style.height=(bottom-top)+"px";
      stage.style.setProperty("--artY",(pitchY/2)+"px");
      stage.style.setProperty("--photoY",(bottom-top-portrait.offsetHeight/2-34)+"px");
      // Leave room for the glow around the largest sparks.
      const padding=22;
      textBand={top:pitchY-padding,height:pitch.offsetHeight+2*padding};
    } else {
      stage.style.removeProperty("position");
      stage.style.removeProperty("width");
      stage.style.removeProperty("top");
      stage.style.height=about.offsetHeight+"px";
      stage.style.setProperty("--artY",height/2+"px");
      stage.style.removeProperty("--photoY");
      textBand=null;
    }
    w=stage.offsetWidth;
    h=stage.offsetHeight;
    const rect=stage.getBoundingClientRect();
    function relative(node) {
      const r=node.getBoundingClientRect();
      return {left:r.left-rect.left,top:r.top-rect.top,width:r.width,height:r.height};
    }
    model=relative(art);
    photo=relative(portrait);
    ratio=Math.min(devicePixelRatio,1.6,Math.sqrt(6000000/(w*h)));
    const pixelWidth=Math.round(w*ratio), pixelHeight=Math.round(h*ratio);
    if(dust.width!==pixelWidth) dust.width=pixelWidth;
    if(dust.height!==pixelHeight) dust.height=pixelHeight;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const renderWidth=Math.round(Math.min(small.matches?900:1800,model.width*Math.max(1.5,ratio)));
    if(chrome.width!==renderWidth || chrome.height!==Math.round(renderWidth*.8)){
      chrome.width=renderWidth;
      chrome.height=Math.round(renderWidth*.8);
    }
    last=-1000;
    lastMorph=0;
    update();
    lastMorph=performance.now();
  }
  function init() {
    if(draw) return;
    try { draw=signatureScene(chrome); }
    catch(error) { console.warn("Using the static signature.",error); }
    update();
  }
  window.addEventListener("pointermove",e=>{
    if(manual || grip || !motion.matches || e.pointerType!=="mouse" || progress>.08) return;
    tx=clamp((e.clientX-model.left+model.width*.35)/(model.width*1.35))*2-1;
    ty=clamp(e.clientY/h)*2-1;
  },{passive:true});
  document.documentElement.addEventListener("pointerleave",()=>tx=ty=0);
  chrome.addEventListener("webglcontextlost",e=>{
    e.preventDefault();
    release();
    if(!manual){
      draw=null;
      handle.classList.remove("live");
    }
  });
  chrome.addEventListener("webglcontextrestored",init);
  document.addEventListener("visibilitychange",()=>{ if(document.hidden) release(); update(); });
  motion.addEventListener("change",()=>{ init(); update(); });
  let pending=false;
  window.addEventListener("scroll",()=>{
    if(pending) return;
    pending=true;
    requestAnimationFrame(()=>{pending=false; update();});
  },{passive:true});
  let measureFrame;
  function scheduleMeasure(){
    if(measureFrame) return;
    measureFrame=requestAnimationFrame(()=>{ measureFrame=0; measure(); });
  }
  window.addEventListener("resize",scheduleMeasure);
  if("ResizeObserver" in window){
    const observer=new ResizeObserver(scheduleMeasure);
    for(const el of [$(".hero"),$(".identity"),$(".pitch"),$("#about")]) observer.observe(el);
  }
  measure();
  if("requestIdleCallback" in window) requestIdleCallback(init,{timeout:1500});
  else setTimeout(init,250);
})();
