// Parametric candy rings, stars, beads and coils. Normals come from the
// actual mesh surface so highlights travel when the camera orbits.
const tau=2*Math.PI;
function surface(kind,u,v) {
  const a=u*tau,b=v*tau,c=Math.cos(a),s=Math.sin(a);
  if(kind==='ring') {
    const r=.73+.27*Math.cos(b);
    return [r*c,r*s,.27*Math.sin(b)];
  }
  if(kind==='coil') {
    const r=.48+.17*Math.cos(b);
    return [r*Math.cos(a*2.7),2*u-1+.17*Math.sin(b),r*Math.sin(a*2.7)];
  }
  const lat=(v-.5)*Math.PI;
  const r=Math.cos(lat)*(kind==='star'?.81+.19*Math.cos(5*a):1);
  return [r*c,r*s,Math.sin(lat)*(kind==='star'?.39:1)];
}
function mesh(kind) {
  const vertices=[],indices=[],n=96,m=24;
  for(let i=0;i<=n;i++) for(let j=0;j<=m;j++){
    const u=i/n,v=j/m,p=surface(kind,u,v);
    const diff=(a,b)=>a.map((x,k)=>x-b[k]);
    const [a,b,c]=diff(surface(kind,u+.0001,v),surface(kind,u-.0001,v));
    const [x,y,z]=diff(surface(kind,u,v+.0001),surface(kind,u,v-.0001));
    const normal=[b*z-c*y,c*x-a*z,a*y-b*x];
    const len=Math.hypot(...normal)||1;
    vertices.push(...p,...normal.map(value=>value/len));
    const k=i*(m+1)+j;
    if(i<n&&j<m) indices.push(k,k+m+1,k+1,k+1,k+m+1,k+m+2);
  }
  return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices)};
}

const shapes=[
  ['ring',.905,.26,.063,'ff5189',.7], ['star',.531,.278,.053,'ffb326',.16],
  ['coil',.54,.75,.072,'9461ff',-.66], ['star',.895,.72,.068,'ffc229',-.42],
  ['ball',.853,.52,.017,'9750ec',0], ['ball',.606,.156,.015,'ff6c45',0],
  ['ring',.805,.89,.035,'33c9bc',.43], ['ball',.492,.52,.012,'18cebf',0],
];
export function createFloaters(canvas) {
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true});
  if(!gl) return null;
  const program=gl.createProgram();
  function attach(type,source) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER,`
    attribute vec3 pos, norm;
    uniform vec3 turn;
    uniform vec2 center, size;
    varying vec3 N;
    mat2 rotate(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    vec3 orient(vec3 v){
      v.yz=rotate(turn.x)*v.yz;
      v.xz=rotate(turn.y)*v.xz;
      v.xy=rotate(turn.z)*v.xy;
      return v;
    }
    void main(){
      vec3 p=orient(pos); N=orient(norm);
      float w=1.-p.z*.115;
      gl_Position=vec4(center*w+size*p.xy,-.3*p.z,w);
    }`);
  attach(gl.FRAGMENT_SHADER,`
    precision mediump float;
    uniform vec3 paint;
    varying vec3 N;
    void main(){
      vec3 n=normalize(N);
      if(n.z<0.) n=-n;
      vec3 light=normalize(vec3(-.55,.78,.72));
      float d=max(0.,dot(n,light));
      float shine=max(0.,dot(normalize(light+vec3(0.,0.,1.)),n));
      vec3 col=paint*(.55+.53*d)+vec3(.09,.012,.055);
      col+=vec3(1.,.95,.86)*(.68*pow(shine,50.)+.20*pow(shine,8.));
      col+=vec3(.4,.26,.39)*pow(1.-n.z,3.);
      gl_FragColor=vec4(col,1.);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  const loc=name=>gl.getUniformLocation(program,name);
  const center=loc('center'),size=loc('size'),turn=loc('turn'),paint=loc('paint');
  const attributes=['pos','norm'].map(name=>gl.getAttribLocation(program,name));
  attributes.forEach(i=>gl.enableVertexAttribArray(i));
  function buffer(target,data){
    const id=gl.createBuffer();
    gl.bindBuffer(target,id);
    gl.bufferData(target,data,gl.STATIC_DRAW);
    return id;
  }
  const assets={};
  for (const [kind] of shapes) if(!assets[kind]){
    const {vertices,indices}=mesh(kind);
    assets[kind]=[buffer(gl.ARRAY_BUFFER,vertices),buffer(gl.ELEMENT_ARRAY_BUFFER,indices),indices.length];
  }
  return {
    draw(progress,time,small) {
      const w=canvas.clientWidth,h=canvas.clientHeight,ratio=Math.min(devicePixelRatio,1.6);
      if(!w||!h)return;
      if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
        gl.viewport(0,0,canvas.width,canvas.height);
      }
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      const phase=progress*Math.PI;
      shapes.forEach(([kind,x,y,r,tint,tilt],i)=>{
        const [v,e,count]=assets[kind];
        gl.bindBuffer(gl.ARRAY_BUFFER,v);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);
        attributes.forEach((id,j)=>gl.vertexAttribPointer(id,3,gl.FLOAT,false,24,j*12));
        const spin=phase*(i%2?1:-1);
        const orbit=(x-.71)*Math.cos(spin)-(y-.5)*Math.sin(spin)*.51;
        const rise=(y-.5)*Math.cos(spin)+(x-.71)*Math.sin(spin)*1.75;
        const px=small?.5+orbit*1.73:.5+.215*Math.cos(phase)+orbit;
        const py=(small?.65:.51)+rise*(small?.57:.95)+Math.sin(time*1.25+i)*.011;
        const scale=r*Math.min(w,h*1.32)*(small?.84:.81)*(1+.24*Math.sin(spin*2));
        gl.uniform2f(center,px*2-1,1-py*2);
        gl.uniform2f(size,2*scale/w,2*scale/h);
        gl.uniform3f(turn,.38+spin+.16*Math.sin(time+i),.32+spin*1.4+.2*Math.cos(time+i),tilt+spin+.1*Math.sin(time+i));
        gl.uniform3fv(paint,tint.match(/../g).map(x=>parseInt(x,16)/255));
        gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
      });
    },
    dispose(){ Object.values(assets).forEach(([a,b])=>{gl.deleteBuffer(a);gl.deleteBuffer(b)}); gl.deleteProgram(program); },
  };
}
