#version 300 es
precision highp float;uniform vec2 R;uniform float blue,turn;out vec4 o;
float cap(vec3 p,float r,float x0,float x1){p.x-=clamp(p.x,x0,x1);return length(p)-r;}
// A gelatin capsule: the shorter cap slides over the longer body.
float body(vec3 p){return cap(p,.395,-.62,.62);}
float shell(vec3 p){float d=cap(p,.42,.06,.63);d=max(d,-(p.x+.05));return d-.0;}
float map(vec3 p){float a=body(p),b=shell(p);float k=.012;float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
vec3 nor(vec3 p){vec2 e=vec2(.0006,0);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
float soft(vec2 p,vec2 b,float s){vec2 d=abs(p)-b;return smoothstep(s,-s,max(d.x,d.y));}
// A dark studio with one long overhead light, a window to the side and a cool kicker.
vec3 env(vec3 d){vec3 c=mix(vec3(.004,.007,.006),vec3(.02,.03,.026),smoothstep(-1.,1.,d.y));
 if(d.y>.05){vec2 q=d.xz/d.y;c+=vec3(1.,1.,.97)*3.6*soft(q-vec2(-.1,-.25),vec2(1.25,.2),.05);}
 if(d.x<-.1){vec2 q=d.zy/-d.x;c+=vec3(.75,1.,.84)*1.7*soft(q-vec2(-.15,.35),vec2(.22,.55),.05)*(.35+.65*step(.06,abs(fract(q.y*2.2)-.5)));}
 if(d.x>.1){vec2 q=d.zy/d.x;c+=vec3(.8,.95,1.)*1.1*soft(q-vec2(.6,.1),vec2(.1,.9),.05);}
 c+=vec3(.3,.5,.4)*.35*exp(-abs(d.y+.12)*14.);return c;}
void main(){vec3 acc=vec3(0);float al=0.;const int N=5;
for(int i=0;i<N;i++)for(int j=0;j<N;j++){vec2 uv=(gl_FragCoord.xy+(vec2(i,j)+.5)/float(N)-R*.5)/R.y;
 vec3 ro=vec3(0,0,4.2),rd=normalize(vec3(uv*.62,-1.));
 float a=.52,b=.34*turn;mat3 Z=mat3(cos(a),-sin(a),0,sin(a),cos(a),0,0,0,1);mat3 Y=mat3(cos(b),0,sin(b),0,1,0,-sin(b),0,cos(b));mat3 M=Y*Z;
 vec3 p0=M*ro,d0=M*rd;float t=2.5;bool hit=false;for(int k=0;k<110;k++){float d=map(p0+d0*t);if(d<.0004){hit=true;break;}t+=d;if(t>7.)break;}
 if(!hit)continue;al+=1.;
 vec3 p=p0+d0*t,n=nor(p);mat3 I=transpose(M);
 float f=.04+.96*pow(1.-max(dot(n,-d0),0.),5.);
 vec3 refl=env(I*reflect(d0,n));
 // Through the gel to the far wall.
 vec3 r=refract(d0,n,1./1.38);float s=.02;for(int k=0;k<70;k++){float d=-map(p+r*s);if(d<.0006&&s>.05)break;s+=max(d,.004);}
 vec3 q=p+r*s,m=nor(q);vec3 out_=refract(r,-m,1.38);if(length(out_)<.1)out_=reflect(r,-m);
 vec3 back=env(I*out_);float inner=.04+.96*pow(1.-abs(dot(m,r)),4.);
 vec3 tint=blue>.5?vec3(4.4,1.75,.16):vec3(.16,4.6,3.9);
 bool over=p.x>-.05;float thick=s*(over?1.25:.95);
 vec3 absorb=exp(-tint*thick);
 vec3 deep=blue>.5?vec3(.012,.10,.62):vec3(.62,.012,.03);
 vec3 L=normalize(vec3(-.3,1.,.35));float glow=pow(max(dot(I*r,-L)*.5+.5,0.),2.);
 vec3 gel=(back*1.7+vec3(.24,.3,.27)*inner)*absorb+deep*(.16+.75*glow+.5*pow(max(dot(I*m,-L),0.),2.));
 // Caustic: the overhead light gathers along the underside.
 gel+=(blue>.5?vec3(.12,.5,1.4):vec3(1.5,.13,.10))*pow(max(dot(I*n,normalize(vec3(.25,-1.,.45))),0.),3.)*.85;
 float seam=smoothstep(.012,.0,abs(p.x+.05));gel*=1.-seam*.55;
 vec3 c=gel*(1.-f)+refl*f*1.15+refl*.05;
 acc+=c;}
 float n=float(N*N);vec3 c=al>0.?acc/al:vec3(0);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),al/n);}
