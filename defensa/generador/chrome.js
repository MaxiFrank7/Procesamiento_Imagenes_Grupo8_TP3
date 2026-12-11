const D=/*__DATOS__*/null;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const slides=$$('.slide'), deck=$('#deck');
let actual=0; const iniciados=new Set();

/* ---------- escala ---------- */
function ajustar(){const s=Math.min(innerWidth/1920,innerHeight/1080);deck.style.transform=`translate(-50%,-50%) scale(${s})`}
addEventListener('resize',ajustar); ajustar();
function aviso(t){const a=$('#aviso');a.textContent=t;a.style.opacity=1;clearTimeout(aviso.t);aviso.t=setTimeout(()=>a.style.opacity=0,1800)}

/* ---------- navegación ---------- */
function ir(n){
  n=Math.max(0,Math.min(slides.length-1,n));
  slides[actual].classList.remove('active'); actual=n; slides[n].classList.add('active');
  $('#bar').style.width=(100*(n+1)/slides.length)+'%';
  $('#num').textContent=`${n+1} / ${slides.length}`;
  history.replaceState(null,'','#'+(n+1));
  const f=slides[n].dataset.init; if(f&&!iniciados.has(f)){iniciados.add(f);try{INIT[f]()}catch(e){console.error(e)}}
  $$('#indiceLista li').forEach((li,i)=>li.classList.toggle('act',i===n));
  notas(); if(n>0&&!reloj.inicio&&!reloj.pausa) relojIniciar();
}
$('#ant').onclick=()=>ir(actual-1); $('#sig').onclick=()=>ir(actual+1);
slides.forEach((s,i)=>{const li=document.createElement('li');li.innerHTML=`${s.dataset.titulo}<span class="sec">${s.dataset.seccion}</span>`;li.onclick=()=>{ir(i);$('#indice').classList.remove('on')};$('#indiceLista').appendChild(li)});
$$('.slide.respaldo').forEach(s=>{const b=document.createElement('button');b.className='b';b.textContent=s.dataset.titulo.replace('Respaldo · ','');b.onclick=()=>ir(slides.indexOf(s));$('#botonesRespaldo').appendChild(b)});

const teclaLocal={}; // handlers ↑/↓ por diapositiva
addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'&&e.target.type==='range'&&['ArrowLeft','ArrowRight'].includes(e.key)) e.target.blur();
  const k=e.key;
  if(['ArrowRight','PageDown',' '].includes(k)){e.preventDefault();ir(actual+1)}
  else if(['ArrowLeft','PageUp'].includes(k)){e.preventDefault();ir(actual-1)}
  else if(k==='Home') ir(0); else if(k==='End') ir(slides.length-1);
  else if(k==='ArrowUp'||k==='ArrowDown'){const h=teclaLocal[slides[actual].dataset.init];if(h){e.preventDefault();h(k==='ArrowDown'?1:-1)}}
  else if(k==='i'||k==='I'||k==='Escape'){$('#indice').classList.toggle('on',k!=='Escape'&&!$('#indice').classList.contains('on'))}
  else if(k==='n'||k==='N'){$('#notas').classList.toggle('on')}
  else if(k==='p'||k==='P'){abrirPresentador()}
  else if(k==='t'||k==='T'){reloj.inicio?relojPausar():relojIniciar()}
  else if(k==='r'||k==='R'){relojReiniciar()}
  else if(k==='f'||k==='F'){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()}
});

/* ---------- cronómetro ---------- */
const reloj={inicio:0,acum:0,pausa:false,obj:15*60};
function relojMs(){return reloj.acum+(reloj.inicio?Date.now()-reloj.inicio:0)}
function relojIniciar(){if(!reloj.inicio){reloj.inicio=Date.now();reloj.pausa=false}}
function relojPausar(){reloj.acum=relojMs();reloj.inicio=0;reloj.pausa=true}
function relojReiniciar(){reloj.acum=0;reloj.inicio=0;reloj.pausa=false}
const mmss=ms=>{const s=Math.floor(ms/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
setInterval(()=>{const ms=relojMs(),r=$('#reloj');r.textContent=mmss(ms)+' / 15:00';r.className=(reloj.inicio?'corre ':'')+(ms>reloj.obj*1000?'tarde':ms>13*60000?'aviso':'');
  if(pres&&!pres.closed){pres.document.getElementById('r').textContent=mmss(ms)}},500);
$('#reloj').onclick=()=>reloj.inicio?relojPausar():relojIniciar();

/* ---------- notas ---------- */
let pres=null;
function notas(){
  const s=slides[actual], t=s.querySelector('aside.notes')?.textContent.trim()||'';
  $('#notasTit').textContent=`${actual+1}/${slides.length} · ${s.dataset.titulo}`; $('#notasTxt').textContent=t;
  if(pres&&!pres.closed){const d=pres.document;d.getElementById('tit').textContent=`${actual+1}/${slides.length} · ${s.dataset.titulo}`;d.getElementById('txt').textContent=t;
    d.getElementById('sig').textContent=slides[actual+1]?'Sigue: '+slides[actual+1].dataset.titulo:'Última diapositiva'}
}
function abrirPresentador(){
  pres=window.open('','notas_tp3','width=900,height=640');
  if(!pres){aviso('El navegador bloqueó la ventana de notas. Usá N.');return}
  pres.document.write(`<!doctype html><title>Notas · TP3</title><body style="background:#111;color:#eee;font:22px/1.5 system-ui;padding:24px">
  <div style="display:flex;justify-content:space-between;font:600 16px monospace;color:#b8a1ff"><span id="tit"></span><span id="r" style="font-size:28px"></span></div>
  <p id="txt" style="font-size:26px"></p><p id="sig" style="color:#888;font-size:18px"></p>
  <p style="color:#666;font-size:15px">Las flechas acá también cambian de diapositiva.</p></body>`);
  pres.document.close();
  pres.addEventListener('keydown',e=>{if(['ArrowRight','PageDown',' '].includes(e.key))ir(actual+1);if(['ArrowLeft','PageUp'].includes(e.key))ir(actual-1)});
  notas();
}

/* ---------- utilidades ---------- */
const NS='http://www.w3.org/2000/svg';
function el(tag,attrs={},parent){const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);parent&&parent.appendChild(e);return e}
function txt(parent,x,y,s,attrs={}){const t=el('text',Object.assign({x,y},attrs),parent);t.textContent=s;return t}
function cargar(src){return new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=src})}
