import { glyphs } from './glyphs.ts'

// The home screen: a corridor written in code, with one open door at the far end.
const vertex = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'
const fragment = `precision highp float;
uniform vec2 size, aim, look;
uniform float time;
uniform sampler2D ink;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float box(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
// One surface of falling code. x picks the column and y is the distance along the fall.
float code(vec2 p,vec2 cell,float px,float salt,out float head){
  vec2 q=p/cell;float col=floor(q.x);float k=hash(vec2(col,salt));
  float row=floor(q.y);
  float run=fract((row/(16.+k*26.))+time*(.10+k*.16)+k*7.);
  head=smoothstep(.955,1.,run);
  float trail=pow(run,2.6);
  float swap=floor(time*(1.+3.*hash(vec2(row,col)))+k*9.);
  float id=floor(hash(vec2(col+swap*.37,row+salt))*32.);
  vec2 g=fract(q);g=vec2(g.x,1.-g.y);
  vec2 at=(vec2(mod(id,8.),floor(id/8.))+.06+g*.88)/vec2(8.,4.);
  float mark=texture2D(ink,at).r;
  // Far away the marks are smaller than a pixel, so use the brightness they would average to.
  mark=mix(.24,mark,smoothstep(3.,9.,px));
  return mark*(.10+trail*1.25+head*1.6);
}
void main(){
  vec2 uv=(gl_FragCoord.xy-aim*size)/size.y;
  uv+=look*.035;
  const float W=.92,H=1.22,END=15.;
  vec3 dir=vec3(uv,.92);
  float tx=W/max(abs(dir.x),1e-4),ty=H/max(abs(dir.y),1e-4);
  float t=min(tx,ty);
  vec3 hit=dir*t;
  float walk=time*.32;
  float lum=0.,white=0.,head=0.;
  vec2 cell=vec2(.074,.104);
  if(hit.z*1.<END){
    float z=hit.z+walk;
    float px=cell.x/t*.92*size.y;
    float fade=exp(-hit.z*.075);
    float lit=0.;
    if(tx<ty){
      float side=sign(dir.x);
      // Doors on both sides, each a little recessed and each one shut.
      float bay=mod(z+side*.7,3.)-1.5;
      float d=box(vec2(bay,hit.y+.24),vec2(.46,.98));
      float frame=smoothstep(.05,.0,abs(d-.035));
      float panel=min(abs(box(vec2(bay,hit.y-.26),vec2(.3,.34))),abs(box(vec2(bay,hit.y+.72),vec2(.3,.34))));
      lit=d<0.?.34:.72;
      lit+=frame*1.3+(d<0.?smoothstep(.03,0.,panel)*.7:0.);
      lit*=.72+.4*smoothstep(-1.2,1.2,hit.y);
      lum=code(vec2(z*side,hit.y),cell,px,side+3.,head)*lit;
      lum+=frame*(.09+.10*hash(vec2(floor(z*side/cell.x),floor(hit.y/cell.y))));
    }else if(dir.y>0.){
      float bay=mod(z,2.6)-1.3;
      float lamp=smoothstep(.06,-.02,box(vec2(hit.x,bay),vec2(.34,.5)));
      lum=code(vec2(hit.x,-z),cell,px,9.,head)*(.34+lamp*1.9);
      white+=lamp*.16*fade;
    }else{
      lum=code(vec2(hit.x,z),cell,px,5.,head)*.62;
      // Light from the doorway runs down the polished floor.
      float shine=exp(-abs(hit.x)*2.4)*exp(-(END-hit.z)*.17);
      lum*=1.+shine*2.;white+=shine*.62;
    }
    lum*=fade*1.25;
    white+=exp(-(END-hit.z)*.5)*.32;
  }
  // The end wall and the open door.
  vec2 e=dir.xy*END/dir.z;
  float door=box(e-vec2(0.,-.18),vec2(.46,1.04));
  if(hit.z>=END){float hh;lum=code(e,cell*1.5,8.,2.,hh)*.9;}
  float open=hit.z>=END?smoothstep(.02,-.02,door):0.;
  float s=max(door,0.);
  float wall=hit.z>=END?.35+lum:1.;
  white+=(exp(-s*3.2)*.6+exp(-s*.7)*.17)*wall;
  white=max(white,open*1.5);
  vec2 f=e-vec2(.02,-1.02);
  // Someone in a long coat, already most of the way out.
  float h=clamp(f.y,0.,1.3);
  float man=length((f-vec2(.0,1.2))*vec2(1.12,.92))-.078;
  man=min(man,box(f-vec2(0.,1.09),vec2(.03,.06)));
  float broad=mix(.185,.098,smoothstep(.12,.72,h))+.052*smoothstep(.74,.98,h)-.13*smoothstep(.98,1.1,h);
  man=min(man,max(abs(f.x+.012*sin(h*5.))-broad,max(f.y-1.09,.2-.05*f.x-f.y)));
  man=max(man,-(max(abs(f.x-.02)-.022*(1.-smoothstep(.2,.46,f.y)),f.y-.46)));
  man=min(man,min(box(f-vec2(-.066,.12),vec2(.03,.14)),box(f-vec2(.075,.135),vec2(.03,.12))));
  white*=1.-smoothstep(.02,-.01,man)*.985;
  if(man<0.)lum=0.;
  vec3 col=vec3(.004,.016,.009);
  col+=vec3(.10,.78,.34)*lum*.72+vec3(.55,1.,.68)*pow(lum,2.2)*.42+vec3(.85,1.,.9)*head*lum*.35;
  col+=vec3(.86,1.,.93)*white;
  col*=1.-.42*smoothstep(.35,1.05,length((gl_FragCoord.xy/size-.5)*vec2(1.05,1.)));
  col+=(hash(gl_FragCoord.xy+fract(time))-.5)*.022;
  gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(.92)),1.);
}`

function inkAtlas() {
  const w = 80, h = 112
  const canvas = Object.assign(document.createElement('canvas'), { width: w * 8, height: h * 4 })
  const c = canvas.getContext('2d')!
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.strokeStyle = '#fff'
  c.lineWidth = 1.5
  c.lineCap = 'square'
  glyphs.forEach((d, i) => {
    c.setTransform(8, 0, 0, 8, i % 8 * w, Math.floor(i / 8) * h)
    c.stroke(new Path2D(d))
  })
  return canvas
}

// Draws until stopped. Slow graphics get a softer picture first, and a still one if that is not enough.
export function openHall(canvas: HTMLCanvasElement, still: boolean, aim: () => [number, number]) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' })
  if (!gl) return
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.bindAttribLocation(program, 0, 'p')
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, inkAtlas())
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  const at = (name: string) => gl.getUniformLocation(program, name)
  const [size, aimed, looked, clock] = [at('size'), at('aim'), at('look'), at('time')]
  let density = Math.min(devicePixelRatio, 1.75)
  let frame = 0, last = 0, slow = 0, frozen = still
  const look = [0, 0], want = [0, 0]
  // Begin part-way through the fall so the first picture is already full.
  const start = performance.now() - 40000
  function draw(now: number) {
    const [w, h] = [Math.round(canvas.clientWidth * density), Math.round(canvas.clientHeight * density)]
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h]
    gl!.viewport(0, 0, w, h)
    look.forEach((v, i) => { look[i] = v + (want[i] - v) * 0.05 })
    gl!.uniform2f(size, w, h)
    gl!.uniform2f(aimed, ...aim())
    gl!.uniform2f(looked, look[0], look[1])
    gl!.uniform1f(clock, (now - start) / 1000)
    gl!.drawArrays(gl!.TRIANGLES, 0, 3)
  }
  function tick(now: number) {
    const gap = now - last
    // Thirty pictures a second is enough for a slow walk and halves the work.
    if (gap >= 31) {
      if (last && !document.hidden) slow = gap > 60 ? slow + 1 : Math.max(0, slow - 0.25)
      if (slow > 6) {
        slow = 0
        if (density > 0.8) density *= 0.6
        else frozen = true
      }
      last = now
      draw(now)
    }
    if (!frozen) frame = requestAnimationFrame(tick)
  }
  const point = (e: PointerEvent) => {
    want[0] = e.clientX / innerWidth * 2 - 1
    want[1] = 1 - e.clientY / innerHeight * 2
  }
  const resized = () => { if (frozen) draw(start + 40000) }
  if (still) draw(start + 40000)
  else frame = requestAnimationFrame(tick)
  addEventListener('pointermove', point)
  addEventListener('resize', resized)
  return () => {
    cancelAnimationFrame(frame)
    removeEventListener('pointermove', point)
    removeEventListener('resize', resized)
  }
}
