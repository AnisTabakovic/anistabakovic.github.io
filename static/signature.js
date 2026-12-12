// One closed path. The stroke passes over and under its crossbar.
function signatureMesh() {
  const start = [-.76,.51,.04];
  const curves = [
    [[-.44,.51,.35],[-.18,-.6,.28],[.125,-.6,0]],
    [[.395,-.6,-.24],[.215,.5,-.28],[.53,.5,-.04]],
    [[.82,.5,.16],[.98,.015,.25],[.52,.045,.23]],
    [[.12,.07,.21],[-.24,.08,-.25],[-.575,.09,-.25]],
    [[-1.015,.10,-.25],[-1.04,.51,-.16],start]
  ];
  function path(t) {
    const k=(t+curves.length)%curves.length, i=Math.floor(k), f=k-i, u=1-f;
    const a=i?curves[i-1][2]:start,[b,c,d]=curves[i];
    return a.map((v,j)=>u*u*u*v+3*u*u*f*b[j]+3*u*f*f*c[j]+f*f*f*d[j]);
  }
  const unit=v=>{ const len=Math.hypot(...v); return v.map(x=>x/len); };
  const diff=(a,b)=>a.map((x,i)=>x-b[i]);
  const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
  const tau=Math.PI*2, rows=350, cols=56;
  const positions=[], vertices=[], indices=[];
  for(let i=0;i<rows;i++){
    const t=i*curves.length/rows;
    const p=path(t), tangent=unit(diff(path(t+.001),path(t-.001)));
    const side=unit([-tangent[1],tangent[0],0]), up=cross(tangent,side);
    const twist=.77*Math.sin(t*tau*3/curves.length+.72)+.2*Math.sin(t*tau/curves.length);
    const c=Math.cos(twist),s=Math.sin(twist);
    for(let j=0;j<cols;j++){
      const a=tau*j/cols;
      const shape=x=>Math.sign(x)*Math.pow(Math.abs(x),.46);
      const u=.12*shape(Math.cos(a)),v=.059*shape(Math.sin(a));
      positions.push(p.map((x,k)=>x+side[k]*(c*u-s*v)+up[k]*(s*u+c*v)));
    }
  }
  const id=(i,j)=>((i+rows)%rows)*cols+(j+cols)%cols;
  for(let i=0;i<rows;i++) for(let j=0;j<cols;j++){
    const a=id(i,j),b=id(i+1,j),c=id(i,j+1),d=id(i+1,j+1);
    const du=diff(positions[b],positions[id(i-1,j)]);
    const dv=diff(positions[c],positions[id(i,j-1)]);
    vertices.push(...positions[a],...unit(cross(dv,du)));
    indices.push(a,b,c,c,b,d);
  }
  return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices)};
}

// Colour of the studio reflected in the brushed metal, indexed by surface normal.
function signatureLight() {
  const size=512, data=new Uint8ClampedArray(size*size*4);
  const glow=(x,w)=>Math.exp(-((x/w)**2));
  for(let i=0;i<size*size;i++){
    let x=(i%size+.5)*2/size-1,y=(Math.floor(i/size)+.5)*2/size-1;
    const z=Math.sqrt(Math.max(0,1-x*x-y*y));
    const v=y+.32*x+.1*Math.sin(4*x-1);
    const studio=21+115*glow(v+.38,.43)+143*glow(v+.32,.083)+70*glow(v-.49,.22)
      +90*glow(v-.55,.055)+128*glow(v+.76,.05)+100*glow(z,.23);
    const blue=glow(v-.23,.31)*(.8+.2*Math.sin(5*x));
    const sky=glow(x+.61,.29)*glow(y-.18,.53);
    const violet=glow(x-.59,.3)*glow(y-.36,.5);
    data[i*4]=studio*.89+8*blue+30*violet;
    data[i*4+1]=studio*.97+52*blue+82*sky;
    data[i*4+2]=studio+12+111*blue+69*sky+58*violet;
    data[i*4+3]=255;
  }
  return new Uint8Array(data.buffer);
}
function poseFor(x,y,time) {
  return [.09+x*.42+Math.sin(time*.67)*.082,-.08+y*.34+.064*Math.cos(time*.77),-.045+.046*Math.sin(time*.61)+x*.063];
}

// Keep the long stroke inside the frame even at steep vertical angles.
function signaturePose(x,y,time,turn,tilt) {
  const angles=poseFor(x,y,time);
  angles[0]+=turn;
  angles[1]+=tilt;
  const t=Math.min(1,Math.max(0,(Math.abs(angles[1])+Math.abs(angles[2])-.28)/.57));
  return {angles,fit:1-.20*t*t*(3-2*t)};
}

function signatureScene(canvas) {
  const gl=canvas.getContext("webgl",{alpha:true,antialias:true,depth:true,powerPreference:"low-power"});
  if(!gl) return null;
  const program=gl.createProgram();
  function shader(type,source) {
    const part=gl.createShader(type);
    gl.shaderSource(part,source);
    gl.compileShader(part);
    if(!gl.getShaderParameter(part,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(part));
    gl.attachShader(program,part);
    gl.deleteShader(part);
  }
  shader(gl.VERTEX_SHADER,`
    attribute vec3 position, normal;
    uniform vec3 angles;
    uniform float fit;
    varying mediump vec3 surface;
    varying mediump float depth;
    vec3 rotatePoint(vec3 p){
      vec3 c=cos(angles), s=sin(angles);
      p.xz=vec2(p.x*c.x+p.z*s.x, p.z*c.x-p.x*s.x);
      p.yz=vec2(p.y*c.y-p.z*s.y, p.y*s.y+p.z*c.y);
      p.xy=vec2(p.x*c.z-p.y*s.z, p.x*s.z+p.y*c.z);
      return p;
    }
    void main(){
      vec3 point=rotatePoint(position);
      surface=rotatePoint(normal);
      depth=point.z;
      gl_Position=vec4(fit*point.x/1.2,-fit*point.y/.96,-point.z*.75,1.);
    }
  `);
  shader(gl.FRAGMENT_SHADER,`
    precision mediump float;
    varying mediump vec3 surface;
    varying mediump float depth;
    uniform sampler2D studio;
    void main(){
      vec2 uv=normalize(surface).xy*.5+.5;
      vec3 metal=texture2D(studio,uv).rgb;
      gl_FragColor=vec4(metal*clamp(.82+.67*depth,.25,1.),1.);
    }
  `);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const {vertices,indices}=signatureMesh();
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  for (const [name,offset] of [["position",0],["normal",12]]) {
    const attr=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(attr);
    gl.vertexAttribPointer(attr,3,gl.FLOAT,false,24,offset);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,512,512,0,gl.RGBA,gl.UNSIGNED_BYTE,signatureLight());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.clearColor(0,0,0,0);
  gl.enable(gl.DEPTH_TEST);
  const angles=gl.getUniformLocation(program,"angles");
  const scale=gl.getUniformLocation(program,"fit");
  return (x,y,time,turn=0,tilt=0)=>{
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const pose=signaturePose(x,y,time,turn,tilt);
    gl.uniform3fv(angles,pose.angles);
    gl.uniform1f(scale,pose.fit);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
  };
}

// On devices without WebGL, rasterise the same mesh only during user interaction.
function manualSignature(handle) {
  const canvas=document.createElement("canvas");
  const ctx=canvas.getContext("2d");
  if(!ctx) return null;
  const {vertices,indices}=signatureMesh(), light=signatureLight();
  const width=640, height=512;
  canvas.width=width;
  canvas.height=height;
  handle.append(canvas);
  const image=ctx.createImageData(width,height), pixels=image.data;
  const depth=new Float32Array(width*height), projected=new Float32Array(vertices.length);
  return (x,y,time,turn,tilt)=>{
    const {angles,fit}=signaturePose(x,y,time,turn,tilt);
    const [ca,cb,cc]=angles.map(Math.cos), [sa,sb,sc]=angles.map(Math.sin);
    const scale=width*fit/2.4;
    pixels.fill(0);
    depth.fill(-Infinity);
    const p=projected;
    for(let i=0;i<vertices.length;i+=3){
      const u=vertices[i],v=vertices[i+1],z=vertices[i+2];
      const a=u*ca+z*sa, b=z*ca-u*sa, c=v*cb-b*sb;
      p[i]=a*cc-c*sc;
      p[i+1]=a*sc+c*cc;
      p[i+2]=v*sb+b*cb;
      if(i%6===0){
        p[i]=width/2+p[i]*scale;
        p[i+1]=height/2+p[i+1]*scale;
      }
    }
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i]*6,b=indices[i+1]*6,c=indices[i+2]*6;
      const x=p[a],y=p[a+1],u=p[b]-x,v=p[b+1]-y,s=p[c]-x,t=p[c+1]-y;
      const area=u*t-v*s;
      if(!area) continue;
      const left=Math.max(0,Math.ceil(x+Math.min(0,u,s))), right=Math.min(width-1,x+Math.max(0,u,s));
      const top=Math.max(0,Math.ceil(y+Math.min(0,v,t))), bottom=Math.min(height-1,y+Math.max(0,v,t));
      for(let row=top;row<=bottom;row++) for(let col=left;col<=right;col++){
        const f=((col-x)*t-(row-y)*s)/area, g=((row-y)*u-(col-x)*v)/area, h=1-f-g;
        if(f<0 || g<0 || h<0) continue;
        const z=h*p[a+2]+f*p[b+2]+g*p[c+2];
        const index=col+width*row;
        if(z<depth[index]) continue;
        depth[index]=z;
        const nx=h*p[a+3]+f*p[b+3]+g*p[c+3],ny=h*p[a+4]+f*p[b+4]+g*p[c+4];
        const offset=4*(Math.min(511,Math.floor((1+nx)*256))+512*Math.min(511,Math.floor((1+ny)*256)));
        const shade=Math.max(.25,Math.min(1,.82+.67*z));
        for(let channel=0;channel<3;channel++) pixels[index*4+channel]=light[offset+channel]*shade;
        pixels[index*4+3]=255;
      }
    }
    ctx.putImageData(image,0,0);
  };
}
