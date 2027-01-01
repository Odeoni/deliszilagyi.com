{
// One dot draws one line down the whole page. Scrolling moves the dot.
// Everything is laid out from the empty .art boxes, so it fits any screen.
const $=id=>document.getElementById(id),svg=$('line'),dot=$('dot'),still=matchMedia('(prefers-reduced-motion: reduce)');
const NS='http://www.w3.org/2000/svg';
let segs,total,keys,cur=-1,raf=0,last=0,moonPx,room,scan,W0=0,H0=0;
document.documentElement.classList.add('js');dot.hidden=false;

let seed;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647*2-1};
const box=el=>{const r=el.getBoundingClientRect();return{x:r.left+scrollX,y:r.top+scrollY,w:r.width,h:r.height,r:r.right+scrollX,b:r.bottom+scrollY}};

// Pen: collects points. hop() moves the dot without leaving a line.
function pen(x,y){
  const out=[];let s={draw:true,p:[[x,y]]};out.push(s);
  const end=()=>s.p[s.p.length-1];
  const me={
    out,at:end,
    to(...q){for(let i=0;i<q.length;i+=2)s.p.push([q[i],q[i+1]]);return me},
    curve(a,b,c,d,e,f,n=28){const[x0,y0]=end();for(let i=1;i<=n;i++){const t=i/n,u=1-t;s.p.push([u*u*u*x0+3*u*u*t*a+3*u*t*t*c+t*t*t*e,u*u*u*y0+3*u*u*t*b+3*u*t*t*d+t*t*t*f])}return me},
    // A hand-drawn stroke: slightly bent, slightly past the corner.
    rough(x1,y1,k){const[x0,y0]=end(),L=Math.hypot(x1-x0,y1-y0)||1,n=Math.max(3,Math.round(L/26)),nx=-(y1-y0)/L,ny=(x1-x0)/L,bow=rnd()*k;
      for(let i=1;i<=n;i++){const t=i/n,o=Math.sin(t*Math.PI)*bow+rnd()*k*.28;s.p.push([x0+(x1-x0)*t+nx*o,y0+(y1-y0)*t+ny*o])}return me},
    hop(x,y){const a=end();s={draw:false,p:[a,[x,y]]};out.push(s);s={draw:true,p:[[x,y]]};out.push(s);return me},
    cut(){const a=end();s={draw:true,p:[a]};out.push(s);return me},
    mark(){return out.length-1}
  };
  return me;
}

function build(){
  const W=document.documentElement.clientWidth,vh=innerHeight;
  const B={};for(const id of['house','bounce','studio','street','scan','mail'])B[id]=box($(id));
  const moon=box($('moon')),lane=moon.x+moon.w/2;moonPx=moon.w;
  const stops=[];                       // [scroll position, segment index that starts there]
  const p=pen(lane,moon.y+moon.h/2);
  const open=(b,f)=>{p.cut();stops.push([b.y-vh*f,p.mark()])},shut=(b,f)=>{p.cut();stops.push([b.b-vh*f,p.mark()])};

  // 1. Out of the sky, onto the ground.
  let b=B.house,g=b.b;
  p.to(lane,b.y+b.h*.55);
  open(b,.86);
  // 2. A timber house, framed the way it is built.
  {
    const hw=Math.min(b.w*.8,b.h*2.1),l=b.x+(b.w-hw)*.42,r=l+hw,e=b.y+b.h*.46,t=b.y+2,c=(l+r)/2,o=hw*.045,n=hw>520?12:8,s=hw/n;
    const roof=x=>e-(e-t)*(1-Math.abs(x-c)/(hw/2));
    p.to(lane,g,r,g,r,e).to(r+o,e+(e-t)*.09,c,t,l-o,e+(e-t)*.09,l,e,l,g);
    for(let i=0;i<n;i+=2)p.to(l+s*i,e,l+s*(i+1),e,l+s*(i+1),g,l+s*(i+2),g);
    p.to(r,e,l,e);
    for(let i=1;i<n;i++){const x=l+s*i;i%2?p.to(x,e,x,roof(x)):p.to(x,roof(x),x,e)}
    p.to(r,e).to(r,g,0,g);
  }
  shut(b,.86);
  // 3. The wall. It bounces, and bounces, and has to go around.
  {
    const a=B.bounce,y=a.b-1.5,ww=a.w,hit=[.16,.44,.68,.87].map(k=>k*ww);
    p.curve(hit[0]*.55,g,hit[0]*.9,g+(y-g)*.45,hit[0],y);
    const up=[.74,.52,.34];
    for(let i=0;i<3;i++){const h=(y-g)*up[i]*1.33,d=hit[i+1]-hit[i];p.curve(hit[i]+d*.3,y-h,hit[i+1]-d*.3,y-h,hit[i+1],y)}
    const q=(y-g)*.34;p.curve(hit[3]+(lane-hit[3])*.35,y-q,lane,y-q,lane,y+q*.8);
    stops.push([a.b-vh*.5,(p.cut(),p.mark())]);
  }
  // 4. A studio. The dot walks in and becomes the sound.
  b=B.studio;
  {
    const h=b.h,w=Math.min(b.w*.94,h*1.75),x=b.x+b.w-w,y=b.y,U=(u,v)=>[x+u*w,y+v*h];
    const poly=[[1,.34],[1,0],[.4,0],[.09,.17],[0,.34],[0,.66],[.09,.83],[.4,1],[1,1],[1,.5]].map(q=>U(...q));
    p.to(lane,poly[0][1]-h*.1);open(b,.95);
    p.to(lane,poly[0][1]);for(const q of poly)p.to(...q);
    const s=U(.5,.5),d=U(1,.42);p.cut();const inFrom=p.mark();
    p.curve(x+w*.9,y+h*.56,x+w*.72,y+h*.66,...s);
    shut(b,.9);
    p.curve(x+w*.4,y+h*.4,x+w*.74,y+h*.42,...d);p.cut();room={x,y,w,h,poly,inFrom,inTo:p.mark()};stops.push([b.b-vh*.5,p.mark()]);
    p.to(lane,d[1]);
    buildSand();
  }
  // 5. Every home.
  b=B.street;
  {
    const rows=4,rh=b.h/rows,left=b.x,right=b.r;seed=77;
    p.to(lane,b.y);open(b,.92);
    for(let i=0;i<rows;i++){
      const gy=b.y+rh*(i+1)-2,rtl=i%2===0,hh=rh*.74;
      const n=Math.max(4,Math.round((right-left)/(rh*1.12))),step=(right-left)/n;
      if(i===0)p.to(lane,gy,right,gy);
      for(let k=0;k<n;k++){
        const wd=step*(.66+rnd()*.1),z=rtl?right-step*k-(step-wd)/2:left+step*k+(step-wd)/2,f=rtl?-1:1,wall=hh*(.56+rnd()*.12),kind=Math.floor((rnd()+1)*1.99);
        p.to(z,gy,z,gy-wall);
        if(kind===0)p.to(z+f*wd*.5,gy-hh,z+f*wd,gy-wall);
        else if(kind===1)p.to(z+f*wd*.5,gy-hh,z+f*wd,gy-wall,z,gy-wall,z+f*wd,gy-wall);
        else if(kind===2)p.to(z,gy-hh*.95,z+f*wd,gy-wall);
        else p.to(z+f*wd*.28,gy-hh,z+f*wd*.72,gy-hh,z+f*wd,gy-wall);
        p.to(z+f*wd,gy);
      }
      if(i<rows-1){const ex=rtl?left-Math.min(14,left*.5):right+Math.min(14,(lane-right)*.5);p.to(ex,gy,ex,gy+rh)}
    }
    p.to(lane,b.b-2);
  }
  shut(b,.8);
  // 6. A rough idea, then a scan that turns it into the real thing.
  b=B.scan;
  {
    const w=b.w,h=b.h,U=(u,v)=>[b.x+u*w,b.y+v*h],k=Math.max(2.5,h*.014),line=(...q)=>{p.hop(...U(q[0],q[1]));for(let i=2;i<q.length;i+=2)p.rough(...U(q[i],q[i+1]),k)};
    seed=41;p.to(lane,b.y-8);open(b,.95);
    for(const q of ROOM.lines)line(...q);
    const y=b.y+h*.94,pw=Math.min(h*.5,w*.3),x0=b.x+pw/2,x1=b.r-pw/2;
    p.hop(x0,y);shut(b,.95);
    const from=p.mark();
    p.to(x1,y);
    shut(b,.62);
    scan={from,to:p.mark(),pw,x:b.x,w,y:b.y,h};
    p.hop(lane,y);
    drawDone(w,h,pw);
  }
  // 7. It ends under the address.
  const m=B.mail;p.to(lane,m.y-60).curve(lane,m.b-2,lane-20,m.b-2,Math.min(m.r+20,lane),m.b-2);

  // Lengths, paths, and where each part starts on the scroll.
  svg.replaceChildren();svg.style.height=m.b+'px';total=0;
  segs=p.out.map(s=>{
    const at=[0];for(let i=1;i<s.p.length;i++)at.push(at[i-1]+Math.hypot(s.p[i][0]-s.p[i-1][0],s.p[i][1]-s.p[i-1][1]));
    const o={p:s.p,at,len:at[at.length-1],from:total,state:-1,el:null};total+=o.len;
    if(s.draw&&o.len>0){o.el=document.createElementNS(NS,'path');o.el.setAttribute('d','M'+s.p.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join('L'));o.el.style.visibility='hidden';svg.append(o.el)}
    return o;
  });
  room.from=segs[room.inFrom].from;room.to=segs[room.inTo].from;
  const max=document.documentElement.scrollHeight-vh;
  keys=[[0,0]];
  for(const[s,i]of stops)keys.push([Math.min(max-40,Math.max(keys[keys.length-1][0]+1,s)),segs[i].from]);
  keys.push([max,total]);
  cur=-1;
}

const want=()=>{const s=Math.max(0,scrollY);for(let i=1;i<keys.length;i++)if(s<=keys[i][0]){const[a,b]=keys[i-1],[c,d]=keys[i];return b+(d-b)*(s-a)/(c-a)}return total};

let here=[0,0];
function place(L){
  let s=segs[0];
  for(const q of segs){
    const d=Math.max(0,Math.min(q.len,L-q.from));
    if(L>=q.from)s=q;
    if(!q.el||d===q.state)continue;
    q.state=d;q.el.style.visibility=d>0?'':'hidden';
    if(d>=q.len)q.el.removeAttribute('stroke-dasharray');else q.el.setAttribute('stroke-dasharray',d.toFixed(1)+' '+(q.len+10).toFixed(1));
  }
  const d=Math.min(s.len,L-s.from);let lo=0,hi=s.at.length-1;
  while(hi-lo>1){const m=lo+hi>>1;s.at[m]<=d?lo=m:hi=m}
  const a=s.p[lo],b=s.p[hi]||a,t=s.at[hi]>s.at[lo]?(d-s.at[lo])/(s.at[hi]-s.at[lo]):0;
  here=still.matches?segs[0].p[0]:[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  // The moon shrinks to the pen on its way down.
  const fall=still.matches?0:Math.min(1,L/(innerHeight*.5)),k=1+(28/moonPx-1)*(1-(1-fall)**2);
  dot.style.transform=`translate(${here[0].toFixed(1)}px,${here[1].toFixed(1)}px) scale(${k.toFixed(4)})`;
  dot.style.boxShadow=`0 0 0 ${(2/k).toFixed(1)}px #0f2f28`;
  // The phone travels with the dot and leaves the finished room behind it.
  const f0=segs[scan.from].from,f1=segs[scan.to].from,q=Math.max(0,Math.min(1,(L-f0)/(f1-f0))),x=(scan.w-scan.pw)*q,on=L>=f0-1;
  $('phone').style.opacity=on?1:0;$('phone').style.transform=`translate(${x.toFixed(1)}px,${(-scan.h*.05).toFixed(1)}px)`;
  $('done').style.clipPath=`inset(0 ${on?(scan.w-x-scan.pw*.97).toFixed(1):scan.w}px 0 0)`;
  if(q>=1)$('done').style.clipPath='none';
}

// The room, in fractions of its box: once as a sketch, once as a design.
const ROOM={lines:[
  [1,.84,1,0,0,0,0,.84,1,.84],
  [1,0,.77,.15,.23,.15,0,0],
  [.23,.15,.23,.6,0,.84],
  [.23,.6,.77,.6,.77,.15],
  [.77,.6,1,.84],
  [.3,.22,.46,.22,.46,.45,.3,.45,.3,.22],
  [.38,.22,.38,.45],
  [.52,.5,.52,.4,.72,.4,.72,.5],
  [.5,.66,.5,.5,.74,.5,.74,.66,.5,.66],
  [.62,.4,.62,.57],
  [.33,.7,.56,.7,.62,.8,.26,.8,.33,.7],
  [.255,.64,.255,.34],
  [.225,.34,.285,.34,.27,.25,.24,.25,.225,.34]
]};
function drawDone(w,h,pw){
  const P=(c,...q)=>`<polygon points="${q.map((v,i)=>(v*(i%2?h:w)).toFixed(1)).join(' ')}" fill="${c}"/>`,R=(c,x,y,a,b,r=0)=>`<rect x="${x*w}" y="${y*h}" width="${a*w}" height="${b*h}" rx="${r*h}" fill="${c}"/>`;
  const L=(c,s,...q)=>`<polyline points="${q.map((v,i)=>(v*(i%2?h:w)).toFixed(1)).join(' ')}" fill="none" stroke="${c}" stroke-width="${s}"/>`;
  $('done').setAttribute('viewBox',`0 0 ${w} ${h}`);
  $('done').innerHTML=
    R('#0f2f28',-.02,-.04,1.04,.915)+P('#f8fbf5',0,0,1,0,.77,.15,.23,.15)+P('#cfdfcb',0,0,.23,.15,.23,.6,0,.84)+P('#bdd2bf',1,0,.77,.15,.77,.6,1,.84)+
    P('#eef5ea',.23,.15,.77,.15,.77,.6,.23,.6)+P('#8fb09f',0,.84,.23,.6,.77,.6,1,.84)+
    [.115,.23,.345,.46,.575,.69,.805,.92].map(t=>L('#7fa291',1,.23+.54*t,.6,t,.84)).join('')+
    P('#dfeada',.33,.7,.56,.7,.62,.8,.26,.8)+
    R('#0f2f28',.3,.22,.16,.23)+R('#fff',.306,.232,.0705,.206)+R('#fff',.3835,.232,.0705,.206)+
    R('#1f4a40',.52,.39,.2,.16,.02)+R('#0f2f28',.5,.5,.24,.155,.025)+R('#2b5b4f',.522,.5,.095,.08,.015)+R('#2b5b4f',.623,.5,.095,.08,.015)+
    L('#0f2f28',3,.255,.64,.255,.34)+L('#0f2f28',3,.24,.64,.27,.64)+P('#ffd02e',.225,.34,.285,.34,.27,.25,.24,.25);
  const ph=$('phone').style;ph.width=pw+'px';ph.height=h*1.09+'px';ph.borderRadius=pw*.13+'px';
  $('phone').style.setProperty('--bar',h*.145+'px');
}

// Sand on a shaking plate. Sound pushes each grain until it finds a line that does not move.
// While the dot is in the studio it is the sound, and the note changes as it walks.
const cv=$('sand'),g=cv.getContext('2d');let grains,shape,dpr,seen=false;
const NOTES=[[1,3],[2,5],[3,4],[3,7]];
function buildSand(){
  const{x,y,w,h,poly}=room,o=box($('studio'));
  dpr=Math.min(2,devicePixelRatio||1);cv.width=w*dpr;cv.height=h*dpr;cv.style.cssText=`left:${x-o.x}px;top:${y-o.y}px;width:${w}px;height:${h}px`;
  shape=new Path2D;for(const q of poly)shape.lineTo(q[0]-x,q[1]-y);shape.closePath();
  const n=Math.round(Math.min(9000,Math.max(2600,w*h/42)));grains=new Float32Array(n*2);
  const c=document.createElement('canvas').getContext('2d');
  for(let i=0;i<n;i++){let u,v;do{u=Math.random();v=Math.random()}while(!c.isPointInPath(shape,u*w,v*h));grains[i*2]=u;grains[i*2+1]=v}
  if(still.matches)for(let i=0;i<260;i++)shake(NOTES[1]);
  paint();
}
function shake([n,m]){
  const P=Math.PI,{w,h}=room,ar=w/h;
  for(let i=0;i<grains.length;i+=2){
    const u=grains[i],v=grains[i+1],f=Math.cos(n*P*u)*Math.cos(m*P*v)-Math.cos(m*P*u)*Math.cos(n*P*v),s=Math.min(.055,Math.abs(f)*.05)+.0006;
    const p=u+(Math.random()-.5)*s,q=v+(Math.random()-.5)*s*ar*.7;
    if(inside(p,q)){grains[i]=p;grains[i+1]=q}
  }
}
// The studio outline: full width behind x=.4, splayed in two steps in front of it.
function inside(u,v){
  const e=.008;if(u<e||u>1-e)return false;
  const d=u>=.4?0:u>=.09?.17*(.4-u)/.31:.17+.17*(.09-u)/.09;
  return v>d+e&&v<1-d-e;
}
function paint(){
  const{w,h}=room;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);g.fillStyle='#e4eee0';
  const z=w<500?1.1:1.5;for(let i=0;i<grains.length;i+=2)g.fillRect(grains[i]*w-z/2,grains[i+1]*h-z/2,z,z);
}
function sound(){
  const u=(here[0]-room.x)/room.w,v=(here[1]-room.y)/room.h;
  if(!inside(u,v))return;
  const q=Math.max(0,Math.min(.999,(cur-room.from)/(room.to-room.from)));
  shake(NOTES[Math.floor(q*NOTES.length)]);shake(NOTES[Math.floor(q*NOTES.length)]);
}

function frame(now){
  raf=0;const dt=Math.min(64,now-last||16);last=now;
  if(still.matches){cur=total;place(total);return}
  const w=want();
  cur=cur<0||Math.abs(w-cur)<.4?w:cur+(w-cur)*(1-Math.exp(-dt/95));
  place(cur);
  if(seen){sound();paint()}
  if(seen&&!document.hidden||cur!==w)raf=requestAnimationFrame(frame);
}
const run=()=>{if(!raf){last=performance.now();raf=requestAnimationFrame(frame)}};
function fit(){build();cur=still.matches?total:want();place(cur);run()}
addEventListener('scroll',run,{passive:true});
document.addEventListener('visibilitychange',()=>document.hidden||run());
still.addEventListener('change',fit);
new IntersectionObserver(([e])=>{seen=e.isIntersecting;run()}).observe($('studio'));
// Rebuild when the width or the text changes, not when a phone hides its address bar.
new ResizeObserver(()=>{const w=document.documentElement.clientWidth,h=document.querySelector('main').offsetHeight;if(w===W0&&Math.abs(h-H0)<120)return;W0=w;H0=h;fit()}).observe(document.querySelector('main'));
document.fonts?.ready.then(fit);
}
