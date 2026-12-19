(() => {
  const root = document.querySelector('#atlas')
  const one = s => root.querySelector(s)
  const all = s => [...root.querySelectorAll(s)]
  const stage = one('.k-stage'), list = one('.k-list')
  const search = one('input'), panel = one('.k-panel')
  const nodes = all('.k-node'), rows = all('.k-row')
  const papers = new Map(all('[data-paper]').map(el => [el.dataset.paper, el]))
  const terms = new Map(nodes.map(({dataset:{id},textContent}) => {
    const paper = papers.get(id)
    return [id, [id, textContent, paper.dataset.key, paper.dataset.zh, paper.dataset.authors, paper.dataset.subtopic, ...[...paper.querySelectorAll('.k-meta,h2,.k-title,p')].map(el => el.textContent)].join(' ').toLowerCase()]
  }))
  let selected = location.hash.split('/').pop().replace('#',''), group = 'all'
  let view = 'graph'
  const press = (button, value) => button.setAttribute('aria-pressed', String(value))
  const mobile = matchMedia('(max-width:1060px)')
  const links = all('.k-related').map(button => [button.closest('article').dataset.paper,button.dataset.id]).filter(([a,b]) => a<b)
  const galaxy = createGalaxy()
  function render(highlight = false, locate = false) {
    const words = search.value.trim().toLowerCase().split(/\s+/)
    const ids = new Set(nodes.filter(n => (group === 'all' || group === n.dataset.color)
      && words.every(w => /^\d{1,3}$/.test(w) ? n.dataset.note===w.padStart(3,'0') : terms.get(n.dataset.id).includes(w))).map(n => n.dataset.id))
    if (!ids.has(selected)) selected = ids.has('sa001') ? 'sa001' : [...ids][0]
    const hash = selected && (highlight || location.hash || selected!=='sa001') ? '#'+selected : ''
    if (location.hash !== hash) history.replaceState(null,'',location.pathname+location.search+hash)
    for (const el of [...nodes,...rows]) {
      el.hidden = !ids.has(el.dataset.id)
      press(el,el.dataset.id === selected)
    }
    for (const [id,el] of papers) el.hidden = id !== selected
    const count = links.filter(([a,b]) => ids.has(a) && ids.has(b)).length
    all('[data-filter]').forEach(el => press(el,el.dataset.filter === group))
    all('[data-view]').forEach(el => press(el,el.dataset.view === view))
    stage.hidden = view !== 'graph' || !ids.size
    list.hidden = view !== 'list' || !ids.size
    one('.k-empty').hidden = one('.k-none').hidden = !!ids.size
    one('[role=status]').textContent = ids.size+' 篇文献  ·  '+count+' 条关联'
    panel.scrollTop = 0
    galaxy.refresh(highlight || ids.size===1 ? selected : null,locate)
  }
  function clear() {
    search.value = ''
    group = 'all'
    galaxy.reset()
  }
  function choose(id, follow) {
    if (follow) clear()
    selected = id
    render(true,follow)
    if (view === 'list' && follow) {
      const row = rows.find(el => el.dataset.id === id)
      list.scrollTop += row.getBoundingClientRect().top-list.getBoundingClientRect().top
    }
    if (mobile.matches) {
      panel.focus({preventScroll:true})
      panel.scrollIntoView({block:'start'})
    }
  }
  const guide=one('#star-guide'), key=one('.k-key')
  function toggleGuide(show) {
    guide.hidden = !show
    key.setAttribute('aria-expanded',String(show))
  }
  document.addEventListener('click', event => {
    if (!guide.contains(event.target)) toggleGuide(key.contains(event.target) && guide.hidden)
  })
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !guide.hidden) { toggleGuide(false); key.focus() }
  })
  root.addEventListener('click', event => {
    const button = event.target.closest('button')
    if (!button || button===key) return
    const {id,filter,view:mode} = button.dataset
    if (button.matches('.k-overview')) return galaxy.overview()
    if (button.matches('.k-node') && event.detail) return
    if (id) return choose(id,button.matches('.k-related,.k-system button'))
    if (button.matches('.k-back')) return one('.k-main').scrollIntoView({block:'start'})
    if (button.closest('.k-empty')) clear()
    if (filter) group = filter
    if (mode) view = mode
    galaxy.reset()
    render(mode==='graph',mode==='graph')
    list.scrollTop = 0
  })
  search.addEventListener('input', () => { galaxy.reset(); render(); list.scrollTop = 0 })
  window.addEventListener('hashchange', () => {
    const id = location.hash.split('/').pop().replace('#','')
    view = 'graph'
    clear()
    selected = id
    render(true,true)
  })
  render(!!selected && selected !== 'sa001')

  // The renderer owns only the plot. Search, navigation and article details stay in the page.
  function createGalaxy() {
    const PI=Math.PI, TAU=2*PI, {sin,cos,log,exp,abs,pow,hypot,max,min}=Math;
    const clamp=(v,a=0,b=1)=>max(a,min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const colors=['#a2faff','#65bdff','#ffad63','#5df5d6','#ff86bc','#ffd382','#ba93ff','#87e0ff'];
    // Same pitch function in the texture worker and in the plotted star field.
    function pitch(r){
      const u=Math.max(0,Math.log(r/540));
      return -.87+1.54*Math.log(r/535)+.67*u*u;
    }
    const tilt=-Math.PI/15,flatten=.72;
    function spiral(a,r,offset=0) {
      const t=pitch(r)+a*TAU/3+offset;
      const x=cos(t)*r,y=flatten*sin(t)*r;
      return [cos(tilt)*x-sin(tilt)*y,sin(tilt)*x+cos(tilt)*y];
    }
    // id, arm, stellar class, orbital radius, local offset (satellite / companion), tint, short label
    const spec=[
     [1,0,0,0,0,0],
     [14,1,1,152,0,10],[13,1,2,192,-94,-7],
     [8,1,2,280,-5,-2],[17,1,3,340,-15,-31,1,'DTC'],
     [11,1,2,410,7,31],[2,1,2,469,16,-6],[15,1,2,572,3,-6],
     [3,2,1,158,-8,-29],[5,2,1,219,10,-16],[9,2,3,172,43,-107],
     [10,2,3,278,-9,47,6],[24,2,2,269,126,-26,2,'RealMobility'],
     [12,2,2,395,62,5],[18,2,3,528,28,-6],
     [6,3,1,155,31,25],[7,3,1,239,-5,10],[4,3,1,269,21,99],[16,3,1,307,1,24],
     [23,3,3,348,13,-73,3,'Physical Scenes'],
     [26,3,1,382,-5,8,5],[29,3,2,462,0,0,5],[30,3,3,532,-5,-4,5],
     [25,3,1,621,39,-7,5],[27,3,3,693,45,-20,5],[28,3,2,658,202,-19,5],
     [21,4,3,0,-470,186,4,'场景生成综述'],
     [19,4,3,0,407,-179,4,'三维表示综述'],[20,4,2,0,539,-122,4,'具身生成综述'],[22,4,2,0,578,6,2]
    ];
    const sky=one('.k-disk'),field=one('.k-field'),canvas=one('.k-light'),ctx=canvas.getContext('2d');
    const paperId=id=>'sa'+String(id).padStart(3,'0');
    const number=id=>Number(id.slice(2));
    const nodeById=new Map();
    const stars=spec.map(([id,arm,level,r,u,v,tint=arm,short])=>{
     const color=colors[tint];
     const [x,y]=r?spiral(arm-1,r):[0,0];
     const el=one('.k-node[data-id="'+paperId(id)+'"]'),label=el.querySelector('span');
     if(short)label.textContent=short;
     el.dataset.level=level;el.style.setProperty('--color',color);
     const s={id,arm,r,level,color,x:x+u,y:y+v,el,label,links:[],dim:1};
     nodeById.set(id,s);return s;
    });
    const node=id=>nodeById.get(id);
    // Work in polar space until the final projection. Keep papers of one topic
    // near each other along the same strand, without assigning angular sectors.
    const extra=nodes.filter(el=>!nodeById.has(number(el.dataset.id)));
    const arms=[[],[],[]], random=prng(24903);
    const gaussian=()=>Math.sqrt(-2*log(max(1e-9,random())))*cos(TAU*random());
    const tones=['#63cfff','#ff995b','#57dfd1'];
    const parentArm=parent=>parent.arm===4?0:max(0,parent.arm-1);
    for(const el of extra){
      const parent=node(number(el.dataset.anchor));
      arms[parentArm(parent)].push({el,parent,id:number(el.dataset.id),rank:random()});
    }
    // Fixed quantiles of a bounded power law keep the three populations stable.
    const ranked=arms.flat().sort((a,b)=>b.rank-a.rank);
    ranked.forEach((s,i)=>{
      const q=(i+.5)/ranked.length;
      s.tier=q<.05?2:q<.25?1:0;
      const lo=[.25,.05,0][s.tier],hi=[1,.25,.05][s.tier];
      const inv=v=>1/Math.sqrt(.06+v);
      s.power=(inv(q)-inv(hi))/(inv(lo)-inv(hi));
    });
    for(const [arm,members] of arms.entries()){
      members.sort((a,b)=>a.parent.r-b.parent.r||a.parent.id-b.parent.id||
        papers.get(a.el.dataset.id).dataset.subtopic.localeCompare(papers.get(b.el.dataset.id).dataset.subtopic,'zh-CN'));
      members.forEach(({el,parent,id,tier,power},i)=>{
        // Inverse CDF of a tapering radial distribution. Rejection respects
        // the dark lanes, and keeps hit targets apart after disk inclination.
        const q=(i+.5)/members.length,nominal=292+964*(1-pow(1-q,.69));
        let pos,best=-Infinity;
        for(let trial=0;trial<100;trial++){
          const r=clamp(nominal+gaussian()*43,235,1245);
          const offset=gaussian()*(.095+34/r);
          if(abs(offset)>.345)continue;
          const [x,y]=spiral(arm,r,offset);
          let gap=Infinity;
          for(const o of stars){
            const dx=x-o.x,dy=y-o.y;
            gap=min(gap,Math.sqrt(dx*dx+dy*dy)-(o.satellite?0:19))
          }
          const score=min(gap,34)-.04*abs(r-nominal)-abs(offset)*9;
          if(score>best){pos={x,y,r,offset};best=score}
          if(gap>34 && trial<12)break;
        }
        const fall=clamp((pos.r-330)/910);
        const strength=.64*power+.36*(1-fall);
        const core=[mix(.8,1.5,power),mix(1.8,2.5,power),mix(2.7,3.5,power)][tier];
        const light=[mix(.35,.65,strength),mix(.63,.87,strength),mix(.83,1,strength)][tier];
        const color=el.dataset.color==='survey'&&id%2===0?'#ff92b8':tones[arm];
        el.dataset.satellite='';el.dataset.tier=tier;el.style.setProperty('--color',color);el.style.zIndex=String(1+tier);
        const item={...pos,id,arm:arm+1,parent,tier,light,core,level:3,color,el,
          label:el.querySelector('span'),links:[],dim:1,satellite:true};
        stars.push(item);nodeById.set(id,item);
      });
    }
    const satellites=stars.filter(s=>s.satellite);
    const routes=[
     [1,14,0,-.18],[14,13,2,.18],[1,8,0,.13],[8,17,0,-.14],[8,11,0,-.18],[1,11,1,-.23],[11,15,0,.13],[11,2,2,-.16],
     [1,3,0,-.15],[3,5,2,-.14],[3,9,0,-.15],[5,24,0,-.19],[5,12,0,-.16],[12,18,0,-.14],[5,10,0,.13],
     [1,6,0,-.21],[6,26,0,.16],[26,29,0,.15],[29,30,0,.14],
     [6,25,1,-.064],[25,27,0,.19],[25,28,0,.18],
     [6,7,1,-.14],[6,16,1,.085],[7,4,2,-.18],[4,16,2,-.18],[16,7,2,-.13],[16,23,0,-.15],
     [29,21,0,.16],[19,20,2,-.12],[20,22,0,-.16]
    ];
    // Extra catalogue links appear on demand, keeping the default spiral sparse.
    for (const [left,right] of links) {
     const a=number(left), b=number(right);
     if(!routes.some(([i,j])=>(i===a&&j===b)||(i===b&&j===a)))routes.push([a,b,3,.13])
    }
    const edges=routes.map(([i,j,type,bend],k)=>{
     const a=node(i),b=node(j);
     a.links.push(b);b.links.push(a);
     return {a,b,type,bend,phase:(.337*k)%1,dim:1,shine:0};
    });
    const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
    function prng(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
    function glow(c,x,y,r,col,a=1) {
     const g=c.createRadialGradient(x,y,0,x,y,r);
     g.addColorStop(0,col);g.addColorStop(.28,col+'99');g.addColorStop(.65,col+'2b');g.addColorStop(1,col+'00');
     c.globalAlpha=a;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.globalAlpha=1;
    }


    // Generate a turbulent gas density field once. The arms share phase, pitch and
    // projection with the stars; a warped noise field separates bright knots and dark lanes.
    function gasImage(W,H,SW,SH,tilt,flatten) {
     const ct=Math.cos(tilt),st=Math.sin(tilt);
     const table=new Float32Array(256*256);let z=2767;
     for(let i=0;i<table.length;i++)table[i]=(z=Math.imul(z,1664525)+1013904223>>>0)/4294967296;
     function noise(x,y) {
       const i=Math.floor(x),j=Math.floor(y),p=i&255,q=(i+1)&255,u=(j&255)*256,v=((j+1)&255)*256;
       x-=i;y-=j;x=x*x*(3-2*x);y=y*y*(3-2*y);
       const a=table[u+p]*(1-x)+table[u+q]*x;
       return a*(1-y)+(table[v+p]*(1-x)+table[v+q]*x)*y;
     }
     const data=new Uint8ClampedArray(W*H*4);
     const tau=2*Math.PI,arm=tau/3;
     for(let j=0;j<H;j++)for(let i=0;i<W;i++){
       const x=(i-W*.5)*SW/W,y=(j-H*.5)*SH/H;
       const sx=x*ct+y*st, sy=(-x*st+y*ct)/flatten;
       const r=Math.sqrt(sx*sx+sy*sy)+.1;
       let k=4*(j*W+i);
       data[k+3]=255;
       if(r>1470) continue;
       const t=Math.atan2(sy,sx)-pitch(r);
       const a=Math.round(t/arm),id=(a%3+3)%3;
       const dx=noise(x*.008+13,y*.009)-.5,dy=noise(x*.007,y*.011+19)-.5;
       const xx=x+dx*40+dy*18, yy=y+dy*32;
       const l=noise(xx*.014,yy*.017),m=noise(xx*.033,yy*.042);
       const h=noise(xx*.077,yy*.093),f=noise(xx*.183,yy*.195);
       const detail=noise(xx*.39,yy*.42);
       const turb=.27*l+.24*m+.19*h+.17*f+.13*detail;
       const field=dx*.17+dy*.18+.33*l+.19*m+.09*h+.06*f+.05*detail+.14;
       const offset=(t-a*arm)*r/(r+100);
       const d=offset+(dx*.12+dy*.19+(l-.5)*.13+(m-.5)*.049+(h-.5)*.018);
       const fall=Math.min(1,Math.max(0,(1440-r)/1030));
       const taper=fall*fall*(3-2*fall);
       const outer=Math.min(1,Math.max(0,(r-425)/585));
       const band=Math.exp(-d*d*(13+outer*13)),ridge=Math.exp(-d*d*(110+outer*90));
       const lane=d+.067+(m-.5)*.048+(h-.5)*.018;
       const dark=1-.88*Math.exp(-lane*lane*530)*(.4+turb);
       const fil=d-.12+.04*Math.sin(r*.023)+(m-.5)*.04;
       const filament=Math.exp(-fil*fil*680);
       const n=Math.max(.02,field-.17)*2.82;
       const bright=Math.pow(turb*1.85,3.2);
       const rim=Math.min(1,r/120);
       const density=(.15+.85*rim)*taper*dark*(.1+.90*n*n)*(.50+bright*.53);
       const flux=density*(band*31+ridge*29+filament*12+Math.exp(-d*d*4)*10);
       const v=flux/(1+.0031*flux);
       const pin=Math.max(0,(turb-.48)*3.6);
       const sparkle=pin*pin*ridge*20*taper;
       const base=Math.exp(-r*r/118000)*8+Math.exp(-r*r/9000)*24;
       const gold=Math.max(0,Math.min(1,(r-305)/110+dy*.52))*Math.max(0,Math.min(1,(730-r)/210));
       let red,green,blue;
       if(id===0){red=.29;green=.62+outer*.16;blue=1.2}
       else if(id===1){red=1.06;green=.477+outer*.06;blue=.195+outer*.095}
       else{red=.12+gold*.99;green=.97-gold*.28;blue=.88-gold*.6}
       const c=Math.min(1,(r/145)**2);
       const dust=Math.exp(-r*r/600000)*Math.max(0,field-.31)*20;
       const border=Math.min(1,(1470-r)/156);
       data[k]=((red*c+.56*(1-c))*v+base*.69+sparkle+dust*.61)*border;
       data[k+1]=((green*c+.95*(1-c))*v+base*1.3+sparkle+dust*.64)*border;
       data[k+2]=((blue*c+1.25*(1-c))*v+base*1.75+sparkle+dust*1.3)*border;
     }
     return data;
    }
    const SW=3100,SH=2320,quality=1;
    sky.width=SW*quality;sky.height=SH*quality;
    const gas=sky.getContext('2d',{alpha:false});
    const sparks=[];
    function drawDisk(pixels){
     gas.putImageData(new ImageData(pixels,sky.width,sky.height),0,0);
     gas.save();gas.scale(quality,quality);gas.translate(SW/2,SH/2);
     gas.globalCompositeOperation='lighter';
     const rnd=prng(9705),gauss=()=>rnd()+rnd()+rnd()+rnd()-2;
     const tint=(a,r)=>a===0?'#4c9fff':a===1?'#ff843e':r<345||r>635?'#42daca':'#ffb958';
     for(let a=0;a<3;a++) {
       for(let i=0;i<155;i++){
        const r=40+rnd()*700, [x,y]=spiral(a,r,gauss()*.19);
        glow(gas,x,y,22+rnd()*88,tint(a,r),(.007+.019*rnd())*clamp((770-r)/250));
       }
     }
     for(const [x,y,r,c,o] of [[430,-167,146,4,.081],[539,-103,110,4,.105],[561,-37,100,4,.061],[-465,176,120,4,.079],[-129,174,164,3,.099],[-435,-121,110,5,.054],[-388,-144,80,5,.043],[342,10,137,2,.038],[-204,-35,113,1,.053],[-485,-65,157,5,.054],[10,2,163,0,.18],[0,0,65,0,.19]])glow(gas,x,y,r,colors[c],o);
     // Tapered filaments embedded in each arm, plus rose-coloured peripheral associations.
     function dust(x,y,col,p){
       const size=.33+1.18*Math.pow(rnd(),5);
       gas.fillStyle=rnd()<.57?col:'#d9edff';
       gas.globalAlpha=p*(.09+.7*Math.pow(rnd(),2.5));
       gas.fillRect(x,y,size,size);
       if(rnd()<.019&&p>.28){
         glow(gas,x,y,size*3.7,col,.29*p);
         if(rnd()<.38)sparks.push({x,y,phase:rnd()*TAU,v:.38+rnd()*.95});
       }
     }
     for(let a=0;a<3;a++){
       for(let i=0;i<19200;i++){
         const r=22+Math.pow(rnd(),.82)*820,off=gauss()*(i%3===0?.13:.46)+.046*sin(.024*r+a);
         const [x,y]=spiral(a,r,off),f=clamp((830-r)/300);
         dust(x+gauss()*13,y+gauss()*14,tint(a,r),f*clamp(r/110)*(.52+rnd()*.45));
       }
       for(let i=0;i<72;i++){
        const r=rnd()*565+95,[x,y]=spiral(a,r,gauss()*.22),s=rnd()*24+5;
        for(let j=0;j<65;j++)dust(x+gauss()*s*1.7,y+gauss()*s,tint(a,r),.72);
       }
     }
     for(let i=0;i<3050;i++){
       const t=rnd(),x=i%3?366+t*220:-469,y=i%3?-184+t*t*185:175;
       dust(x+gauss()*69,y+gauss()*52,colors[4],.58);
     }
     for(let i=0;i<3700;i++){
       const a=rnd()*TAU,r=8+pow(rnd(),1.7)*124;
       dust(cos(a)*r,sin(a)*r*.45-cos(a)*r*.17,colors[0],clamp(1-r/135)*.93);
     }
     // Thin, interrupted ribbons weave through the exterior nebulae.
     for(let arm=0;arm<3;arm++){
       for(let j=0;j<5;j++){
         const shift=(j-2)*.072;
         for(let i=0;i<4250;i++){
           const r=520+rnd()*900;
           const fade=clamp((r-520)/180)*clamp((1420-r)/665);
           const offset=shift+.042*sin(r*.017+arm+j*.72)+gauss()*(.039+.02*j);
           const [x,y]=spiral(arm,r,offset);
           dust(x,y,tint(arm,r),fade*(.37+.18*sin(r*.04+j)+rnd()*.42));
           if(i%45===0)glow(gas,x,y,15+rnd()*74,tint(arm,r),fade*rnd()*.027);
         }
       }
     }
     gas.restore();
     sky.dataset.ready='true';paint();
    }
    function makeDisk(){
     let worker,url;
     try{
       const src=pitch.toString()+';const render='+gasImage.toString()+';onmessage=e=>{const p=render(...e.data);postMessage(p,[p.buffer])}';
       url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
       worker=new Worker(url);
       const cleanup=()=>{worker.terminate();URL.revokeObjectURL(url)};
       worker.onmessage=e=>{cleanup();drawDisk(e.data)};
       worker.onerror=e=>{e.preventDefault();cleanup();drawDisk(gasImage(sky.width,sky.height,SW,SH,tilt,flatten))};
       worker.postMessage([sky.width,sky.height,SW,SH,tilt,flatten]);
     }catch(e){if(url)URL.revokeObjectURL(url);drawDisk(gasImage(sky.width,sky.height,SW,SH,tilt,flatten))}
    }
    function makeField(){
     const c=field.getContext('2d'),rnd=prng(947);
     c.setTransform(dpr,0,0,dpr,0,0);
     c.globalCompositeOperation='lighter';
     for(let i=0;i<W*H/292;i++){
       const x=rnd()*W,y=rnd()*H,r=.36+1.15*rnd()**5;
       const color=rnd()<.84?'#bcdcff':'#ffe3c4';
       if(r>1.32&&rnd()<.42)glow(c,x,y,3.5,color,.21);
       c.fillStyle=color;c.globalAlpha=.12+.73*rnd()**2;c.fillRect(x,y,r,r);
     }
     c.globalAlpha=1;
    }


    let W,H,dpr,fit,portrait,zoom=1,panX=0,panY=0,centerX=0,centerY=0,focusId=0,pinned=0,hovered=0;
    let clock=0,parX=0,parY=0,mx=0,my=0,frame=0,move=null,prev=0;
    const touchPts=new Map();
    let moving=false,transition=0;
    const sprites=new Map();
    function sprite(col,level){
     const key=col+level;
     if(sprites.has(key))return sprites.get(key);
     const N=460,im=mk(N,N),c=im.getContext('2d');
     c.translate(N/2,N/2);c.scale(2,2);c.globalCompositeOperation='lighter';
     const rad=[13,6.7,4.8,3.1][level],a=level===0;
     glow(c,0,0,rad*8,col,.23);
     glow(c,0,0,rad*4.6,col,.34);
     glow(c,0,0,rad*2.7,col,.56);
     glow(c,0,0,rad*1.65,col,.85);
     const rays=(length,width,alpha)=>{
       const g=c.createLinearGradient(0,0,length,0);
       g.addColorStop(0,'#ffffff');g.addColorStop(.28,col+'ca');g.addColorStop(.65,col+'58');g.addColorStop(1,col+'00');
       c.globalAlpha=alpha;c.fillStyle=g;c.beginPath();c.moveTo(0,-width);c.quadraticCurveTo(length*.16,-.45,length,0);c.quadraticCurveTo(length*.16,.45,0,width);c.fill();
       c.globalAlpha=1;
     };
     for(let i=0;i<4;i++){
       const len=[110,52,28,15][level]*(i%2?.76:1);
       rays(len,a?1.6:.92,[1,.91,.7,.45][level]);
       rays(len*.55,a?4.3:1.8,.21);
       if(level<2){c.rotate(PI/4);rays(len*.46,.85,.44);c.rotate(-PI/4)}
       c.rotate(PI/2);
     }
     const g=c.createRadialGradient(0,0,0,0,0,rad);
     g.addColorStop(0,'#ffffff');g.addColorStop(.52,'#fff');g.addColorStop(.86,col);g.addColorStop(1,col+'00');
     c.fillStyle=g;c.beginPath();c.arc(0,0,rad,0,TAU);c.fill();
     sprites.set(key,im);return im;
    }
    function project(x,y) {
     return portrait?[-y,x]:[x,y]
    }
    const toggle=one('.k-overview')
    let autoFrame=true,extent,allScale,wide=false
    function frameResults(){
      const shown=stars.filter(s=>!s.el.hidden)
      if(!shown.length)return;
      const xs=shown.map(s=>s.wx),ys=shown.map(s=>s.wy)
      const left=min(...xs),right=max(...xs),top=min(...ys),bottom=max(...ys)
      const z=min((W-90)/max(1,right-left),(H-80)/max(1,bottom-top))
      if(shown.length===stars.length&&!wide){
        zoom=1;panX=panY=0
      }else{
        zoom=clamp(z/fit,allScale,wide?1:1.48)
        panX=-(left+right)*.5*fit*zoom;panY=-(top+bottom)*.5*fit*zoom
      }
    }
    function updateToggle(){
      toggle.textContent=wide?'返回银心':'全景'
      toggle.hidden=stage.hidden||stars.filter(s=>!s.el.hidden).length!==stars.length
    }
    function overview(){
      wide=!wide;autoFrame=true;move=null;hovered=pinned=0;
      frameResults();updateToggle();projectAll();focus(pinned);paint()
    }
    function resize(){
     if(stage.hidden||!stage.clientWidth||!stage.clientHeight)return;
     W=stage.clientWidth;H=stage.clientHeight;dpr=min(2,devicePixelRatio||1);
     for(const c of [canvas,field]){c.width=Math.round(W*dpr);c.height=Math.round(H*dpr)}
     ctx.setTransform(dpr,0,0,dpr,0,0);
     portrait=W/H<.93;
     fit=portrait?clamp(W/746,.46,.83):clamp(min(W/1520,H/995),.43,.82);
     extent=portrait?[1060,1430]:[1430,1060]
     allScale=min((W-60)/(2*extent[0]),(H-62)/(2*extent[1]))/fit;

     for(const s of stars){
       [s.wx,s.wy]=project(s.x,s.y);
       s.font=[15,12,12,12][s.level]*(portrait?.94:1);
       s.el.style.setProperty('--font',s.font.toFixed(1)+'px');
     }
     for(const s of stars){s.tw=s.label.offsetWidth;s.th=s.label.offsetHeight}
     if(autoFrame)frameResults();
     makeField();projectAll();paint()
    }
    const overlaps=(a,b,g=0)=>a[0]<b[2]+g&&a[2]+g>b[0]&&a[1]<b[3]+g&&a[3]+g>b[1];
    function placeLabels(){
     const placed=[],bounds=[];

     const detail=fit*zoom;
     const eligible=s=>!s.satellite&&(s.level===0||detail>.5&&s.level===1);
     for(const s of stars){
       if(s.el.hidden||s.satellite||(!s.hot&&detail<=.53&&s.level!==0)||s.X<0||s.X>W||s.Y<0||s.Y>H)continue;
       const r=radius(s)+(s.satellite?2:4);
       bounds.push([s.X-r,s.Y-r,s.X+r,s.Y+r])
     }
     for(const s of (focusId?[node(focusId),...ordered.filter(s=>s.id!==focusId)]:ordered)) {
       if(s.el.hidden)continue;
       const {X:x,Y:y,tw:w,th:h}=s;
       if(x< -25||x>W+25||y< -25||y>H+25){s.el.style.visibility='hidden';continue}
       s.el.style.visibility='';
       if(!eligible(s)){
         s.label.style.visibility='hidden';continue
       }
       const r=radius(s)+[19,9,8,7][s.level];
       const candidates=[[-w/2,s.level===0?r+4:r],[-w/2,-h-r],[r+2,-h/2],[-w-r-2,-h/2],[r*.82,r*.7],[-w-r*.82,r*.7],[r*.82,-h-r*.7],[-w-r*.82,-h-r*.7]];
       for(const d of [6,14,23])for(const sign of [-1,1]){
         candidates.push([-w/2+sign*w*.26,r+d],[-w/2+sign*w*.26,-h-r-d])
       }
       let best=1e9,chosen;
       for(let i=0;i<candidates.length;i++){
         const [u,v]=candidates[i],b=[x+u,y+v,x+u+w,y+v+h];
         let score=i*.42;
         if(b[0]<4||b[2]>W-4||b[1]<3||b[3]>H-3)score+=75;
         if(portrait&&b[2]>W-26)score+=22;
         for(const other of bounds)if(overlaps(b,other,1))score+=30;
         for(const other of placed)if(overlaps(b,other,3))score+=90;
         if(score<best){best=score;chosen=b}
         if(best===0)break
       }
       const visible=(best<75||s.id===focusId)&&x>3&&x<W-3&&y>3&&y<H-3;
       s.label.style.visibility=visible?'':'hidden';
       if(visible)placed.push(chosen);
       s.label.style.transform='translate('+(Math.round(chosen[0])-Math.round(x))+'px,'+(Math.round(chosen[1])-Math.round(y))+'px)';
     }
    }
    const ordered=stars.slice().sort((a,b)=>a.level-b.level || Number(!!b.lead)-Number(!!a.lead));
    function radius(s){return [13,6.8,4.8,3.25][s.level]*scaleStar}
    let scaleStar=1;
    function projectAll(){

     const mapScale=fit*zoom;
     // Keep the selected paper reachable at the centre even on the outer rim.
     const destination=node(pinned)
     const limitX=max(abs(destination?.wx||0)*mapScale,extent[0]*mapScale-W*.36)
     const limitY=max(abs(destination?.wy||0)*mapScale,extent[1]*mapScale-H*.36)
     panX=clamp(panX,-limitX,limitX);panY=clamp(panY,-limitY,limitY);
     centerX=W*.5+panX;centerY=H*.5+panY;
     scaleStar=clamp(mapScale**.43,.56,1.38);
     for(const s of stars){
       s.X=centerX+s.wx*mapScale;s.Y=centerY+s.wy*mapScale;
       if(s.el.hidden)continue;
       if(s.X < -25 || s.X > W+25 || s.Y < -25 || s.Y>H+25){s.el.style.visibility='hidden';continue}
       s.el.style.transform='translate3d('+Math.round(s.X)+'px,'+Math.round(s.Y)+'px,0)';
     }
     placeLabels();
     for(const e of edges){
       const dx=e.b.X-e.a.X,dy=e.b.Y-e.a.Y;
       e.cx=(e.a.X+e.b.X)*.5-dy*e.bend;e.cy=(e.a.Y+e.b.Y)*.5+dx*e.bend;
       e.len=hypot(dx,dy);
       const p=e.path=new Path2D();
       p.moveTo(e.a.X,e.a.Y);p.quadraticCurveTo(e.cx,e.cy,e.b.X,e.b.Y)
     }
     cacheThreads();backdrop();
    }
    function backdrop(){
     const k=fit*zoom/quality;
     sky.style.transform='translate3d('+(centerX+parX)+'px,'+(centerY+parY)+'px,0) rotate('+(portrait?90:0)+'deg) scale('+k+') translate(-50%,-50%)';
    }
    function track(e,t){
     const q=1-t;
     return [q*q*e.a.X+2*t*q*e.cx+t*t*e.b.X,q*q*e.a.Y+2*t*q*e.cy+t*t*e.b.Y]
    }
    function drawEdge(e){
     const {a,b,dim,shine,type,path}=e;
     const paired=type===2,weak=type===1||type===3;
     const col=(a.id===1?b:a).color;
     ctx.strokeStyle=col;
     if(paired||shine>.05){
       ctx.globalAlpha=dim*(.04+.06*shine);
       ctx.lineWidth=10*scaleStar;ctx.stroke(path);
       ctx.globalAlpha=dim*(.08+.08*shine);ctx.lineWidth=4*scaleStar;ctx.stroke(path);
     }
     ctx.lineWidth=(paired?.88:.93)+.48*shine;
     ctx.globalAlpha=dim*((weak?.30:paired?.68:.51)+.28*shine);
     if(type)ctx.setLineDash(paired?[1.8,3.6]:[3,5]);
     ctx.stroke(path);
     if(type)ctx.setLineDash([]);
     const t=e.phase,opacity=dim*(weak?.34:.7)*clamp(min(t,1-t)*8);
     if(opacity<.04)return;
     const [x,y]=track(e,t),[u,v]=track(e,max(0,t-(11+12*shine)/max(20,e.len)));
     const g=ctx.createLinearGradient(u,v,x,y);g.addColorStop(0,col+'00');g.addColorStop(1,col);
     ctx.globalAlpha=opacity;ctx.strokeStyle=g;ctx.lineWidth=1+shine*.58;
     ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(x,y);ctx.stroke();
     ctx.globalAlpha=opacity*.95;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,1+shine*.65,0,TAU);ctx.fill();
    }
    function accretion(s){
     ctx.save();ctx.translate(s.X,s.Y);ctx.rotate(-.32+(portrait?PI/2:0));
     ctx.scale(scaleStar,scaleStar*.33);
     for(let j=0;j<4;j++){
       const a=clock*.062+j*2.25,rad=46+7*j;
       ctx.strokeStyle=j%2?'#91eaff':'#ffffff';
       for(let i=0;i<20;i++){
         ctx.globalAlpha=s.dim*(i/20)**2*.72;
         ctx.beginPath();ctx.arc(0,0,rad,a+i*.148,a+(i+1)*.148+.002);ctx.lineWidth=2.1-j*.27;ctx.stroke();
       }
     }
     ctx.restore()
    }
    // A physical parent is a layout guide, independent of the bibliography.
    // Trace along its arm in disk space instead of cutting across a dark lane.
    function tidalPath(s){
      const path=new Path2D(),p=s.parent;
      const r0=p.r|| (p.id===1?52:480);
      path.moveTo(p.x,p.y);
      const base=spiral(s.arm-1,r0);
      const dx=p.x-base[0],dy=p.y-base[1];
      const bend=.095*sin(s.id*17);
      for(let j=1;j<=24;j++){
        const t=j/24,r=mix(r0,s.r,t);
        const [x,y]=spiral(s.arm-1,r,s.offset*t+bend*sin(PI*t));
        path.lineTo(x+dx*(1-t)**3,y+dy*(1-t)**3)
      }
      return path
    }
    const filaments=mk(1,1);
    for(const s of satellites)s.thread=tidalPath(s);
    function traceThreads(c,highlight){
      c.save();c.translate(centerX,centerY);
      if(portrait)c.rotate(PI/2);
      const k=fit*zoom;c.scale(k,k);
      c.globalCompositeOperation='lighter';
      for(const s of satellites){
        if(s.el.hidden||s.parent.el.hidden)continue;
        const parent=s.parent.id===focusId;
        if(highlight && !parent && s.id!==focusId)continue;
        c.strokeStyle=s.color;
        c.lineWidth=(highlight?(parent?.74:1.25):.46)/k;
        c.globalAlpha=highlight?(parent?.41:.92):.044+.068*s.light;
        c.stroke(s.thread)
      }
      c.restore()
    }
    function cacheThreads(){
      if(filaments.width!==canvas.width||filaments.height!==canvas.height){
        filaments.width=canvas.width;filaments.height=canvas.height
      }
      const c=filaments.getContext('2d');
      c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);
      traceThreads(c,false)
    }
    // Keep the point source sharp at any device pixel ratio. Cache only the glow.
    function halo(s){
      const key=s.color+'-'+s.tier;
      if(sprites.has(key))return sprites.get(key);
      const img=mk(96,96),c=img.getContext('2d');
      c.globalCompositeOperation='lighter';
      glow(c,48,48,48,s.color,.19);
      glow(c,48,48,15,s.color,.94);
      if(s.tier===2){
        for(let j=0;j<2;j++){
          const g=c.createLinearGradient(1,48,95,48);
          g.addColorStop(0,s.color+'00');g.addColorStop(.5,'#ffffffce');g.addColorStop(1,s.color+'00');
          c.fillStyle=g;c.fillRect(1,47,94,2);c.translate(96,0);c.rotate(PI/2)
        }
      }
      sprites.set(key,img);return img
    }
    function point(s){
      const scale=clamp((fit*zoom)**.24,.9,1.56);
      const luminous=s.hot||s.el.getAttribute('aria-pressed')==='true';
      const core=s.core*scale*(luminous?1.32:1);
      const side=(s.tier===2?32:s.tier===1?22:9.6+6.4*(s.core-.8)/.7)*scale;
      const x=(Math.floor(s.X*dpr)+.5)/dpr,y=(Math.floor(s.Y*dpr)+.5)/dpr;
      ctx.globalAlpha=s.dim*(luminous?1:s.light);
      ctx.drawImage(halo(s),x-side/2,y-side/2,side,side);
      ctx.fillStyle='#fbfeff';
      ctx.beginPath();ctx.arc(x,y,core*.5,0,TAU);ctx.fill()
    }
    function paint(){
     if(stage.hidden||!W)return;
     ctx.clearRect(0,0,W,H);ctx.globalCompositeOperation='lighter';
     ctx.fillStyle='#d7eeff';
     const k=fit*zoom;
     for(const p of sparks){
       const x=centerX+(portrait?-p.y:p.x)*k+parX*1.3,y=centerY+(portrait?p.x:p.y)*k+parY*1.3;
       ctx.globalAlpha=(.41+.4*sin(clock*p.v+p.phase))*(focusId?.4:1);ctx.fillRect(x,y,1.24,1.24)
     }
     ctx.globalAlpha=focusId?.4:1;
     ctx.drawImage(filaments,0,0,W,H);
     if(focusId)traceThreads(ctx,true);
     for(const e of edges){
       if(e.a.el.hidden||e.b.el.hidden)continue;
       if(e.type!==3||e.lit)drawEdge(e);
     }
     for(const s of stars){
       if(s.el.hidden||s.X< -150||s.X>W+150||s.Y< -150||s.Y>H+150)continue;
       if(!s.level)accretion(s);
       const active=focusId===s.id;
       if(s.satellite)point(s);
       else{
       const pulse=(s.arm===4?.054:.018)*sin(clock*(s.arm===4?2.25:1.2)+s.id);
       const side=230*scaleStar*(1+pulse)*(active?1.15:1);
       ctx.globalAlpha=s.dim;
       ctx.drawImage(sprite(s.color,s.level),s.X-side/2,s.Y-side/2,side,side);
       }
       if(active){
        ctx.lineWidth=1.05;ctx.strokeStyle=s.color;ctx.globalAlpha=.94;
        for(let j=0;j<4;j++){
         const a=clock*.12+j*PI/2;
         ctx.beginPath();ctx.arc(s.X,s.Y,radius(s)+10,a+.22,a+1.37);ctx.stroke()
        }
       }
     }
     ctx.globalAlpha=1
    }


    function focus(id=0){
     focusId=id;
     const selected=node(id),direct=new Set(selected?[selected,...selected.links]:[]);
     for(const s of stars){
       const bright=!selected||direct.has(s)||s.parent===selected||selected.parent===s;
       s.hot=!!selected&&bright;
       s.target=bright?1:(hovered?.18:.43);
       s.el.classList.toggle('hot',id===s.id);
       s.el.style.opacity=bright?1:(hovered?.24:.60);

     }
     for(const e of edges){
       e.lit=e.a.id===id||e.b.id===id;
       e.target=selected && !e.lit ? .085 : 1;
     }
     if(!stage.hidden&&W)placeLabels();
     transition=1;
     sky.style.opacity=hovered ? .64 : .98;
     if(reduce){updateDim(1);paint()}
    }
    function updateDim(rate){
     for(const s of stars)s.dim=mix(s.dim,s.target,rate);
     for(const e of edges){
       e.dim=mix(e.dim,e.target,rate);
       e.shine=mix(e.shine,e.lit?1:0,rate)
     }
    }
    const hud=one('.k-hud');
    function showTitle(s){
      if(!s||s.el.hidden||move||moving||stage.hidden){hud.hidden=true;return}
      const article=papers.get(paperId(s.id));
      hud.querySelector('small').textContent=s.el.dataset.note+' · '+article.dataset.subtopic;
      hud.querySelector('strong').textContent=article.querySelector('.k-title').textContent;
      hud.style.setProperty('--accent',s.color);hud.hidden=false;
      const w=hud.offsetWidth,h=hud.offsetHeight;
      hud.style.left=clamp(s.X-w/2,9,W-w-9)+'px';
      hud.style.top=(s.Y>h+33?s.Y-h-25:s.Y+28)+'px'
    }
    function hover(id) {
     hovered=id;
     showTitle(node(id));focus(id||pinned)
    }
    for (const s of stars) {
     s.el.onpointerenter=e=>{if(e.pointerType==='mouse'&&!touchPts.size&&!move)hover(s.id)};
     s.el.onpointerleave=()=>{if(hovered===s.id)hover(0)};
     s.el.onfocus=()=>{if(s.el.matches(':focus-visible'))hover(s.id)};
     s.el.onblur=()=>{if(hovered===s.id)hover(0)};
    }
    function local(e){
     const box=stage.getBoundingClientRect();
     return [e.clientX-box.left,e.clientY-box.top]
    }
    function fly(z,x,y){
     move={from:[zoom,panX,panY],to:[z,x,y],start:performance.now()};
     if(reduce){zoom=z;panX=x;panY=y;move=null;projectAll();paint()}
    }
    function zoomAt(z,x=W/2,y=H/2,ease=false){
     autoFrame=false;move=null;
     const target=clamp(z,allScale,4), ratio=target/zoom;
     const px=panX+(x-centerX)*(1-ratio),py=panY+(y-centerY)*(1-ratio);
     if(ease)fly(target,px,py);
     else{zoom=target;panX=px;panY=py;projectAll();paint()}
    }
    stage.addEventListener('wheel',e=>{
     if(!e.ctrlKey && ((zoom<=allScale && e.deltaY>0)||(zoom>=4 && e.deltaY<0)))return;
     e.preventDefault();
     hover(0);
     zoomAt(zoom*exp(-clamp(e.deltaY*(e.deltaMode?16:1),-150,150)*.00165),...local(e))
    },{passive:false});
    let startId=0,downX=0,downY=0;
    function gesture(){
     const [a,b]=touchPts.values();
     if(!b)return [...a,0];
     return [(a[0]+b[0])/2,(a[1]+b[1])/2,max(1,hypot(a[0]-b[0],a[1]-b[1]))]
    }
    stage.onpointerdown=e=>{
     if(e.button!==0)return;
     move=null;
     if(!touchPts.size){
       startId=number(e.target.closest('.k-node')?.dataset.id||'');downX=e.clientX;downY=e.clientY;moving=false
     }else moving=true;
     touchPts.set(e.pointerId,local(e));stage.setPointerCapture(e.pointerId)
    };
    stage.onpointermove=e=>{
     if(!touchPts.has(e.pointerId)){
       if(!reduce&&e.pointerType==='mouse'){const [x,y]=local(e);mx=(x/W-.5)*8;my=(y/H-.5)*7}
       return
     }
     if(!moving&&hypot(e.clientX-downX,e.clientY-downY)<4)return;
     moving=true;autoFrame=false;stage.classList.add('drag');
     if(hovered)hover(0)
     const [x,y,d]=gesture();touchPts.set(e.pointerId,local(e));
     const [u,v,l]=gesture(),z=d?clamp(zoom*l/d,allScale,4):zoom;
     panX+=u-x+(x-centerX)*(1-z/zoom);panY+=v-y+(y-centerY)*(1-z/zoom);zoom=z;
     projectAll();if(reduce)paint()
    };
    function release(e){
     if(!touchPts.delete(e.pointerId)||touchPts.size)return;
     stage.classList.remove('drag');
     if(!moving&&e.type==='pointerup'){
       if(startId)choose(paperId(startId),false);
       else{pinned=0;hover(0)}
     }
     moving=false
    }
    stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=release;
    function reset(){
     move=null;autoFrame=true;wide=false;zoom=1;panX=panY=pinned=hovered=0;
    }
    function home(){
      pinned=hovered=0;focus(0);wide=false;autoFrame=true;move=null;frameResults();projectAll();updateToggle();paint()
    }
    stage.addEventListener('dblclick',e=>{if(!e.target.closest('.k-node'))home()});
    stage.addEventListener('keydown',e=>{
     if(e.isComposing||e.metaKey||e.ctrlKey||e.altKey)return;
     if(e.key==='Escape'){pinned=0;hover(0)}
     if(e.key==='0')home();
     if(e.key==='+'||e.key==='=')zoomAt(zoom*1.25,W/2,H/2,true);
     if(e.key==='-')zoomAt(zoom/1.25,W/2,H/2,true)
    });
    function tick(now){
     const dt=min(.06,(now-prev)/1000);prev=now;
     if(!reduce)clock+=dt;
     if(move){
       const t=clamp((now-move.start)/410),ease=1-(1-t)**3;
       [zoom,panX,panY]=move.from.map((v,i)=>mix(v,move.to[i],ease));
       projectAll();if(t===1)move=null
     }else if(!reduce&&!moving&&(abs(mx-parX)>.08||abs(my-parY)>.08)){
       parX=mix(parX,mx,.055);parY=mix(parY,my,.055);backdrop()
     }
     if(transition>.002){const rate=1-exp(-dt*11);transition*=1-rate;updateDim(rate)}
     if(!reduce)for(const e of edges)e.phase=(e.phase+dt*(.098+.22*e.shine)*clamp(165/e.len,.6,1.4))%1;
     if(!reduce||move)paint();
     frame=requestAnimationFrame(tick)
    }
    function animate(){
     cancelAnimationFrame(frame);
     if(!document.hidden&&!stage.hidden)frame=requestAnimationFrame(tick)
    }
    function refresh(id,locate){
     hud.hidden=true;hovered=0;pinned=id?number(id):0;
     updateToggle();
     if(!stage.hidden){
       const target=node(pinned);
       if(!W||autoFrame)resize();
       if(target&&(locate||target.X<36||target.X>W-36||target.Y<34||target.Y>H-34)){
         autoFrame=false;wide=false;updateToggle();
         const z=max(zoom,1.14);
         fly(z,-target.wx*fit*z,-target.wy*fit*z)
       }
     }
     focus(pinned);
     animate()
    }
    new ResizeObserver(resize).observe(stage);
    document.addEventListener('visibilitychange',animate);
    document.fonts.ready.then(resize);
    makeDisk();
    return {refresh,reset,overview};
  }
})()
