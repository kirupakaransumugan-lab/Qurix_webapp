/* Qurix — interactive 3D "QURIX" hero.
   Raymarched signed-distance-field letters made of glossy tubes, plus GPU particles.
   - Intro: ~3800 sparks spiral in (all motion computed on the GPU from time alone, so it stays smooth),
     settle on the letters, then the tubes grow left to right, glowing hot and cooling to gloss.
   - Disciplines: the word re-renders as Welding / CNC / 3D Printing (tabs in the hero, auto-cycling).
   - The word stays fixed; hovering squeezes the tubes (in Welding mode the cursor becomes the torch).
   Pure WebGL 1, no libraries, works from file:// and offline.
   initQurix3D(hero, onReady) starts it and returns { reveal, destroy, setWords }.
   setWords(captions, dot, label) changes the language of the captions, the dot label and the canvas description.
   onReady(ok) runs after the first frame, or with false when WebGL is unavailable. */
export function initQurix3D(hero, onReady) {
  var ac = new AbortController(), dead = false, rafId = 0, observer = null, gl = null;
  function on(target, type, fn) { target.addEventListener(type, fn, { signal: ac.signal }); }
  var api = {
    reveal: function () {},
    setWords: function () {},
    destroy: function () {
      dead = true;
      cancelAnimationFrame(rafId);
      ac.abort();                                  // removes every listener at once
      if (observer) observer.disconnect();
      var lose = gl && gl.getExtension("WEBGL_lose_context");
      if (lose) lose.loseContext();
      canvas.remove();
      hero.classList.remove("has-cursor");
      document.documentElement.classList.remove("no-gl");
    }
  };

  // A lost WebGL context can't be revived, so every start gets its own canvas.
  var canvas = document.createElement("canvas");
  canvas.className = "hero__canvas";
  canvas.id = "qurix3d";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "The word QURIX made of glossy red and blue 3D tubes");
  hero.prepend(canvas);
  var signalled = false;
  function signal(ok) {
    if (signalled) return;
    signalled = true;
    if (onReady) onReady(ok);
  }
  function fail(msg) {
    if (msg) console.warn("[qurix3d]", msg);
    document.documentElement.classList.add("no-gl");
    signal(false);
  }

  gl = canvas.getContext("webgl", { antialias: false, alpha: false, depth: false, powerPreference: "high-performance" }) ||
           canvas.getContext("experimental-webgl");
  if (!gl) { fail("WebGL unavailable"); return api; }

  /* =====================================================================
     1. The word — full-screen raymarch
     ===================================================================== */
  var VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";

  var FRAG = [
    "precision highp float;",
    "uniform vec2 uRes;uniform float uTime;uniform vec2 uRot;uniform float uDist;",
    "uniform float uIntro;",                       // 0 -> 1: the creation wave
    "uniform vec2 uMouse;uniform float uPress;",   // cursor on the word's plane, and how strongly it presses (0..1)
    "uniform vec4 uMat;",                          // material weights: signature, welding, CNC, 3D printing
    "uniform vec2 uTorch;",                        // welding torch position on the word's plane
    "#define PI 3.14159265",
    "float eob(float x){float c=1.1;x-=1.;return 1.+(c+1.)*x*x*x+c*x*x;}",       // ease-out-back (gentle springy overshoot)
    // the creation wave: 0 -> 1 at each point along the word, sweeping left to right (x = letter coords)
    "float introK(float x){return clamp(uIntro*1.8-(clamp(x,-5.,5.)+5.)*.08,0.,1.);}",
    "float press(vec2 q){vec2 m=q-uMouse;return exp(-dot(m,m)*1.1)*uPress*(1.-uMat.y);}",

    // ---------- helpers ----------
    "float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}",
    // distances to tube CENTERLINES in the z=0 plane (radius subtracted later)
    "float seg(vec3 p,vec2 a,vec2 b){vec2 pa=p.xy-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(vec3(pa-ba*h,p.z));}",
    "float ring(vec3 p,vec2 c,float R){return length(vec2(length(p.xy-c)-R,p.z));}",
    "float halfDown(vec3 p,vec2 c,float R){vec2 q=p.xy-c;if(q.y<0.)return length(vec2(length(q)-R,p.z));",
    "  return min(length(vec3(q-vec2(R,0.),p.z)),length(vec3(q+vec2(R,0.),p.z)));}",
    "float halfRight(vec3 p,vec2 c,float R){vec2 q=p.xy-c;if(q.x>0.)return length(vec2(length(q)-R,p.z));",
    "  return min(length(vec3(q-vec2(0.,R),p.z)),length(vec3(q+vec2(0.,R),p.z)));}",
    "mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}",

    // ---------- the word ----------
    "float letters(vec3 p){",
    "  float m=press(p.xy);vec2 mq=p.xy-uMouse;",
    "  p.x-=.45;",                                         // centre the word
    "  float k=.09;",
    "  float Q=smin(ring(p,vec2(-3.6,0.),.92),seg(p,vec2(-3.25,-.5),vec2(-2.72,-1.12)),k);",
    "  float U=smin(min(seg(p,vec2(-2.35,1.),vec2(-2.35,-.32)),seg(p,vec2(-1.05,1.),vec2(-1.05,-.32))),halfDown(p,vec2(-1.7,-.32),.65),k);",
    "  float R=min(seg(p,vec2(-.5,-1.),vec2(-.5,1.)),seg(p,vec2(-.5,1.),vec2(.1,1.)));",
    "  R=smin(R,halfRight(p,vec2(.1,.5),.5),k);",
    "  R=smin(R,seg(p,vec2(.1,0.),vec2(-.5,0.)),k);",
    "  R=smin(R,seg(p,vec2(0.,0.),vec2(.68,-1.)),k);",
    "  float I=seg(p,vec2(1.4,-1.),vec2(1.4,1.));",
    "  float X=min(seg(p,vec2(2.25,1.),vec2(3.55,-1.)),seg(p,vec2(2.25,-1.),vec2(3.55,1.)));",
    "  float d=min(min(min(Q,U),min(R,I)),X);",
    // long tube running in from the left into the Q, and out of the X to the right
    "  d=smin(d,seg(p,vec2(-16.,-.15),vec2(-4.52,-.05)),.22);",
    "  d=smin(d,seg(p,vec2(3.55,-1.),vec2(16.,-1.45)),.22);",
    "  float r=.25+.03*sin(p.x*5.1+uTime*.9)*sin(p.y*4.3-uTime*.6);",   // the tubes 'breathe'
    // intro: inflate as a wave from left to right, with a springy overshoot
    "  float ki=introK(p.x);",
    "  r*=eob(ki);",
    // hover: tubes under the cursor squeeze thinner, with a small ripple
    "  r*=1.-.6*m;",
    "  r+=.018*m*sin(length(mq)*14.-uTime*7.);",
    "  return d-r+.03*(1.-step(.01,ki));",                 // nothing visible before the intro starts
    "}",

    // thin glass wire spiralling around the word
    "float wire(vec3 p){",
    "  float R=1.32+.12*sin(p.x*1.3+uTime*.5),kk=1.55;",
    "  float th=atan(p.z,p.y),rho=length(p.yz);",
    "  float a=mod(th-kk*p.x+uTime*.35+PI,2.*PI)-PI;",
    "  float d=length(vec2(rho-R,R*a/sqrt(1.+R*R*kk*kk)))-.032*smoothstep(.75,1.,uIntro)+.05*(1.-step(.76,uIntro));",
    "  return max(d,abs(p.x+.05)-4.35);",
    "}",

    "vec2 map(vec3 p){float a=letters(p),b=wire(p);return a<b?vec2(a,1.):vec2(b,2.);}",

    "vec3 calcN(vec3 p){vec2 e=vec2(.0008,-.0008);",
    "  return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}",

    // ---------- red / blue banding of the tubes ----------
    "vec3 tubeColor(vec3 p){",
    "  vec3 red=vec3(.78,.012,.018),blue=vec3(.018,.016,.85),pink=vec3(.55,.03,.8);",
    "  // TODO(human): decide how red and blue bands are laid along the tubes.",
    "  // p is object-space position (x runs along the word, about -5..4 for the letters).",
    "  float s=sin(p.x*2.2+p.y*.9+.6);",
    "  vec3 c=mix(blue,red,smoothstep(-.06,.06,s));",
    "  return mix(c,pink,(1.-smoothstep(0.,.14,abs(s)))*.6);",
    "}",

    "vec2 box(vec3 ro,vec3 rd,vec3 b){vec3 m=1./rd,n=m*ro,k=abs(m)*b,t1=-n-k,t2=-n+k;",
    "  return vec2(max(max(t1.x,t1.y),t1.z),min(min(t2.x,t2.y),t2.z));}",

    // ---------- 3D value noise, for the fine 'orange-peel' surface texture ----------
    "float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}",
    "float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);",
    "  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),",
    "             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}",

    // ---------- photo-studio lighting the tubes reflect (fixed to the camera) ----------
    "float rbox(vec2 q,vec2 b,float s){vec2 d=abs(q)-b;return 1.-smoothstep(0.,s,length(max(d,0.))+min(max(d.x,d.y),0.));}",
    "vec3 env(vec3 d){",
    "  vec3 c=vec3(.004,.003,.003)+vec3(.03,.025,.03)*smoothstep(-.2,1.,d.y);",            // dark studio walls
    "  c+=vec3(.05,.025,.015)*smoothstep(0.,-.8,d.y);",                                    // warm floor bounce
    "  if(d.y>.15) c+=vec3(3.2)*rbox(d.xz/d.y,vec2(.9,.32),.25);",                        // big overhead softbox
    "  vec3 k=normalize(vec3(-.75,.35,.75));",                                            // key softbox, front-left
    "  vec3 ku=normalize(cross(k,vec3(0,1,0))),kv=cross(ku,k);",
    "  float kd=dot(d,k); if(kd>0.) c+=vec3(5.,4.8,4.6)*rbox(vec2(dot(d,ku),dot(d,kv))/kd,vec2(.32,.5),.12);",
    "  c+=vec3(2.2,2.3,2.6)*rbox(vec2(d.x-.82,d.y-.1),vec2(.035,.55),.06)*step(0.,d.z+.3);",  // tall rim strip, right
    "  c+=vec3(1.4)*rbox(vec2(d.x+.1,d.y-.55),vec2(.9,.025),.05)*step(0.,d.z);",            // thin horizontal strip
    "  return c;",
    "}",

    "float shadow(vec3 ro,vec3 rd){float res=1.,t=.04;",
    "  for(int i=0;i<24;i++){float h=letters(ro+rd*t);res=min(res,10.*h/t);t+=clamp(h,.03,.3);if(res<.01||t>4.)break;}",
    "  return clamp(res,0.,1.);}",
    "float calcAO(vec3 p,vec3 n){float o=0.,s=1.;",
    "  for(int i=1;i<=5;i++){float h=.03+.09*float(i);o+=(h-map(p+n*h).x)*s;s*=.75;}",
    "  return clamp(1.-1.6*o,0.,1.);}",
    "vec3 toWorld(vec3 d){d.xz=rot(-uRot.x)*d.xz;d.yz=rot(-uRot.y)*d.yz;return d;}",
    "vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}",

    "void main(){",
    "  vec2 uv=(gl_FragCoord.xy*2.-uRes)/uRes.y;",
    "  vec3 ro=vec3(0.,.55,uDist),rd=normalize(vec3(uv,-2.6));",
    "  mat2 ry=rot(uRot.x),rx=rot(uRot.y);",
    "  ro.yz=rx*ro.yz;rd.yz=rx*rd.yz;ro.xz=ry*ro.xz;rd.xz=ry*rd.xz;",
    "  vec3 bg=vec3(.012,.006,.005)*exp(-dot(uv,uv)*1.3);",
    "  vec3 col=bg;",
    "  vec2 tb=box(ro,rd,vec3(16.5,2.,2.));",
    "  if(uIntro>0.&&tb.x<tb.y&&tb.y>0.){",                // skip all marching while only the sparks are on screen
    "    float t=max(tb.x,0.);vec2 h=vec2(1.,0.);bool hit=false;",
    "    for(int i=0;i<160;i++){",
    "      h=map(ro+rd*t);",
    "      if(h.x<.0004*t){hit=true;break;}",
    "      t+=h.x*.8;",
    "      if(t>tb.y)break;",
    "    }",
    "    if(hit){",
    "      vec3 p=ro+rd*t,n=calcN(p);",
    "      vec3 L=normalize(vec3(-.75,.35,.75));",                // key light (world space)
    "      vec3 nW=toWorld(n),vW=toWorld(-rd);",
    "      if(h.y<1.5){",
    // surface detail: orange-peel lacquer + machined toolmarks (CNC) + layer lines (3D printing).
    // fine detail fades out when the word is small on screen, so it never shimmers as moiré
    "        vec3 q=p*22.;",
    "        vec3 bump=(vec3(noise(q),noise(q+17.3),noise(q+41.7))-.5)*.022;",
    "        float fine=smoothstep(30.,15.,uDist);",
    "        bump.x+=cos(p.x*34.)*.035*uMat.z*fine;",            // CNC: faint turned toolmarks (satin, not zebra)
    "        bump.y+=cos(p.y*58.)*.15*uMat.w*fine;",             // 3D printing: layer lines
    "        vec3 nb=normalize(nW+toWorld(bump));",
    "        vec3 base=tubeColor(p);",
    "        base*=.96+.08*noise(p*5.);",                          // slight colour variation in the plastic
    "        float NoV=clamp(dot(nb,vW),0.,1.);",
    "        float F=.045+.955*pow(1.-NoV,5.);",                   // Schlick fresnel, clear lacquer
    "        vec3 R=reflect(-vW,nb);",
    "        float ao=calcAO(p,n);",
    "        vec3 Lo=L;Lo.yz=rot(uRot.y)*Lo.yz;Lo.xz=rot(uRot.x)*Lo.xz;", // key light into object space
    "        float sh=shadow(p+n*.01,Lo);",
    "        float dif=clamp(dot(nb,L),0.,1.)*sh;",
    "        float wrap=clamp(dot(nb,L)*.5+.5,0.,1.);",
    "        vec3 amb=mix(vec3(.01,.008,.008),vec3(.12,.12,.14),nb.y*.5+.5);",
    "        vec3 diffuse=base*(dif*dif*.95+amb*ao+base*wrap*wrap*wrap*.22*ao)*(1.+.4*uMat.w);",
    "        vec3 refl=env(R)*mix(.35,1.,ao);",
    "        float hi=pow(clamp(dot(R,L),0.,1.),900.)*30.*sh;",            // tight sparkle of the key light
    // plastics (signature lacquer, 3D-print filament = less glossy)
    "        vec3 colD=diffuse*(1.-F)+(refl+hi)*F*1.25*(1.-.55*uMat.w);",
    // metals (welded fabrication with heat tint, machined aluminium-look for CNC)
    "        vec3 tint=mix(vec3(.85,.62,.3),vec3(.45,.3,.62),.5+.5*sin(p.x*1.4+p.y*1.1));",
    "        tint=mix(tint,vec3(.3,.42,.72),smoothstep(.3,1.,sin(p.x*.9-p.y*1.7)));",
    "        vec2 tq=p.xy-uTorch;float td=dot(tq,tq)+(p.z-.25)*(p.z-.25)*.5;",
    "        float haz=exp(-td*1.2);",                                    // heat-affected zone around the torch
    "        vec3 weldF0=mix(vec3(.3,.29,.28),tint,.55+.4*haz);",
    "        vec3 aluF0=vec3(.8,.82,.86);",
    "        float metal=uMat.y+uMat.z;",
    "        vec3 F0m=(uMat.y*weldF0+uMat.z*aluF0)/max(metal,1e-3);",
    "        float rough=uMat.y*.35+uMat.z*.25;",                          // satin: softer, less mirror-like reflections
    "        vec3 colM=(refl*(1.-rough)+env(nb)*rough*.6+hi*.5)*(F0m+(1.-F0m)*pow(1.-NoV,5.))+F0m*(amb*ao*.45+dif*.14);",
    "        col=mix(colD,colM,metal);",
    // discipline light effects
    "        col+=uMat.y*(vec3(1.,.85,.6)*exp(-td*60.)*6.+vec3(1.,.4,.1)*exp(-td*5.)*.85);",   // welding: torch hot spot + heat
    "        float sx=-4.4+9.2*fract(uTime*.16);",
    "        col+=uMat.z*vec3(.35,.5,1.)*exp(-pow((p.x-sx)*22.,2.))*2.2;",                    // CNC: toolpath light sweep
    "        float py=-1.35+2.7*fract(uTime*.16);",
    "        col+=uMat.w*vec3(1.,.5,.18)*exp(-pow((p.y-py)*26.,2.))*1.6;",                    // printing: hot layer line rising
    // freshly formed tube glows hot, then cools into the finish
    "        float kh=introK(p.x-.45);",
    "        float heat=step(.001,kh)*(1.-smoothstep(.15,1.,kh));",
    "        col+=(base*2.2+vec3(.35,.25,.35))*heat*heat*(.6+.4*pow(1.-NoV,1.5));",
    "        float mg=press(p.xy);",                                      // pressed area glows magenta at the rim
    "        col+=vec3(.9,.18,.75)*mg*(.08+.9*pow(1.-NoV,2.));",
    "      }else{",
    // thin glass wire: mostly reflection, faint tint, bright edges
    "        float NoV=clamp(dot(nW,vW),0.,1.);",
    "        float F=.04+.96*pow(1.-NoV,5.);",
    "        vec3 R=reflect(-vW,nW);",
    "        vec3 tint=vec3(.9,.45,.85);",
    "        col=bg*.5+tint*.05+env(R)*(.25+F*2.5)+tint*pow(1.-NoV,2.)*.25;",
    "      }",
    "    }",
    "  }",
    "  col*=1.-.22*dot(uv*.45,uv*.45);",
    "  col=aces(col*1.1);",
    "  col=pow(col,vec3(.4545));",
    "  col+=(hash(vec3(gl_FragCoord.xy,uTime))-.5)/255.;",          // dither: no banding in the dark gradient
    "  gl_FragColor=vec4(col,1.);",
    "}"
  ].join("\n");

  /* =====================================================================
     2. Particles — GPU points. Every position is a pure function of time,
        so motion is perfectly smooth whatever the frame rate.
        uKind 0 = intro sparks, 1 = ambient dust, 2 = welding sparks
     ===================================================================== */
  var PVERT = [
    "attribute vec2 aT;attribute vec4 aS;attribute vec4 aD;",
    "uniform vec2 uRes;uniform float uDist,uDpr,uKind,uT,uIntro,uTime,uDustA,uSparkA;uniform vec2 uTorch;",
    "varying vec4 vC;",
    "vec2 r2(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}",
    "vec3 pal(float id){return id<.5?vec3(1.,.24,.16):(id<1.5?vec3(.3,.26,1.):vec3(1.,.95,.9));}",
    "void main(){",
    "  vec3 P;float a;vec3 c;float sz;",
    "  if(uKind<.5){",
    // intro: spiral in from far away; the spiral unwinds with the same easing as the approach,
    // so speed falls smoothly to zero on arrival
    "    float k=clamp((uT-aD.x)/aD.y,0.,1.);",
    "    float e=1.-pow(1.-k,3.);",
    "    vec2 off=r2(vec2(aS.y,0.),aS.x+(1.-e)*aS.w);",
    "    P=vec3(aT+off*(1.-e),aS.z*(1.-e));",
    // melt into the tube exactly as the creation wave passes (same formula as introK)
    "    float w=clamp(uIntro*1.8-(clamp(aT.x-.45,-5.,5.)+5.)*.08,0.,1.);",
    "    a=smoothstep(0.,.3,k)*(1.-smoothstep(.12,.75,w));",
    "    c=pal(aD.w);sz=aD.z;",
    "  }else if(uKind<1.5){",
    "    vec2 f=fract(aT+aS.xy*uTime);",
    "    gl_Position=vec4(f*2.-1.,0.,1.);",
    "    gl_PointSize=aD.z*uDpr;",
    "    vC=vec4(pal(aD.w),aS.z*uDustA*(.65+.35*sin(uTime*.7+aD.x)));",
    "    return;",
    "  }else{",
    "    float life=fract(uTime*(.8+aS.x*.7)+aS.y);",
    "    float ang=1.5708+(aS.z-.5)*2.6;",
    "    vec2 v=vec2(cos(ang),sin(ang))*(.8+aS.w*1.6);",
    "    P=vec3(uTorch+v*life*.8+vec2(0.,-3.)*life*life,.27+(aD.x-.5)*1.4*life);",
    "    a=pow(1.-life,1.4)*uSparkA*1.6;",
    "    c=mix(vec3(1.,.95,.8),vec3(1.,.35,.06),smoothstep(0.,.5,life));",
    "    sz=aD.z*(1.-life*.6);",
    "  }",
    "  float zc=max(1.,uDist-P.z);",
    "  vec2 uv=vec2(P.x,P.y-.55)*2.6/zc;",                 // same camera as the raymarch
    "  gl_Position=vec4(uv.x*uRes.y/uRes.x,uv.y,0.,1.);",
    "  gl_PointSize=sz*uDpr*uDist/zc;",
    "  vC=vec4(c,a);",
    "}"
  ].join("\n");
  var PFRAG = [
    "precision mediump float;varying vec4 vC;",
    "void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;",
    "  float g=exp(-d*4.5)-.011;",                          // soft gaussian glow
    "  vec3 c=mix(vC.rgb,vec3(1.),exp(-d*18.)*.55);",       // hot white core
    "  gl_FragColor=vec4(c*g*vC.a,1.);}"
  ].join("\n");

  function compile(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { var log = gl.getShaderInfoLog(s); gl.deleteShader(s); throw new Error(log); }
    return s;
  }
  function link(vs, fs, attribs) {
    var p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    Object.keys(attribs).forEach(function (n) { gl.bindAttribLocation(p, attribs[n], n); });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }
  var prog, pprog;
  try {
    prog = link(VERT, FRAG, { a: 0 });
    pprog = link(PVERT, PFRAG, { aT: 0, aS: 1, aD: 2 });
  } catch (e) { fail("shader error: " + e.message); return api; }

  function uni(p, names) { var o = {}; names.forEach(function (n) { o[n] = gl.getUniformLocation(p, n); }); return o; }
  var U = uni(prog, ["uRes", "uTime", "uRot", "uDist", "uIntro", "uMouse", "uPress", "uMat", "uTorch"]);
  var PU = uni(pprog, ["uRes", "uDist", "uDpr", "uKind", "uT", "uIntro", "uTime", "uDustA", "uSparkA", "uTorch"]);

  var quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.useProgram(prog);
  gl.uniform2f(U.uRot, 0, 0);          // the word stays fixed, facing front

  /* ---------- particle data (10 floats each: aT.xy, aS.xyzw, aD.xyzw) ---------- */
  // the same centrelines the shader draws, in letter coordinates (object x = letter x + 0.45)
  var PRIMS = [
    ["arc", -3.6, 0, 0.92, 0, 2 * Math.PI], ["seg", -3.25, -0.5, -2.72, -1.12],                   // Q
    ["seg", -2.35, 1, -2.35, -0.32], ["seg", -1.05, 1, -1.05, -0.32], ["arc", -1.7, -0.32, 0.65, Math.PI, 2 * Math.PI], // U
    ["seg", -0.5, -1, -0.5, 1], ["seg", -0.5, 1, 0.1, 1], ["arc", 0.1, 0.5, 0.5, -Math.PI / 2, Math.PI / 2],
    ["seg", 0.1, 0, -0.5, 0], ["seg", 0, 0, 0.68, -1],                                             // R
    ["seg", 1.4, -1, 1.4, 1],                                                                      // I
    ["seg", 2.25, 1, 3.55, -1], ["seg", 2.25, -1, 3.55, 1],                                        // X
    ["seg", -11, -0.13, -4.52, -0.05], ["seg", 3.55, -1, 11, -1.27]                                // lead-in / lead-out tubes
  ];
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function makeIntro() {
    var out = [], DENSITY = 110;                         // sparks per unit of tube length (~3800 in total)
    PRIMS.forEach(function (pr) {
      var len = pr[0] === "seg" ? Math.hypot(pr[3] - pr[1], pr[4] - pr[2]) : pr[3] * (pr[5] - pr[4]);
      var n = Math.max(4, Math.round(len * DENSITY));
      for (var i = 0; i < n; i++) {
        var u = (i + Math.random()) / n, x, y;
        if (pr[0] === "seg") { x = pr[1] + (pr[3] - pr[1]) * u; y = pr[2] + (pr[4] - pr[2]) * u; }
        else { var a = pr[4] + (pr[5] - pr[4]) * u; x = pr[1] + Math.cos(a) * pr[3]; y = pr[2] + Math.sin(a) * pr[3]; }
        var j = Math.random() * 2 * Math.PI, jr = Math.sqrt(Math.random()) * 0.2;   // spread across the tube's thickness
        var ox = x + 0.45 + Math.cos(j) * jr, oy = y + Math.sin(j) * jr;
        var s = Math.sin(ox * 2.2 + oy * 0.9 + 0.6);    // same red/blue banding as the default tubeColor()
        var xn = (Math.min(Math.max(x, -5), 5) + 5) / 10;
        out.push(
          ox, oy,
          Math.random() * 2 * Math.PI,                   // start angle
          rnd(3, 10),                                    // start distance (units)
          rnd(-4, 6),                                    // start depth (toward / away from camera)
          (Math.random() < 0.5 ? -1 : 1) * rnd(1.2, 2.6),// spiral turn (radians) on the way in
          xn * 800 + Math.random() * 260,                // delay (ms): lands left to right, ahead of the wave
          rnd(900, 1250),                                // flight time (ms)
          2.6 + Math.pow(Math.random(), 2.2) * 7,        // point size (CSS px)
          Math.random() < 0.07 ? 2 : (s > 0 ? 0 : 1)     // colour: red / blue / white
        );
      }
    });
    return out;
  }
  function makeDust() {
    var out = [];
    for (var i = 0; i < 240; i++) {
      out.push(Math.random(), Math.random(), rnd(-0.004, 0.004), rnd(0.002, 0.008), rnd(0.12, 0.45), 0,
               Math.random() * 6.28, 0, rnd(1.6, 4.2), Math.random() < 0.35 ? 2 : (Math.random() < 0.5 ? 0 : 1));
    }
    return out;
  }
  function makeSparks() {
    var out = [];
    for (var i = 0; i < 420; i++) {
      out.push(0, 0, Math.random(), Math.random(), Math.random(), Math.random(), Math.random(), 0, rnd(3.5, 8.5), 0);
    }
    return out;
  }
  function makeBuf(arr) {
    var b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
    return { buf: b, n: arr.length / 10 };
  }
  var SETS = { intro: makeBuf(makeIntro()), dust: makeBuf(makeDust()), sparks: makeBuf(makeSparks()) };

  /* ---------- sizing with adaptive resolution ---------- */
  var scale = 1, MIN_S = 0.5, MAX_S = 1, dprEff = 1;
  var camDist = 11.5, needsRender = true;
  function resize() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    // at most ~5.2M pixels (1440x900 @2x), so 4K screens stay smooth
    var dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(5.2e6 / (w * h)));
    var W = Math.max(2, Math.round(w * dpr * scale)), H = Math.max(2, Math.round(h * dpr * scale));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H); }
    dprEff = W / w;
    camDist = Math.max(11.5, 5.4 * 2.6 / (w / h));   // pull the camera back on narrow screens so the whole word fits
    gl.useProgram(prog);
    gl.uniform1f(U.uDist, camDist);
    gl.uniform2f(U.uRes, W, H);
    needsRender = true;
  }
  // CSS pixels -> object-space point on the word's plane (inverse of the shader camera)
  function unproject(px, py, W, H) {
    var s = camDist / 2.6;
    return [((2 * px - W) / H) * s, ((H - 2 * py) / H) * s + 0.55];
  }

  /* ---------- intro timeline ---------- */
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var introStart = -1, introDone = reduced;
  var INTRO_MS = 3500, WAVE_START = 1300, WAVE_MS = 1800;
  api.reveal = function () {                         // called when the loader fades
    if (introStart < 0 && !introDone) { introStart = performance.now() + 250; kick(); }
  };

  /* ---------- disciplines: signature / welding / CNC / 3D printing ---------- */
  var modeBtns = Array.prototype.slice.call(hero.querySelectorAll("#heroModes [data-mode]"));
  var modeCap = hero.querySelector("#modeCap");
  var dotLabel = hero.querySelector("#heroDot b");
  var CAPS = [
    "Our signature finish — pick a discipline to see the word made that way.",
    "Welding & fabrication — gates, frames and custom machinery.",
    "CNC machining — parts cut from your drawing or CAD file.",
    "3D printing — up to 300 × 300 × 400 mm, running 24/7."
  ];
  var DOT = ["touch", "weld"];                       // Hero.jsx replaces both with the chosen language
  var mode = 0, matW = [1, 0, 0, 0], CYCLE_MS = 5600, modeElapsed = 0, cyclePaused = false;
  function setMode(m, fromUser) {
    mode = m; modeElapsed = 0;
    modeBtns.forEach(function (b, i) {
      b.classList.toggle("is-on", i === m);
      b.setAttribute("aria-pressed", i === m ? "true" : "false");
      var bar = b.querySelector(".mode__bar i"); if (bar) bar.style.transform = "scaleX(0)";
    });
    if (modeCap) { modeCap.classList.remove("is-in"); void modeCap.offsetWidth; modeCap.textContent = CAPS[m]; modeCap.classList.add("is-in"); }
    if (dotLabel) dotLabel.textContent = DOT[m === 1 ? 1 : 0];
    if (reduced) matW = [0, 0, 0, 0].map(function (_, i) { return i === m ? 1 : 0; });
    if (fromUser) { needsRender = true; kick(); }
  }
  api.setWords = function (caps, dot, label) {
    CAPS = caps; DOT = dot;
    if (label) canvas.setAttribute("aria-label", label);
    if (modeCap && modeCap.textContent) modeCap.textContent = CAPS[mode];   // the caption on screen now, too
    if (dotLabel) dotLabel.textContent = DOT[mode === 1 ? 1 : 0];
  };
  modeBtns.forEach(function (b, i) {
    on(b, "click", function () { setMode(i, true); });
    on(b, "pointerenter", function () { cyclePaused = true; });
    on(b, "pointerleave", function () { cyclePaused = false; });
    on(b, "focus", function () { cyclePaused = true; });
    on(b, "blur", function () { cyclePaused = false; });
  });

  /* ---------- hover: the word stays fixed; tubes under the cursor squeeze ---------- */
  var mTx = 99, mTy = 99, mX = 99, mY = 99, pressT = 0, pressV = 0;
  var torchX = -6, torchY = -0.1;
  function aim(e) {
    var r = canvas.getBoundingClientRect();
    var o = unproject(e.clientX - r.left, e.clientY - r.top, r.width, r.height);
    mTx = o[0]; mTy = o[1];
    if (mX > 50) { mX = mTx; mY = mTy; }               // first contact: no slide-in from far away
    kick();
  }
  on(canvas, "pointermove", function (e) { aim(e); if (e.pointerType === "mouse") pressT = 1; });
  on(canvas, "pointerdown", function (e) { aim(e); pressT = 1; });
  on(canvas, "pointerup", function (e) { if (e.pointerType !== "mouse") pressT = 0; });
  on(canvas, "pointercancel", function () { pressT = 0; });
  on(canvas, "pointerleave", function () { pressT = 0; });

  /* ---------- custom dot cursor (the white dot from the design) ---------- */
  var dot = hero.querySelector("#heroDot");
  var dx0 = 0, dy0 = 0, dtx = null, dty = null;
  on(hero, "pointermove", function (e) {
    var r = hero.getBoundingClientRect();
    dtx = e.clientX - r.left; dty = e.clientY - r.top;
    hero.classList.toggle("has-cursor", e.target === canvas);
  });
  on(hero, "pointerleave", function () { dtx = dty = null; hero.classList.remove("has-cursor"); });

  /* ---------- run only while visible ---------- */
  var onScreen = true;
  if ("IntersectionObserver" in window) {
    observer = new IntersectionObserver(function (en) { onScreen = en[0].isIntersecting; if (onScreen) kick(); }, { threshold: 0 });
    observer.observe(hero);
  }
  on(document, "visibilitychange", function () { if (!document.hidden) kick(); });
  on(window, "resize", resize);

  function bindPoints(set) {
    gl.bindBuffer(gl.ARRAY_BUFFER, set.buf);
    gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 40, 0);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 40, 8);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 40, 24);
  }

  var t0 = performance.now(), last = t0, avg = 16, frozenTime = 2.0, running = false;

  function frame(now) {
    running = false;
    if (!onScreen || document.hidden) return;
    var dt = Math.min(64, now - last); last = now;
    var time = reduced ? frozenTime : (now - t0) / 1000;

    // intro progress (all from one clock)
    var ms = introStart < 0 ? -1 : now - introStart;
    var intro = introDone && introStart < 0 ? 1 : Math.min(1, Math.max(0, (ms - WAVE_START) / WAVE_MS));
    if (!introDone && ms > INTRO_MS) { introDone = true; modeElapsed = 0; }
    if (reduced) intro = 1;

    // discipline auto-cycle, driven by the render clock (pauses off-screen / hidden tab)
    if (introDone && !reduced && !cyclePaused && modeBtns.length) {
      modeElapsed += dt;
      if (modeElapsed >= CYCLE_MS) setMode((mode + 1) % 4, false);
      var bar = modeBtns[mode].querySelector(".mode__bar i");
      if (bar) bar.style.transform = "scaleX(" + Math.min(1, modeElapsed / CYCLE_MS).toFixed(3) + ")";
    }
    var kw = reduced ? 1 : 1 - Math.pow(1 - 0.06, dt / 16.7);
    for (var i = 0; i < 4; i++) matW[i] += ((i === mode ? 1 : 0) - matW[i]) * kw;

    // cursor follows with a little lag; press strength springs in and out
    var kf = 1 - Math.pow(1 - 0.14, dt / 16.7), kp = 1 - Math.pow(1 - 0.07, dt / 16.7);
    mX += (mTx - mX) * kf; mY += (mTy - mY) * kf;
    pressV += (pressT - pressV) * kp;
    // welding torch: follows the cursor when hovering, otherwise runs along the base of the letters like a seam weld
    var sweep = 0.5 - 0.5 * Math.cos(time * 0.45);
    var tx = -3.1 + sweep * 7.1, ty = -0.98;
    if (pressV > 0.3 && mode === 1) { tx = mX; ty = mY; }
    torchX += (tx - torchX) * kf; torchY += (ty - torchY) * kf;

    if (dot) {
      var rect = hero.getBoundingClientRect();
      var cx = dtx === null ? rect.width * 0.93 : dtx, cy = dty === null ? rect.height * 0.5 : dty;
      dx0 += (cx - dx0) * kf * 1.3; dy0 += (cy - dy0) * kf * 1.3;
      dot.style.transform = "translate3d(" + dx0.toFixed(1) + "px," + dy0.toFixed(1) + "px,0)";
    }

    // --- pass 1: the word ---
    gl.disable(gl.BLEND);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(U.uTime, time);
    gl.uniform1f(U.uIntro, intro);
    gl.uniform2f(U.uMouse, mX, mY);
    gl.uniform1f(U.uPress, pressV);
    gl.uniform4f(U.uMat, matW[0], matW[1], matW[2], matW[3]);
    gl.uniform2f(U.uTorch, torchX, torchY);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // --- pass 2: particles, added on top ---
    var showIntro = introStart >= 0 && ms <= INTRO_MS && !reduced;
    var sparkA = reduced ? 0 : matW[1];
    var dustA = introStart < 0 && !introDone ? 0 : (reduced ? 0.6 : Math.min(1, Math.max(0, ms / 900)) * (0.55 + 0.45 * (1 - Math.min(1, Math.max(0, (ms - 2200) / 1500)))));
    if (introDone) dustA = 0.55;
    gl.useProgram(pprog);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.uniform2f(PU.uRes, canvas.width, canvas.height);
    gl.uniform1f(PU.uDist, camDist);
    gl.uniform1f(PU.uDpr, dprEff);
    gl.uniform1f(PU.uT, ms);
    gl.uniform1f(PU.uIntro, intro);
    gl.uniform1f(PU.uTime, time);
    gl.uniform1f(PU.uDustA, dustA);
    gl.uniform1f(PU.uSparkA, sparkA);
    gl.uniform2f(PU.uTorch, torchX, torchY);
    if (dustA > 0) { bindPoints(SETS.dust); gl.uniform1f(PU.uKind, 1); gl.drawArrays(gl.POINTS, 0, SETS.dust.n); }
    if (showIntro) { bindPoints(SETS.intro); gl.uniform1f(PU.uKind, 0); gl.drawArrays(gl.POINTS, 0, SETS.intro.n); }
    if (sparkA > 0.01) { bindPoints(SETS.sparks); gl.uniform1f(PU.uKind, 2); gl.drawArrays(gl.POINTS, 0, SETS.sparks.n); }

    needsRender = false;
    if (!signalled) signal(true);

    // adaptive resolution — locked during the intro so the canvas never re-allocates mid-animation
    if (introDone && !reduced) {
      avg = avg * 0.92 + dt * 0.08;
      if (avg > 24 && scale > MIN_S) { scale = Math.max(MIN_S, scale - 0.06); avg = 16; resize(); }
      else if (avg < 14 && scale < MAX_S) { scale = Math.min(MAX_S, scale + 0.03); avg = 16; resize(); }
    }
    // reduced motion: only keep drawing while something is still easing
    if (!reduced || !introDone || Math.abs(pressT - pressV) > 1e-3 || Math.abs(mTx - mX) > 1e-3) kick();
  }
  function kick() { if (!running && !dead) { running = true; rafId = requestAnimationFrame(frame); } }

  on(canvas, "webglcontextlost", function (e) { e.preventDefault(); fail("context lost"); });

  setMode(0, false);
  resize();
  kick();
  return api;
}
