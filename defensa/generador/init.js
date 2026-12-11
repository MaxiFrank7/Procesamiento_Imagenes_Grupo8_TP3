
/* ---------- estado compartido: qué video se está mirando ---------- */
let vid='ruta_1'; const REFRESH=[]; const V=()=>D.videos[vid];
function setVid(v){vid=v;$$('[data-vid] button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));REFRESH.forEach(f=>f())}
$$('[data-vid]').forEach(c=>{c.innerHTML='<span class="lbl">video</span>'+['ruta_1','ruta_2'].map(v=>`<button class="b${v===vid?' on':''}" data-v="${v}">${v}</button>`).join('');
  c.onclick=e=>{const b=e.target.closest('button');if(b)setVid(b.dataset.v)}});
const fmt=(x,d=1)=>Number(x).toFixed(d);
function botones(cont,items,activo,fn){ // items: [[valor,etiqueta]]
  cont.innerHTML='';items.forEach(([v,t])=>{const b=document.createElement('button');b.className='b'+(v===activo?' on':'');b.textContent=t;b.dataset.v=v;
    b.onclick=()=>{[...cont.children].forEach(x=>x.classList.toggle('on',x===b));fn(v)};cont.appendChild(b)});
}
function capas(cont,items,fn){ // items: [[clave,etiqueta,activa]]
  cont.innerHTML='';items.forEach(([k,t,on])=>{const l=document.createElement('label');l.innerHTML=`<input type="checkbox" ${on?'checked':''}> ${t}`;
    l.querySelector('input').onchange=e=>fn(k,e.target.checked);cont.appendChild(l)});
}
const COLS={izq:'#4ade80',der:'#f87171',desc:'#facc15',azul:'#3b82f6'};
const stat=(v,l,cl='')=>`<div class="e"><div class="v ${cl}">${v}</div><div class="l">${l}</div></div>`;

/* ---------- imágenes estáticas ---------- */
$('#portadaFondo').style.backgroundImage=`url(${D.videos.ruta_1.etapas.res})`;
$('#consigna1').src=D.videos.ruta_1.etapas.orig; $('#consigna2').src=D.videos.ruta_2.etapas.orig;
$$('.paso[data-ir]').forEach(p=>p.onclick=()=>ir(slides.findIndex(s=>s.dataset.id===p.dataset.ir)));
$$('pre.code').forEach(p=>{
  const ini=+p.dataset.ini||0;
  p.innerHTML=p.innerHTML.split('\n').map((l,k)=>{
    const j=l.search(/(^|\s)#/), cod=j<0?l:l.slice(0,j), com=j<0?'':l.slice(j);
    let h=cod.replace(/(?<![\w.])(\d+(?:\.\d+)?)(?![\w])/g,'\u0001$1\u0002').replace(/("[^"]*"|'[^']*')/g,'<span class="s">$1</span>')
      .replace(/\u0001/g,'<span class="n">').replace(/\u0002/g,'</span>');
    if(com)h+='<span class="c">'+com+'</span>';
    return ini?`<span class="ln">${String(k+1).padStart(2,' ')}  </span>${h}`:h}).join('\n');
});

const INIT={};

/* ======================= 4. etapas ======================= */
INIT.etapas=()=>{
  const claves=['orig','blur','canny','mask','roi','hough','res'];
  const nombres=['Original','Gris + Gaussiano 5×5','Canny 50 / 150','Máscara de la ROI','Bordes dentro de la ROI','Segmentos de Hough','Resultado'];
  const refs=['problema.py:70','problema.py:72-73','problema.py:74','problema.py:61-63','problema.py:77','problema.py:80, 82-99','problema.py:102-111'];
  const texto=()=>{const c=V().etapas.cuentas;return [
    `Frame 100 de ${vid}, de 960×540 px.`,
    'Pasa a un solo canal y se suaviza. Así la textura del asfalto no se marca como borde.',
    `Canny deja <b class="mono">${c.canny}</b> píxeles de borde. Hay bordes de autos, guardarraíl, carteles y carriles vecinos.`,
    `El trapecio ocupa el <b class="mono">${c.roi_pct} %</b> del frame (${c.roi_px} píxeles).`,
    `Quedan <b class="mono">${c.bordes_roi}</b> de los ${c.canny} píxeles de borde, casi todos de las dos líneas.`,
    `Hough encontró <b class="mono">${c.izq+c.der+c.desc}</b> segmentos: ${c.izq} a la izquierda (verde), ${c.der} a la derecha (rojo) y ${c.desc} descartados.`,
    'Una recta azul por lado, desde el borde inferior hasta la fila 340.'];};
  let k=1;
  const lista=$('#etapasLista');
  nombres.forEach((n,i)=>{const b=document.createElement('button');b.innerHTML=`<span class="n">${String(i+1).padStart(2,'0')}</span>${n}`;b.onclick=()=>ver(i);lista.appendChild(b)});
  function mover(f){$('#compDespues').style.clipPath=`inset(0 0 0 ${f*100}%)`;$('#compManija').style.left=f*100+'%'}
  function ver(i){k=Math.max(0,Math.min(6,i));const E=V().etapas,a=Math.max(0,k-1);
    $('#compAntes').src=E[claves[a]];$('#compDespues').src=E[claves[k]];
    $('#compEtA').textContent=k?nombres[a]:'';$('#compEtD').textContent=nombres[k];
    $('#etapaTexto').innerHTML=texto()[k];$('#etapaRef').innerHTML='<b>'+refs[k]+'</b>';
    $$('#etapasLista button').forEach((b,j)=>b.classList.toggle('on',j===k));mover(k?.5:0)}
  const comp=$('#comp');let arr=false;
  const mv=e=>{const r=comp.getBoundingClientRect();mover(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)))};
  comp.onpointerdown=e=>{arr=true;comp.setPointerCapture(e.pointerId);mv(e)};comp.onpointermove=e=>arr&&mv(e);comp.onpointerup=()=>arr=false;
  teclaLocal.etapas=d=>ver(k+d); REFRESH.push(()=>ver(k)); ver(1);
};

/* ======================= 5. ROI sí / ROI no ======================= */
INIT.roiVar=()=>{
  let va='despues',fr='f100';
  const nom={sin:'Sin ROI',antes:'Máscara antes de Canny',despues:'Máscara después de Canny (la del TP)'};
  const tx={
    sin:(r)=>`Hough recibe todos los bordes de la escena. Las dos líneas aparecen en el <b>${r.pct.sin} %</b> de los frames y la recta salta ${r.saltos.sin} veces.`,
    antes:(r)=>`El contorno del trapecio queda como un borde más. Aparecen las dos líneas en el ${r.pct.antes} % de los frames, pero la recta salta <b>${r.saltos.antes}</b> veces.`,
    despues:(r)=>`Los bordes ya están calculados cuando se aplica la máscara, así que el contorno del trapecio no cuenta. <b>${r.pct.despues} %</b> de los frames y <b>${r.saltos.despues}</b> saltos.`};
  botones($('#roiTabs'),Object.entries(nom),va,v=>{va=v;pintar()});
  function pintar(){
    const R=V().roi,F=R.frames[fr][va];
    botones($('#roiFrames'),[['f100','Frame 100'],['peor',`Frame de mayor desvío (${R.frames.peor.k})`]],fr,v=>{fr=v;pintar()});
    $('#roiBordes').src=F.bordes;$('#roiRes').src=F.res;
    $('#roiStats').innerHTML=stat(R.pct[va]+' %','frames con las dos líneas',R.pct[va]>=100?'ok':'bad')+stat(R.saltos[va],'saltos de más de 25 px',R.saltos[va]?'bad':'ok')
      +stat(F.desv==null?'sin recta':F.desv+' px','desvío contra la línea correcta, en este frame',F.desv==null||F.desv>25?'bad':'ok');
    $('#roiTexto').innerHTML=tx[va](R);
    $$('#roiTabs button').forEach(b=>b.classList.toggle('on',b.dataset.v===va));
  }
  REFRESH.push(pintar); pintar();
};

/* ======================= 6. el trapecio ======================= */
INIT.roi=()=>{
  const s=$('#roiSvg'),st={tr:true,pie:true,rec:false,fuga:false};
  capas($('#roiCapas'),[['tr','Trapecio',true],['pie','Medidas al pie',true],['rec','Rectas finales',false],['fuga','Punto de fuga',false]],(k,on)=>{st[k]=on;dibujar()});
  function dibujar(){
    const o=V(),r=o.seg100.rectas;$('#roiImg').src=o.etapas.orig;s.innerHTML='';
    if(st.tr){el('polygon',{points:'60,540 430,330 540,330 930,540',fill:'rgba(184,161,255,.16)',stroke:'#b8a1ff','stroke-width':4},s);
      [[60,540,'(60, 540)',14,-30,'start'],[430,330,'(430, 330)',-14,-14,'end'],[540,330,'(540, 330)',14,-14,'start'],[930,540,'(930, 540)',-14,-30,'end']].forEach(([x,y,t,dx,dy,an])=>{
        el('circle',{cx:x,cy:y,r:7,fill:'#b8a1ff'},s);txt(s,x+dx,y+dy,t,{fill:'#b8a1ff','font-size':24,class:'mono','text-anchor':an,style:'paint-order:stroke;stroke:#000;stroke-width:5px'})})}
    if(st.pie){[[110,210,'#4ade80'],[810,920,'#f87171']].forEach(([a,b,c])=>{el('line',{x1:a,x2:b,y1:526,y2:526,stroke:c,'stroke-width':12},s)})}
    if(st.rec)r.forEach(q=>q&&el('line',{x1:q[2],y1:540,x2:q[3],y2:340,stroke:COLS.azul,'stroke-width':8,'stroke-linecap':'round'},s));
    if(st.fuga&&r[0]&&r[1]){const x=(r[1][1]-r[0][1])/(r[0][0]-r[1][0]),y=r[0][0]*x+r[0][1];
      r.forEach(q=>el('line',{x1:q[2],y1:540,x2:x,y2:y,stroke:'#fff','stroke-width':2,'stroke-dasharray':'8 8'},s));
      el('circle',{cx:x,cy:y,r:9,fill:'#fff'},s);txt(s,x+16,y+6,`fila ${Math.round(y)} en este frame`,{fill:'#fff','font-size':24,class:'mono'})}
    $('#roiFuga').textContent=Math.round(o.fuga_y_mediana);
  }
  REFRESH.push(dibujar);dibujar();
};

/* ======================= 7. Hough ======================= */
INIT.hough=()=>{
  const s=$('#houghSvg');
  function dibujar(){
    const o=V(),g=o.seg100;$('#houghImg').src=o.etapas.orig;s.innerHTML='';
    el('polygon',{points:'60,540 430,330 540,330 930,540',fill:'none',stroke:'#b8a1ff','stroke-width':2,'stroke-dasharray':'10 8',opacity:.6},s);
    const lados=[['izq',g.izq,'izquierda'],['der',g.der,'derecha'],['desc',g.desc,'descartado']];
    lados.forEach(([k,L,nom])=>L.forEach((q,i)=>{
      const [x1,y1,x2,y2]=q.slice(3);
      el('line',{x1,y1,x2,y2,stroke:COLS[k],'stroke-width':5,'stroke-linecap':'round'},s);
      const h=el('line',{x1,y1,x2,y2,stroke:'transparent','stroke-width':28},s);h.style.cursor='pointer';
      h.onmouseenter=()=>{$('#hInfo').innerHTML=`<b style="color:${COLS[k]}">${nom} ${i+1}</b> · m = ${q[0]} · b = ${q[1]} · L = ${q[2]} px · (${x1},${y1}) a (${x2},${y2})`};
    }));
    $('#hIzq').textContent=`${g.izq.length} a la izquierda`;$('#hDer').textContent=`${g.der.length} a la derecha`;$('#hDesc').textContent=`${g.desc.length} descartados`;
  }
  REFRESH.push(dibujar);dibujar();
};

/* ======================= 8. pendientes ======================= */
INIT.pendiente=()=>{
  const s=$('#histo');
  function dibujar(){
    const o=V(),P=o.pend,b=P.bins,c=P.cuentas,x0=70,x1=1030,y0=30,y1=470,mx=Math.max(...c)*1.08;
    const X=v=>x0+(v+2.5)/5*(x1-x0),Y=v=>y1-v/mx*(y1-y0);s.innerHTML='';
    el('rect',{x:X(-2),y:y0,width:X(-.4)-X(-2),height:y1-y0,fill:COLS.izq,opacity:.12},s);
    el('rect',{x:X(.4),y:y0,width:X(2)-X(.4),height:y1-y0,fill:COLS.der,opacity:.12},s);
    txt(s,X(-1.2),y0+30,'izquierda',{'text-anchor':'middle','font-size':26,fill:COLS.izq});txt(s,X(1.2),y0+30,'derecha',{'text-anchor':'middle','font-size':26,fill:COLS.der});
    c.forEach((v,i)=>{const m=(b[i]+b[i+1])/2;if(m<-2.5||m>2.5)return;const col=m<-.4&&m>-2?COLS.izq:m>.4&&m<2?COLS.der:'#6b717b';
      el('rect',{x:X(b[i])+1,y:Y(v),width:X(b[i+1])-X(b[i])-2,height:y1-Y(v),fill:col,opacity:.9},s)});
    el('line',{x1:x0,x2:x1,y1:y1,y2:y1,class:'eje'},s);
    for(let v=-2;v<=2;v++){el('line',{x1:X(v),x2:X(v),y1:y1,y2:y1+10,class:'eje'},s);txt(s,X(v),y1+42,v,{'text-anchor':'middle','font-size':24,class:'mono'})}
    [-2,-.4,.4,2].forEach(v=>{el('line',{x1:X(v),x2:X(v),y1:y0,y2:y1,stroke:'#fff','stroke-dasharray':'6 6',opacity:.5},s)});
    txt(s,(x0+x1)/2,y1+82,'pendiente m del segmento (y crece hacia abajo)',{'text-anchor':'middle','font-size':24});
    txt(s,x0-12,y0+8,'cant.',{'text-anchor':'end','font-size':22});
    $('#histoPie').textContent=`${P.total} segmentos de los ${o.n} frames (sin los verticales)`;
    $('#histoCifras').innerHTML=`Mediana izquierda <b class="mono">${P.izq_med}</b> · derecha <b class="mono">${P.der_med}</b><br>Descartados por el filtro: <b class="mono">${o.desc_total}</b> en todo el video`;
  }
  REFRESH.push(dibujar);dibujar();
};

/* ======================= 9. promedio pesado ======================= */
INIT.promedio=()=>{
  let lado='izq',inc={izq:[],der:[]};const s=$('#promSvg');
  botones($('#promLado'),[['izq','Línea izquierda'],['der','Línea derecha']],lado,v=>{lado=v;pintar()});
  function reinicio(){const g=V().seg100;inc={izq:g.izq.map(()=>true),der:g.der.map(()=>true)}}
  function calc(L,pesado){let sw=0,sm=0,sb=0;L.forEach(q=>{const w=pesado?q[2]:1;sw+=w;sm+=q[0]*w;sb+=q[1]*w});
    if(!sw)return null;const m=sm/sw,b=sb/sw;return {m,b,xi:Math.trunc((540-b)/m),xs:Math.trunc((340-b)/m)}}
  const linea=r=>r?`m = ${fmt(r.m,4)}<br>b = ${fmt(r.b,1)}<br>x(540) = ${r.xi}<br>x(340) = ${r.xs}`:'sin segmentos: no se dibuja';
  function pintar(){
    const g=V().seg100,L=g[lado],act=L.filter((_,i)=>inc[lado][i]);
    $('#promImg').src=V().etapas.orig;
    $('#promTabla').innerHTML='<tr><th></th><th>#</th><th>m</th><th>b</th><th>L (px)</th></tr>'+L.map((q,i)=>`<tr><td><input type="checkbox" data-i="${i}" ${inc[lado][i]?'checked':''}></td><td class="m">${i+1}</td><td class="m">${q[0]}</td><td class="m">${q[1]}</td><td class="m">${q[2]}</td></tr>`).join('');
    $$('#promTabla input').forEach(c=>c.onchange=()=>{inc[lado][+c.dataset.i]=c.checked;pintar()});
    const P=calc(act,true),S=calc(act,false);
    $('#promP').innerHTML=linea(P);$('#promS').innerHTML=linea(S);
    s.innerHTML='';
    L.forEach((q,i)=>el('line',{x1:q[3],y1:q[4],x2:q[5],y2:q[6],stroke:COLS[lado],'stroke-width':inc[lado][i]?6:3,opacity:inc[lado][i]?1:.3,'stroke-linecap':'round'},s));
    if(S)el('line',{x1:S.xi,y1:540,x2:S.xs,y2:340,stroke:'#fff','stroke-width':3,'stroke-dasharray':'12 10'},s);
    if(P)el('line',{x1:P.xi,y1:540,x2:P.xs,y2:340,stroke:COLS.azul,'stroke-width':8,'stroke-linecap':'round',opacity:.9},s);
  }
  REFRESH.push(()=>{reinicio();pintar()});reinicio();pintar();
};

/* ======================= 10. simple vs pesado ======================= */
INIT.saltos=()=>{
  let met='ambos',lado='izq';const s=$('#salGraf');
  botones($('#salMetodo'),[['ambos','Ambos'],['simple','Simple'],['pesado','Pesado']],met,v=>{met=v;pintar()});
  function pintar(){
    const o=V(),n=o.n,x0=90,x1=1670,y0=20,y1=450,A={simple:o.prom.simple[lado],pesado:o.prom.pesado[lado]};
    const todo=[...A.simple,...A.pesado].filter(v=>v!=null),lo=Math.min(...todo)-15,hi=Math.max(...todo)+15;
    const X=i=>x0+i/(n-1)*(x1-x0),Y=v=>y1-(v-lo)/(hi-lo)*(y1-y0);s.innerHTML='';
    el('line',{x1:x0,x2:x1,y1:y1,y2:y1,class:'eje'},s);el('line',{x1:x0,x2:x0,y1:y0,y2:y1,class:'eje'},s);
    for(let t=0;t<=4;t++){const v=lo+(hi-lo)*t/4;el('line',{x1:x0,x2:x1,y1:Y(v),y2:Y(v),stroke:'#222831'},s);txt(s,x0-10,Y(v)+7,Math.round(v),{'text-anchor':'end','font-size':22,class:'mono'})}
    for(let i=0;i<=n;i+=Math.round(n/8/10)*10||10)if(i<n){txt(s,X(i),y1+34,i,{'text-anchor':'middle','font-size':22,class:'mono'})}
    txt(s,(x0+x1)/2,y1+68,'frame',{'text-anchor':'middle','font-size':22});
    const traza=(arr,col,w)=>{const pts=arr.map((v,i)=>v==null?null:`${X(i)},${Y(v)}`).filter(Boolean).join(' ');el('polyline',{points:pts,fill:'none',stroke:col,'stroke-width':w,'stroke-linejoin':'round'},s)};
    if(met!=='pesado')traza(A.simple,'#f87171',3);
    if(met!=='simple')traza(A.pesado,COLS.azul,4);
    if(met!=='pesado')A.simple.forEach((v,i)=>{if(i&&v!=null&&A.simple[i-1]!=null&&Math.abs(v-A.simple[i-1])>25)el('circle',{cx:X(i),cy:Y(v),r:9,fill:'none',stroke:'#facc15','stroke-width':3},s)});
    txt(s,x0+14,y0+26,`columna donde la recta ${lado==='izq'?'izquierda':'derecha'} corta el borde inferior (px)`,{'font-size':22,fill:'#99a0a9'});
    const S=o.prom.simple.saltos,P=o.prom.pesado.saltos;
    $('#salStats').innerHTML=stat(S,'saltos con promedio simple',S?'bad':'ok')+stat(P,'saltos con promedio pesado',P?'bad':'ok');
    $('#salTexto').innerHTML=`Círculos amarillos: cambios de más de 25 px entre dos frames seguidos en la línea ${lado==='izq'?'izquierda':'derecha'}. El número de saltos de arriba cuenta las dos líneas, tanto al pie como en la fila 340.`;
  }
  const b=document.createElement('div');b.className='tabs';b.id='salLado';$('#salMetodo').parentNode.appendChild(b);
  botones(b,[['izq','Línea izq.'],['der','Línea der.']],lado,v=>{lado=v;pintar()});
  REFRESH.push(pintar);pintar();
};

/* ======================= 11. explorador ======================= */
INIT.explorador=()=>{
  let th=50,ml=40,gap=100,fi=0;const cv=$('#exCanvas'),cx=cv.getContext('2d'),cache={};
  const THS=[20,30,50],MLS=[20,30,40],GAPS=[10,20,50,100,150];
  const sel=(id,vals,get,set)=>botones($(id),vals.map(v=>[v,String(v)]),get(),v=>{set(+v);pintar()});
  sel('#exTh',THS,()=>th,v=>th=v);sel('#exMl',MLS,()=>ml,v=>ml=v);sel('#exGap',GAPS,()=>gap,v=>gap=v);
  const celda=()=>V().expl.celdas[`${th}-${ml}-${gap}`];
  async function imagen(i){const k=vid+i;return cache[k]||(cache[k]=await cargar(V().expl.img[i]))}
  async function pintar(){
    const o=V(),c=celda();
    botones($('#exFrames'),o.expl.rep.map((k,i)=>[i,'Frame '+k]),fi,v=>{fi=+v;pintar()});
    const f=c.f[fi],im=await imagen(fi),sc=640/960;
    cx.drawImage(im,0,0,640,360);
    const seg=(L,col)=>{cx.strokeStyle=col;cx.lineWidth=3;L.forEach(q=>{cx.beginPath();cx.moveTo(q[0]*sc,q[1]*sc);cx.lineTo(q[2]*sc,q[3]*sc);cx.stroke()})};
    seg(f.desc,COLS.desc);seg(f.izq,COLS.izq);seg(f.der,COLS.der);
    cx.strokeStyle=COLS.azul;cx.lineWidth=5;cx.lineCap='round';f.r.forEach(r=>{if(r){cx.beginPath();cx.moveTo(r[0]*sc,540*sc);cx.lineTo(r[1]*sc,340*sc);cx.stroke()}});
    const ok=f.r[0]&&f.r[1];
    $('#exSeg').innerHTML=`Frame ${o.expl.rep[fi]}: <b style="color:${COLS.izq}">${f.izq.length} izq.</b> · <b style="color:${COLS.der}">${f.der.length} der.</b> · ${ok?'<b class="ok">dibuja las dos líneas</b>':'<b class="bad">falta una línea</b>'}`;
    $('#exStats').innerHTML=stat(c.pct+' %','frames con las dos líneas',c.pct>=100?'ok':'bad')+stat(c.saltos,'saltos de más de 25 px',c.saltos?'amb':'ok');
    let h='<tr><th></th>'+GAPS.map(g=>`<th>gap ${g}</th>`).join('')+'</tr>';
    MLS.forEach(m=>{h+=`<tr><th>min ${m}</th>`+GAPS.map(g=>{const p=o.expl.celdas[`${th}-${m}-${g}`].pct,t=Math.max(0,Math.min(1,(p-70)/30));
      return `<td data-m="${m}" data-g="${g}" class="${m===ml&&g===gap?'sel':''}" style="background:hsl(${Math.round(t*125)},65%,${52}%)">${p>=100?'100':fmt(p)}</td>`}).join('')+'</tr>'});
    $('#exCalor').innerHTML=h;
    $$('#exCalor td').forEach(td=>td.onclick=()=>{ml=+td.dataset.m;gap=+td.dataset.g;$$('#exMl button').forEach(b=>b.classList.toggle('on',+b.dataset.v===ml));$$('#exGap button').forEach(b=>b.classList.toggle('on',+b.dataset.v===gap));pintar()});
  }
  REFRESH.push(()=>{fi=0;pintar()});pintar();
};

/* ======================= 12. recorrido ======================= */
INIT.recorrido=()=>{
  const cv=$('#recCanvas'),cx=cv.getContext('2d'),sl=$('#recSlider');let idx=0,st={seg:true,rec:true,roi:false,fuga:false},imgs=[],timer=null;
  capas($('#recCapas'),[['seg','Segmentos de Hough',true],['rec','Rectas azules',true],['roi','ROI',false],['fuga','Punto de fuga',false]],(k,on)=>{st[k]=on;dibujar()});
  async function cargarImgs(){imgs=await Promise.all(V().scrub.img.map(cargar));sl.max=imgs.length-1;idx=Math.min(idx,imgs.length-1);sl.value=idx;dibujar()}
  function dibujar(){
    const o=V(),S=o.scrub,im=imgs[idx];if(!im)return;cx.drawImage(im,0,0,960,540);
    if(st.roi){cx.strokeStyle='#b8a1ff';cx.lineWidth=3;cx.setLineDash([10,8]);cx.beginPath();cx.moveTo(60,540);cx.lineTo(430,330);cx.lineTo(540,330);cx.lineTo(930,540);cx.closePath();cx.stroke();cx.setLineDash([])}
    cx.lineCap='round';
    if(st.seg){cx.lineWidth=3;[['izq',COLS.izq],['der',COLS.der]].forEach(([k,col])=>{cx.strokeStyle=col;S[k][idx].forEach(q=>{cx.beginPath();cx.moveTo(q[0],q[1]);cx.lineTo(q[2],q[3]);cx.stroke()})})}
    const r=S.rect[idx];
    if(st.rec){cx.strokeStyle=COLS.azul;cx.lineWidth=8;r.forEach(q=>{if(q){cx.beginPath();cx.moveTo(q[0],540);cx.lineTo(q[1],340);cx.stroke()}})}
    if(st.fuga&&r[0]&&r[1]){ // cruce de las dos rectas
      const m=q=>(340-540)/(q[1]-q[0]),mi=m(r[0]),md=m(r[1]),bi=540-mi*r[0][0],bd=540-md*r[1][0],x=(bd-bi)/(mi-md),y=mi*x+bi;
      cx.strokeStyle='#fff';cx.lineWidth=2;cx.setLineDash([8,8]);r.forEach(q=>{cx.beginPath();cx.moveTo(q[0],540);cx.lineTo(x,y);cx.stroke()});cx.setLineDash([]);
      cx.fillStyle='#fff';cx.beginPath();cx.arc(x,y,8,0,7);cx.fill()}
    const k=S.k[idx];$('#recNum').textContent=`frame ${k} de ${o.n-1}`;
    const ok=r[0]&&r[1];
    $('#recFicha').innerHTML=`<div class="fila"><span>Segmentos izq. / der.</span><span>${S.izq[idx].length} / ${S.der[idx].length}</span></div>
      <div class="fila"><span>Columna al pie, izquierda</span><span>${r[0]?r[0][0]:'sin recta'}</span></div>
      <div class="fila"><span>Columna al pie, derecha</span><span>${r[1]?r[1][0]:'sin recta'}</span></div>
      <div class="fila"><span>Ancho del carril al pie</span><span>${ok?(r[1][0]-r[0][0])+' px':'-'}</span></div>
      <div class="fila"><span>Tiempo en el video</span><span>${(k/o.fps).toFixed(2)} s</span></div>`;
  }
  sl.oninput=()=>{idx=+sl.value;dibujar()};
  $('#recPlay').onclick=()=>{if(timer){clearInterval(timer);timer=null;$('#recPlay').textContent='▶ Reproducir';return}
    $('#recPlay').textContent='❚❚ Pausa';timer=setInterval(()=>{idx=(idx+1)%imgs.length;sl.value=idx;dibujar()},200)};
  teclaLocal.recorrido=d=>{idx=Math.max(0,Math.min(imgs.length-1,idx+d));sl.value=idx;dibujar()};
  REFRESH.push(()=>{idx=0;cargarImgs()});cargarImgs();
};

/* ======================= 13. videos ======================= */
INIT.videos=()=>{
  ['1','2'].forEach(n=>{const v=$('#vid'+n);v.src=`video_web/ruta_${n}_resultado_web.mp4`;
    v.addEventListener('error',()=>{$('#vidAviso').innerHTML='No se pudo cargar <span class="mono">video_web/ruta_'+n+'_resultado_web.mp4</span>. Abrí este HTML desde la carpeta <span class="mono">defensa</span>, o abrí los mp4 de la raíz del repositorio con el reproductor del sistema.'},{once:true})});
};

/* ======================= 14. resultados ======================= */
INIT.resultados=()=>{
  const r=D.videos,f=n=>`${n} (100.0 %)`;
  $('#resTabla').innerHTML='<tr><th>Video</th><th>Frames</th><th>Con las dos líneas</th><th>Saltos &gt; 25 px</th></tr>'+
    ['ruta_1','ruta_2'].map(v=>`<tr><td class="m">${v}.mp4</td><td class="m">${r[v].n} de ${r[v].n}</td><td class="m ok">${f(r[v].n)}</td><td class="m ok">${r[v].prom.final.saltos}</td></tr>`).join('')
;
  $('#resStats').innerHTML=stat(`${fmt((r.ruta_1.ms_frame+r.ruta_2.ms_frame)/2)} ms`,'por frame, todo el pipeline y el dibujo, sin ventanas')+stat('20 / 20','frames revisados a mano con las dos líneas sobre el carril propio','ok');
  ['ruta_1','ruta_2'].forEach(async v=>{const S=r[v].scrub,n=S.k.length;
    for(let i=0;i<6;i++){const j=Math.round(i*(n-1)/5),im=await cargar(S.img[j]),d=document.createElement('div');d.className='mini';
      const c=document.createElement('canvas');c.width=640;c.height=360;const x=c.getContext('2d');x.drawImage(im,0,0);
      x.strokeStyle=COLS.azul;x.lineWidth=6;x.lineCap='round';S.rect[j].forEach(q=>{if(q){x.beginPath();x.moveTo(q[0]*2/3,360);x.lineTo(q[1]*2/3,340*2/3);x.stroke()}});
      d.appendChild(c);const l=document.createElement('div');l.textContent=`${v} · frame ${S.k[j]}`;d.appendChild(l);
      d.style.order=(v==='ruta_1'?0:10)+i;$('#resMin').appendChild(d)}});
};

/* ======================= 15. límites ======================= */
INIT.limites=()=>{
  const A=D.videos.ruta_1.robustez,B=D.videos.ruta_2.robustez;
  const barra=p=>`<span class="barra-h" style="width:${Math.round(p*2.2)}px;background:${p>=99.9?'var(--ok)':p>=50?'var(--amb)':'var(--bad)'}"></span> <span class="mono">${fmt(p)} %</span>`;
  $('#limTabla').innerHTML='<tr><th>Prueba</th><th>ruta_1</th><th>ruta_2</th></tr>'+
    A.map((a,i)=>`<tr><td>${a.nombre}</td><td class="m">${barra(a.pct)}</td><td class="m">${barra(B[i].pct)}</td></tr>`).join('');
};

/* ======================= respaldo: parámetros ======================= */
INIT.tablaParams=()=>{
  const A=D.videos.ruta_1,B=D.videos.ruta_2,g=(o,k)=>o.expl.celdas[k];
  const filas=[['20 / 20 / 100','simple','100.0',A.prom.simple.saltos,'100.0',B.prom.simple.saltos],
    ['20 / 20 / 100','pesado','100.0',A.prom.pesado.saltos,'100.0',B.prom.pesado.saltos]]
    .concat([['30-30-20','30 / 30 / 20'],['30-40-50','30 / 40 / 50'],['50-40-100','50 / 40 / 100'],['30-30-150','30 / 30 / 150']].map(([k,t])=>[t,'pesado',fmt(g(A,k).pct),g(A,k).saltos,fmt(g(B,k).pct),g(B,k).saltos]));
  $('#parTabla').innerHTML='<tr><th>threshold / minLen / gap</th><th>promedio</th><th>ruta_1 ambas</th><th>saltos</th><th>ruta_2 ambas</th><th>saltos</th></tr>'+
    filas.map(f=>`<tr${f[0]==='50 / 40 / 100'?' style="background:var(--panel)"':''}><td class="m">${f[0]}</td><td>${f[1]}</td><td class="m">${f[2]} %</td><td class="m">${f[3]}</td><td class="m">${f[4]} %</td><td class="m">${f[5]}</td></tr>`).join('');
};

/* ======================= respaldo: preguntas ======================= */
INIT.preguntas=()=>{
  const A=D.videos.ruta_1,B=D.videos.ruta_2;
  const Q=[
    ['¿Por qué Canny?','Entrega bordes finos y binarios, que es lo que necesita Hough. La histéresis mantiene enteros los contornos de la pintura.'],
    ['¿Por qué la máscara después de Canny?',`Antes, el contorno del trapecio es un borde más. Medido: ${A.roi.saltos.antes} y ${B.roi.saltos.antes} saltos, contra 0 con la máscara después.`],
    ['¿Cómo se detecta la línea discontinua?','Con maxLineGap=100 Hough une tramos alineados. Además la recta se dibuja siempre del borde inferior a la fila 340, haya o no pintura.'],
    ['¿Qué pasa con maxLineGap=10?',`Los frames con las dos líneas bajan a ${A.expl.celdas['50-40-10'].pct} % en ruta_1 y ${B.expl.celdas['50-40-10'].pct} % en ruta_2.`],
    ['¿Por qué promedio pesado?',`Con promedio simple y Hough 20/20/100 hay ${A.prom.simple.saltos} y ${B.prom.simple.saltos} saltos de más de 25 px. Con pesado, ${A.prom.pesado.saltos} y ${B.prom.pesado.saltos}.`],
    ['¿Funciona de noche o en curvas?',`No lo garantizamos. Con el brillo al 35 % ruta_1 baja a ${A.robustez[1].pct} % y ruta_2 a ${B.robustez[1].pct} %. Las rectas no siguen curvas cerradas.`],
    ['¿Cómo distingue izquierda de derecha?','Por el signo de la pendiente (el eje y crece hacia abajo) y porque el segmento esté completo en su mitad del frame.'],
    ['¿Usan información de frames anteriores?','No, cada frame se procesa solo. Si en un frame faltaran segmentos de un lado, esa línea no se dibujaría. En estos videos no pasó.'],
    ['¿Cuánto tarda?',`Medido: unos ${fmt((A.ms_frame+B.ms_frame)/2)} ms por frame sin ventanas. El README informa unos 42 s con las ventanas abiertas (el script espera 25 ms por frame).`],
    ['¿Y si se corre la cámara?',`La ROI está en píxeles. Con la cámara 40 px a la derecha, ${A.robustez[4].pct} % y ${B.robustez[4].pct} % de los frames conservan las dos líneas.`]];
  $('#qa').innerHTML=Q.map(([q,a])=>`<div class="q"><b>${q}</b><span>${a}</span></div>`).join('');
};

/* ---------- arranque ---------- */
const h=parseInt(location.hash.slice(1));
slides[0].classList.add('active'); ir(isNaN(h)?0:h-1); relojReiniciar();
