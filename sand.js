// Sand on a ringing plate (Chladni figures). Each grain shakes until it reaches a line that stands still.
// Every few seconds the note changes and the figure melts into the next one.
window.sand=cv=>{
  const N=5200,P=Math.PI,NOTES=[[3,5],[2,7],[4,7],[5,6],[1,6]],p=new Float32Array(N*2),g=cv.getContext('2d');
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  let z=7,t=7,w=0,h=0,raf=0,last=0,seen=false;
  const rnd=()=>(z=(z*16807)%2147483647)/2147483647;
  for(let i=0;i<N*2;i++)p[i]=rnd();
  const shake=times=>{
    const[n,m]=NOTES[Math.floor(t/5)%5];
    while(times-->0)for(let i=0;i<N*2;i+=2){
      const x=p[i],y=p[i+1],a=Math.abs(Math.cos(n*P*x)*Math.cos(m*P*y)-Math.cos(m*P*x)*Math.cos(n*P*y))*.05;
      p[i]=Math.min(1,Math.max(0,x+(rnd()-.5)*a));p[i+1]=Math.min(1,Math.max(0,y+(rnd()-.5)*a));
    }
  };
  const draw=()=>{
    const R=Math.max(w,h),ox=(w-R)/2,oy=(h-R)/2,d=Math.max(w/cv.clientWidth*1.5,R/620);
    g.clearRect(0,0,w,h);g.fillStyle='#60786e';
    for(let i=0;i<N*2;i+=2)g.fillRect(ox+p[i]*R,oy+p[i+1]*R,d,d);
  };
  const frame=now=>{
    raf=0;if(!seen||document.hidden||calm.matches)return;
    const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt*1.5;
    shake(Math.max(1,Math.round(dt*120)));draw();raf=requestAnimationFrame(frame);
  };
  const run=()=>{if(!raf&&seen&&!calm.matches){last=performance.now();raf=requestAnimationFrame(frame)}};
  const fit=()=>{
    const k=Math.min(devicePixelRatio||1,1.6),a=Math.round(cv.clientWidth*k),b=Math.round(cv.clientHeight*k);
    if(!a||a===w&&b===h)return;w=cv.width=a;h=cv.height=b;draw();
  };
  shake(70); // the first thing anyone sees is already a figure
  new ResizeObserver(fit).observe(cv);
  new IntersectionObserver(([e])=>{seen=e.isIntersecting;run()}).observe(cv);
  document.addEventListener('visibilitychange',run);calm.addEventListener('change',run);fit();
};
