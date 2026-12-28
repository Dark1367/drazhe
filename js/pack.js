'use strict';
// Укладка. Набор жемчужин всегда один и тот же, меняется только форма, в которую он ложится.
// Этот файл, pearls.js и shapes.js работают и на странице, и в отдельном потоке (forge.js).
const TAU=Math.PI*2,clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// камера с наклоном a и расстоянием D: un переводит точку экрана на стол, pr обратно
const camera=(a,D,k=1)=>{const c=Math.cos(a),s=Math.sin(a);return{a,k,un(x,y){x/=k;y/=k;const q=y*D/(c*D+y*s);return[x*(D-q*s)/D,q]},pr(x,y,z=0){const q=D/(D-y*s-z*c)*k;return[x*q,(y*c-z*s)*q,q]}}};

// Поле формы: для каждого узла сетки расстояние до края (внутри больше нуля) и номер зоны
class Field{
  constructor(x0,y0,x1,y1,step){this.x0=x0;this.y0=y0;this.step=step;this.nx=Math.ceil((x1-x0)/step)+1;this.ny=Math.ceil((y1-y0)/step)+1;
    this.d=new Float32Array(this.nx*this.ny).fill(-1e6);this.zone=new Uint8Array(this.nx*this.ny)}
  // форма формулой: f(x,y,k) возвращает расстояние
  by(f){for(let j=0,k=0;j<this.ny;j++)for(let i=0;i<this.nx;i++,k++)this.d[k]=f(this.x0+i*this.step,this.y0+j*this.step,k);return this}
  // форма рисунком: draw(ctx) рисует в координатах сцены
  draw(draw){const c=Field.cv||(Field.cv=typeof document==='undefined'?new OffscreenCanvas(8,8):document.createElement('canvas'));c.width=this.nx;c.height=this.ny;const g=c.getContext('2d',{willReadFrequently:true}),s=1/this.step;
    g.setTransform(s,0,0,s,-this.x0*s,-this.y0*s);g.fillStyle=g.strokeStyle='#000';draw(g);
    const a=g.getImageData(0,0,this.nx,this.ny).data,n=this.nx*this.ny,f=new Float64Array(n);for(let k=0;k<n;k++)f[k]=a[k*4+3]>127?1e12:0;
    edt(f,this.nx,this.ny);for(let k=0;k<n;k++)this.d[k]=f[k]>0?(Math.sqrt(f[k])-.5)*this.step:-1e6;return this}
  area(){let n=0;for(const v of this.d)if(v>0)n++;return n*this.step*this.step}
}
// точное расстояние до фона за два прохода (Felzenszwalb, Huttenlocher)
function edt(f,w,h){const m=Math.max(w,h),v=new Int32Array(m),z=new Float64Array(m+1),g=new Float64Array(m);
  const pass=(o,st,n)=>{let k=0;v[0]=0;z[0]=-1e20;z[1]=1e20;for(let q=0;q<n;q++)g[q]=f[o+q*st];
    for(let q=1;q<n;q++){let s;do{const p=v[k];s=(g[q]+q*q-g[p]-p*p)/(2*q-2*p)}while(s<=z[k]&&--k>-1);k++;v[k]=q;z[k]=s;z[k+1]=1e20}
    k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;const p=v[k];f[o+q*st]=(q-p)*(q-p)+g[p]}};
  for(let x=0;x<w;x++)pass(x,w,h);for(let y=0;y<h;y++)pass(y*w,1,w)}

// Кладёт жемчужины order (от крупных к мелким) в поле. Каждая ищет самое тесное место, где ещё помещается.
// Шары лежат на столе, поэтому между центрами 2*sqrt(r1*r2), мелкие подкатываются под крупные. free хранит радиус, который ещё влезет
function pack(F,R,order,out,rand,{edge=.88,gap=.25,tries=70,stop=1e9,loose=10}={}){
  const {nx,ny,d,step,x0,y0}=F,n=nx*ny,free=new Float32Array(n).fill(1e3),jx=new Float32Array(n),jy=new Float32Array(n),rest=[],done=[];
  if(!order.length)return{done,rest};
  const rmax=R[order[0]],rmin=R[order[order.length-1]],list=new Int32Array(n);let len=0;
  for(let k=0;k<n;k++)if(d[k]>rmin*edge){list[len++]=k;jx[k]=x0+k%nx*step+(rand()-.5)*step*.9;jy[k]=y0+(k/nx|0)*step+(rand()-.5)*step*.9}
  let top=1e9,miss=0,c=0;
  for(const i of order){const r=R[i];if(!len||r>top||done.length>=stop){rest.push(i);continue}
    let b=-1,bg=1e9;const T=r>rmax*.70?loose:tries;
    for(let t=0;t<T*(b<0?3:1);t++){const k=list[rand()*len|0],g=Math.min(d[k]/edge,free[k])-r;if(g>=0&&g<bg){bg=g;b=k;if(g<step*.12)break}}
    if(b<0){rest.push(i);if(++miss>7){miss=0;top=0;for(let q=0;q<len;q++){const k=list[q],v=Math.min(free[k],d[k]/edge);if(v>top)top=v}}continue}
    const x=jx[b],y=jy[b];out.x[i]=x;out.y[i]=y;out.z[i]=r;out.zone[i]=F.zone[b];out.kind[i]=0;done.push(i);
    const m=2*Math.sqrt(r*r)+gap+step,i0=Math.max(0,Math.floor((x-m-x0)/step)),i1=Math.min(nx-1,Math.ceil((x+m-x0)/step)),j0=Math.max(0,Math.floor((y-m-y0)/step)),j1=Math.min(ny-1,Math.ceil((y+m-y0)/step));
    for(let j=j0;j<=j1;j++)for(let q=i0,k=j*nx+i0;q<=i1;q++,k++){const u=jx[k]-x,v=jy[k]-y,l=Math.max(0,Math.sqrt(u*u+v*v)-gap),f=l*l/(4*r);if(f<free[k])free[k]=f}
    if(++c%60===0){let w=0;for(let q=0;q<len;q++){const k=list[q];if(free[k]>=rmin)list[w++]=k}len=w}}
  return{done,rest}}

// Соседи по квадратам. Одна сетка на всех, память не выделяется каждый кадр
class Grid{
  constructor(n){this.next=new Int32Array(n);this.head=new Int32Array(0)}
  // клетка c, прямоугольник, за которым всё сваливается в крайние клетки
  open(c,x0,y0,x1,y1){this.c=1/c;this.x0=x0;this.y0=y0;this.nx=Math.max(1,Math.ceil((x1-x0)/c));this.ny=Math.max(1,Math.ceil((y1-y0)/c));const n=this.nx*this.ny;if(this.head.length<n)this.head=new Int32Array(n);this.head.fill(-1,0,n);return this}
  cx(x){const i=(x-this.x0)*this.c|0;return i<0?0:i>=this.nx?this.nx-1:i}
  cy(y){const j=(y-this.y0)*this.c|0;return j<0?0:j>=this.ny?this.ny-1:j}
  add(i,x,y){const k=this.cy(y)*this.nx+this.cx(x);this.next[i]=this.head[k];this.head[k]=i}
}
// Второй слой: жемчужина скатывается в ближайшую ямку между нижними
function pile(F,R,done,ids,out,rand,g,{depth=7,high=2.6}={}){
  if(!done.length)return ids;const {nx,step,x0,y0,d}=F,X=out.x,Y=out.y,Z=out.z,inside=[],rest=[],c=R[done[0]]*2+1,top=R[done[0]]*high;g.open(c,x0-c,y0-c,x0+nx*step+c,y0+F.ny*step+c);for(const i of done)g.add(i,X[i],Y[i]);
  for(let k=0;k<d.length;k++)if(d[k]>depth)inside.push(k);if(!inside.length)return ids;const head=g.head,next=g.next;
  const sup=(x,y,r)=>{let h=r;const a=g.cx(x),b=g.cy(y),a0=a>0?a-1:0,a1=a<g.nx-1?a+1:a,b0=b>0?b-1:0,b1=b<g.ny-1?b+1:b;for(let j=b0;j<=b1;j++)for(let i=a0;i<=a1;i++)for(let k=head[j*g.nx+i];k>=0;k=next[k]){const u=X[k]-x,v=Y[k]-y,m=R[k]+r,q=m*m-u*u-v*v;if(q>0){const z=Z[k]+Math.sqrt(q);if(z>h)h=z}}return h};
  for(const i of ids){const r=R[i];let ok=false;
    for(let t=0;t<3&&!ok;t++){const k=inside[rand()*inside.length|0];let x=x0+k%nx*step,y=y0+(k/nx|0)*step,h=sup(x,y,r),s=r*.55;
      for(let n=0;n<22&&s>.14;n++){let bx=x,by=y,bh=h;for(let a=0;a<6;a++){const e=a*TAU/6+n,p=x+Math.cos(e)*s,q=y+Math.sin(e)*s,H=sup(p,q,r);if(H<bh-1e-3){bx=p;by=q;bh=H}}if(bh===h)s*=.5;x=bx;y=by;h=bh}
      if(h>r+.4&&h<top){X[i]=x;Y[i]=y;Z[i]=h;out.kind[i]=1;out.zone[i]=F.zone[k];g.add(i,x,y);ok=true}}
    if(!ok)rest.push(i)}
  return rest}
