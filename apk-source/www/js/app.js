/* 六壬断课 App 前端逻辑 */
(function(){
'use strict';
const L=window.Liuren, $=id=>document.getElementById(id);
let curPan=null, chat=[], busy=false;

/* 与 Android 原生桥：原生发 HTTP，避开 WebView 跨域 */
const Bridge={
  call(payload){ // payload: {url, key, body} → Promise<text>
    return new Promise((resolve,reject)=>{
      if(window.LiurenBridge&&window.LiurenBridge.request){
        const cbName='cb_'+Date.now()+'_'+Math.random().toString(36).slice(2,7);
        window[cbName]=(ok,resp)=>{ delete window[cbName]; ok?resolve(resp):reject(new Error(resp)); };
        window.LiurenBridge.request(JSON.stringify(payload),cbName);
      }else{ // 浏览器调试：直连
        fetch(payload.url,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+payload.key},body:JSON.stringify(payload.body)})
          .then(r=>r.json()).then(j=>{
            if(j.error) throw new Error(j.error.message||JSON.stringify(j.error));
            resolve(j.choices?.[0]?.message?.content||JSON.stringify(j));
          }).catch(reject);
      }
    });
  },
  get(k,d){ try{ if(window.LiurenBridge?.getPref)return window.LiurenBridge.getPref(k)||d; }catch(e){} try{return localStorage.getItem(k)||d;}catch(e){return d;} },
  set(k,v){ try{ if(window.LiurenBridge?.setPref)window.LiurenBridge.setPref(k,v); }catch(e){} try{localStorage.setItem(k,v);}catch(e){} }
};

/* Tabs */
document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>{
  document.querySelectorAll('.tab').forEach(x=>x.classList.remove('on'));
  document.querySelectorAll('.page').forEach(x=>x.classList.remove('on'));
  t.classList.add('on'); $(t.dataset.p).classList.add('on');
});

/* 时刻 → 六干支：日期+时间+夜子时为唯一源头，一次算齐年/月/日/时/月建/月将 */
const GZ_IDS=['sYear','sMonth','day','sHour','jian','jiang'];
function clockToZhi(hhmm){
  let h=parseInt((hhmm||'12:00').split(':')[0],10); if(isNaN(h))h=12;
  return L.D[Math.floor(((h%24)+1)/2)%12]; // 23→子,0→子,22→亥
}
/* 真太阳时（可选，默认关）：经度差 + 均时差，可跨日；只校正输入的日期/时刻，后续仍走原排盘内核 */
function solarAdjust(y,m,d,hhmm){
  if(String(Bridge.get('liuren_trueSolar','false'))!=='true') return {y,m,d,hhmm};
  let [h,mi]=(hhmm||'12:00').split(':').map(Number); h=h||0; mi=mi||0;
  const stdLon=120, raw=($('longitude')&&$('longitude').value||'').trim();
  const lon=raw===''?stdLon:Number(raw); if(!isFinite(lon))return {y,m,d,hhmm};
  const doy=Math.floor((Date.UTC(y,m-1,d)-Date.UTC(y,0,1))/86400000)+1;
  const B=2*Math.PI*(doy-81)/364;
  const eot=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B);
  const off=(lon-stdLon)*4+eot;
  let total=h*60+mi+off;
  const dd=Math.floor(total/1440); let rem=((total%1440)+1440)%1440;
  const nd=new Date(y,m-1,d+dd);
  return {y:nd.getFullYear(),m:nd.getMonth()+1,d:nd.getDate(),
    hhmm:String(Math.floor(rem/60)).padStart(2,'0')+':'+String(Math.round(rem%60)%60).padStart(2,'0')};
}
function calcFromClock(){
  const v=$('date').value; if(!v)return;
  let [y,m,d]=v.split('-').map(Number);
  const hhmm=$('clock').value||'12:00';
  const adj=solarAdjust(y,m,d,hhmm); y=adj.y; m=adj.m; d=adj.d; const shhmm=adj.hhmm;
  const yezi=$('yezi')&&$('yezi').checked;
  // 夜子时进位：23:00-23:59 且勾选 → 算次日
  if(yezi && parseInt(shhmm.split(':')[0],10)===23){
    const nd=new Date(y,m-1,d+1); y=nd.getFullYear(); m=nd.getMonth()+1; d=nd.getDate();
  }
  const shi=clockToZhi(shhmm);
  const full=L.ganzhiFull(y,m,d,shi);
  const jj=L.jianjiangFromDate(y,m,d);
  $('sYear').value=full.year; $('sMonth').value=full.month; $('day').value=full.day;
  $('sHour').value=full.hour; $('hour').value=shi;
  $('jian').value=jj[0]||''; $('jiang').value=jj[1]||'';
  GZ_IDS.forEach(id=>{ const el=$(id); if(el)el.parentElement.classList.remove('hand'); });
  setSrc(String(Bridge.get('liuren_trueSolar','false'))==='true'?'真太阳时':'自动',shhmm,shi);
  saveForm();
}
function setSrc(kind,hhmm,shi){
  const el=$('gzSrc'); if(!el)return;
  const t=kind==='手排'?'手排（干支已改，以手排为准）':(kind==='真太阳时'?'真太阳时校正后推算':'由时刻推算');
  el.textContent=`${t} · ${hhmm||$('clock').value||''} ${shi||$('hour').value||''}时；点干支可手改`;
}
/* 手改某干支：打手排标记；改日柱→时柱跟着重推（保留时辰地支） */
function onGzHand(id){
  const el=$(id); if(!el)return;
  el.parentElement.classList.add('hand');
  if(id==='day'){
    const dv=$('day').value.trim();
    if(L.GAN.includes(dv[0])&&dv.length>=2){
      const shi=$('hour').value||clockToZhi($('clock').value);
      const ratBase={甲:0,己:0,乙:2,庚:2,丙:4,辛:4,丁:6,壬:6,戊:8,癸:8}[dv[0]];
      $('sHour').value=L.GAN[(ratBase+L.D.indexOf(shi))%10]+shi;
    }
  }
  if(id==='sHour'){ const hv=$('sHour').value.trim(); if(L.D.includes(hv[1]))$('hour').value=hv[1]; }
  setSrc('手排');
  saveForm();
}
['date','clock'].forEach(id=>{ const el=$(id); if(el){ el.addEventListener('change',calcFromClock); } });
if($('yezi'))$('yezi').addEventListener('change',calcFromClock);
if($('btnNow'))$('btnNow').onclick=()=>{
  const n=new Date(), p2=x=>String(x).padStart(2,'0');
  $('date').value=`${n.getFullYear()}-${p2(n.getMonth()+1)}-${p2(n.getDate())}`;
  $('clock').value=`${p2(n.getHours())}:${p2(n.getMinutes())}`;
  calcFromClock();
};
GZ_IDS.forEach(id=>{ const el=$(id); if(el)el.addEventListener('change',()=>onGzHand(id)); });
/* 起课表单持久化 */
const FORM_FIELDS=['date','clock','yezi','sYear','sMonth','day','sHour','jian','jiang','hour','sex','birthYear','ming','nian','year','gate','question'];
function saveForm(){
  const o={}; FORM_FIELDS.forEach(id=>{ const el=$(id); if(el)o[id]=(el.type==='checkbox'?el.checked:el.value); });
  Bridge.set('liuren_form',JSON.stringify(o));
}
function loadForm(){
  let o; try{ o=JSON.parse(Bridge.get('liuren_form','{}')||'{}'); }catch(e){}
  if(o) FORM_FIELDS.forEach(id=>{ const el=$(id); if(el){
    if(el.type==='checkbox'){ if(typeof o[id]==='boolean')el.checked=o[id]; }
    else if(typeof o[id]==='string')el.value=o[id];
  }});
  const gsel=$('gate');
  if(gsel&&o&&typeof o.gate==='string'){
    const v=o.gate.trim();
    if(v&&gsel.value!==v){
      const op=document.createElement('option'); op.value=v; op.textContent='自定义：'+v; gsel.appendChild(op); gsel.value=v;
    }
  }
  if(!$('day').value) calcFromClock(); // 首次打开无存档：按时刻自动算
}
FORM_FIELDS.forEach(id=>{ const el=$(id); if(el){ el.addEventListener('change',saveForm); el.addEventListener('input',saveForm); } });

/* 行年自动推算：本命+太岁+性别 → B法地支；填出生年 → A法完整干支 */
function autoNian(){
  const ming=$('ming').value, taishui=$('year').value, sex=$('sex').value||'男', by=$('birthYear').value.trim();
  const hint=$('nianHint'); if(!hint)return;
  if(!ming||!taishui){ hint.textContent='选本命＋太岁＋性别，自动推行年；填出生年可定完整干支。'; return; }
  const curY=($('date').value||'').slice(0,4)||String(new Date().getFullYear());
  const r=L.xingnian(ming,taishui,sex,by,curY);
  if(!r){ hint.textContent='本命或太岁无效'; return; }
  $('nian').value=r.zhi;
  if(r.age){
    hint.textContent=`行年 ${r.full}（虚岁${r.age}·${sex}命，出生年精推；按本命+太岁推得 ${r.zhi}${r.agree?'一致':'不一致，以出生年为准'}）`;
  }else{
    hint.textContent=`行年 ${r.zhi}（${sex}命，本命+太岁推；填出生年可定天干成 ${sex==='女'?'壬':'丙'}起干支）`;
  }
  saveForm();
}
['ming','year','sex','birthYear'].forEach(id=>{ const el=$(id); if(el)el.addEventListener('change',autoNian); });
if($('birthYear')) $('birthYear').addEventListener('input',autoNian);
window.addEventListener('DOMContentLoaded',()=>{
  loadForm(); autoNian();
  if($('btnOffline')) $('btnOffline').onclick=analyzeOffline;
  window.addEventListener('error',function(ev){
    try{
      var old=document.getElementById('errToast'); if(old&&old.parentNode)old.parentNode.removeChild(old);
      var t=document.createElement('div'); t.id='errToast';
      t.style.cssText='position:fixed;left:8px;right:8px;bottom:10px;z-index:100000;background:#c0392b;color:#fff;font-size:12px;line-height:1.5;padding:8px 10px;border-radius:8px;box-shadow:0 4px 14px rgba(0,0,0,.3)';
      t.textContent='页面脚本出错：'+((ev&&ev.message)||'未知')+'（可截图反馈）';
      document.body.appendChild(t);
      setTimeout(function(){ if(t.parentNode)t.parentNode.removeChild(t); },6000);
    }catch(e){}
  });
});

/* ===== 传统九宫天地盘渲染 ===== */
const JG_POS=[['巳','午','未','申'],['辰',null,null,'酉'],['卯',null,null,'戌'],['寅','丑','子','亥']];
const JIANG_ABBR={'贵人':'贵','螣蛇':'蛇','朱雀':'雀','六合':'合','勾陈':'勾','青龙':'青','天空':'空','白虎':'虎','太常':'常','玄武':'玄','太阴':'阴','天后':'后'};
const esc=s=>String(s||'').replace(/</g,'&lt;');
function renderJiuGong(p,meta){
  if(!p._hits) p._hits=patternHits(p); // 300 格识格缓存到本盘
  const mz=p.kong; // 旬空两支
  // 三传落宫：天盘支 → 地盘位
  const chuanDi={}; p.chuan.forEach((c,k)=>{ if(c&&c.di) chuanDi[c.di]=['初','中','末'][k]; });
  // 每格：地盘支 d → 天盘支 tp[d] → cell 数据
  function cellAt(d){
    const tz=p.tianpan[d];
    if(!tz) return '';
    const g=L.xunGan(tz,p.xun);
    const shas=(p.shensha[tz]||[]).slice(0,2).map(x=>x[0]);
    const jab=JIANG_ABBR[p.jiangbu.map[tz]]||'';
    const big=chuanDi[d]||'';
    const isAct=big? ' act':'';
    const gz = g? `<span class="g">${g}</span><span class="z">${tz}</span>`
                 : `<span class="z" style="color:#c0392b">空</span><span class="z">${tz}</span>`;
    return `<div class="jg-cell" data-di="${d}" title="点开看宫位细读" style="cursor:pointer" onclick="window.showCellDetail('${d}')">
      <div class="sha"><i>${esc(shas[0]||'')}</i><i>${esc(shas[1]||'')}</i></div>
      <div class="tp">${esc(jab)}</div>
      ${big?`<div class="big${isAct}">${big}</div>`:''}
      <div class="gz">${gz}</div>
    </div>`;
  }
  let grid='', coreDone=false;
  for(let r=0;r<4;r++) for(let c=0;c<4;c++){
    const d=JG_POS[r][c];
    if(d===null){
      if(!coreDone){ grid+=coreHTML(p); coreDone=true; }
      continue;
    }
    grid+=cellAt(d);
  }
  // 顶部四柱
  const sz=meta.sizhu||{year:'',month:'',day:p.day,hour:''};
  const pillars=['年','月','日','时'].map((lb,k)=>{
    const gz=[sz.year,sz.month,sz.day,sz.hour][k];
    return `<div class="jg-pil"><div class="lb">${lb}</div><div class="gz">${esc(gz[0]||'')}</div><div class="gz">${esc(gz[1]||'')}</div></div>`;
  }).join('');
  const cal=meta.date||'';
  const jie=(p.season?p.season+' · ':'')+'月建'+p.jian;
  const side=`<div><span class="lb">性别</span><span>${esc(meta.sex||'男')}</span></div>`
    +`<div><span class="lb">本命</span><span>${esc(L.xunGan(p.ming,p.xun)||'□')}${esc(p.ming||'')}</span></div>`
    +`<div class="lb" style="background:#eaf2fc;color:#2f6fc0;text-align:center">行年 ${p.nian?((L.xunGan(p.nian,p.xun)||'')+p.nian):'—'}</div>`;
  // 神煞总览
  const shaAll=L.D.map(z=>(p.shensha[z]&&p.shensha[z].length)?`<b>${z}</b>:${p.shensha[z].map(x=>x[0]).join('·')}`:'').filter(Boolean).join('　');
  return `<div class="jg">
   <div class="jg-top">
     <div class="jg-pillars">${pillars}</div>
     <div class="jg-mid"><div class="cal">${esc(cal)}</div><div class="jie">${esc(p.jiang)}将 · ${p.shi}时 · ${esc(p.season)} · ${esc(p.wangshuai.state)}</div></div>
     <div class="jg-side">${side}</div>
   </div>
   <div class="jg-bar"><span>旬首 <b>${esc(p.xun)}</b></span><span>空亡 <b>${mz}</b></span><span>月将 <b>${esc(p.jiang)}</b></span></div>
   <div class="jg-grid">${grid}</div>
   <div class="jg-sha-bar"><b>神煞</b> ${shaBar(p)}</div>
   <div class="jg-note"><b>取法</b> ${esc(p.mode)}${p.note?'　'+esc(p.note):''}　<b>格</b> <span id="geMore" onclick="window.showPatternList()" title="点开看全部命中格" style="color:var(--acc);cursor:pointer;text-decoration:underline">${esc(hitNames(p,3))} ▸</span> · ${p.day}日 ${p.jiang}将 ${p.shi}时</div>
   <div class="jg-cols"><span>干上 ${p.sike[0]?((L.xunGan(p.sike[0].zhi,p.xun)||'')+p.sike[0].zhi):''}·${p.day[0]}</span><span>干阴 ${p.sike[1]?((L.xunGan(p.sike[1].zhi,p.xun)||'')+p.sike[1].zhi):''}</span><span>支上 ${p.sike[2]?((L.xunGan(p.sike[2].zhi,p.xun)||'')+p.sike[2].zhi):''}</span><span>支阴 ${p.sike[3]?((L.xunGan(p.sike[3].zhi,p.xun)||'')+p.sike[3].zhi):''}</span></div>
  </div>`;
}
function shaBar(p){
  return L.D.map(z=>p.shensha[z]&&p.shensha[z].length?`<b>${z}</b>${p.shensha[z].map(x=>x[0]).join('·')}`:'').filter(Boolean).join('　');
}
function coreHTML(p){
  const ct=p.chuan.map((c,k)=>{
    if(!c)return'<div></div>';
    const g=L.xunGan(c.zhi,p.xun)||'';
    return `<div><span class="lq">${esc(c.lq)}</span> <span class="gz3">${g}${c.zhi}</span> <span class="js">${esc(JIANG_ABBR[c.jiang]||'')}</span> <b>${['初','中','末'][k]}</b></div>`;
  }).join('');
  // 四课：上神（旬干+地支）压在地盘上；第一课地盘写日干庚（庚申日），其余课地盘写原下神
  const cs=p.sike.map((s,i)=>s?`<div><div class="j">${esc(JIANG_ABBR[s.jiang]||'')}</div><div class="gz">${esc(L.xunGan(s.zhi,p.xun)||'')}${s.zhi}</div><div class="di">${i===0?esc(p.day[0]):esc(s.di)}</div></div>`:'<div></div>').join('');
  return `<div class="jg-core"><div class="ct">${ct}</div><div class="cs">${cs}</div></div>`;
}
function renderPan(p){
  const c=(x)=>x?x.zhi:'—', j=(x)=>x?(x.jiang||''):'';
  const gz=(x)=>x?((L.xunGan(x.zhi,p.xun)||'')+x.zhi):'—'; // 四课：上神（旬干+地支）
  const dz=(x,i)=>x?(i===0?p.day[0]:(x.di||'')):'';          // 下神：第一课=日干庚，其余=原下神
  const sha=(x)=>x&&x.sha?x.sha.map(s=>s[0]).slice(0,4).join('·'):'';
  const s4=p.sike;
  return `
  <div class="sec">四课 · 三传</div>
  <div class="pan">
   <div><div class="k">干上</div><div class="v">${gz(s4[0])}</div><div class="ds">${dz(s4[0],0)}</div><div class="k">${j(s4[0])}·${s4[0]?.lq||''}</div></div>
   <div><div class="k">干阴</div><div class="v">${gz(s4[1])}</div><div class="ds">${dz(s4[1],1)}</div><div class="k">${j(s4[1])}·${s4[1]?.lq||''}</div></div>
   <div><div class="k">支上</div><div class="v">${gz(s4[2])}</div><div class="ds">${dz(s4[2],2)}</div><div class="k">${j(s4[2])}·${s4[2]?.lq||''}</div></div>
   <div><div class="k">支阴</div><div class="v">${gz(s4[3])}</div><div class="ds">${dz(s4[3],3)}</div><div class="k">${j(s4[3])}·${s4[3]?.lq||''}</div></div>
   <div><div class="k">初传</div><div class="v">${c(p.chuan[0])}</div><div class="k">${j(p.chuan[0])}·${p.chuan[0]?.lq||''}</div></div>
   <div><div class="k">中传</div><div class="v">${c(p.chuan[1])}</div><div class="k">${j(p.chuan[1])}·${p.chuan[1]?.lq||''}</div></div>
   <div><div class="k">末传</div><div class="v">${c(p.chuan[2])}</div><div class="k">${j(p.chuan[2])}·${p.chuan[2]?.lq||''}</div></div>
   <div><div class="k">空亡</div><div class="v" style="font-size:14px">${p.kong}</div><div class="k">旬首${p.xun}</div></div>
   <div><div class="k">取法</div><div class="v" style="font-size:12px">${p.mode}</div><div class="k">${p.season}·${p.wangshuai.state}</div></div>
  </div>
  <div class="chuan"><span>${p.chuan[0].zhi}</span><span class="ar">↓</span><span>${p.chuan[1].zhi}</span><span class="ar">↓</span><span>${p.chuan[2].zhi}</span></div>
  <div class="sec">年命</div>
  <div>本命 <b>${p.ming||'—'}</b> 上见 <b>${p.benming.shang?.zhi||'—'}</b>（${j(p.benming.shang)}）　行年 <b>${p.nian||'—'}</b> 上见 <b>${p.xingnian.shang?.zhi||'—'}</b>（${j(p.xingnian.shang)}）</div>
  <div class="sec">神煞总览</div>
  <div style="font-size:12px;line-height:2">${L.D.map(z=>p.shensha[z]&&p.shensha[z].length?`<span class="tag">${z}：${p.shensha[z].map(s=>s[0]+'('+s[1]+')').join('·')}</span>`:'').join('')}</div>
  <div class="hint" style="margin-top:10px">${p.day}日 · ${p.jiang}将 · ${p.shi}时 · 月建${p.jian}${p.year?' · 太岁'+p.year:''}</div>`;
}
$('btnPan').onclick=()=>{
  try{
    saveForm();
    const p={day:$('day').value.trim().replace('日',''),jiang:$('jiang').value.trim(),shi:$('hour').value,
      jian:$('jian').value.trim(),year:$('year').value.trim(),ming:$('ming').value.trim(),nian:$('nian').value.trim()};
    if(!L.GAN.includes(p.day[0])||!L.D.includes(p.day[1])||!L.D.includes(p.jiang)||!L.D.includes(p.jian)){
      throw new Error('日柱/月将/月建填错。日柱两位如庚申，月将/月建单支。'); }
    // 时辰与时柱地支保持一致：手改时柱地支即改时辰
    const sh=$('sHour').value.trim(); if(L.D.includes(sh[1]))p.shi=sh[1];
    curPan=L.paiPan(p);
    // 四柱直接取六个干支胶囊（手排优先，与时刻算出的完全一致）
    const meta={sizhu:{year:$('sYear').value.trim(),month:$('sMonth').value.trim(),day:p.day,hour:sh}};
    const html=renderJiuGong(curPan,meta);
    $('panView').innerHTML=html; $('panBox').style.display='block';
    $('panFull').innerHTML=html;
    findSameCases(true); // 排盘后自动列出同盘古案
  }catch(e){ alert('排盘失败：'+e.message); }
};

/* 对话 */
function addMsg(who,text){
  const box=$('chat'), d=document.createElement('div'); d.className='msg '+(who==='我'?'me':'ai');
  const me=who==='我';
  d.innerHTML=`<div class="ava">${me?'我':'壬'}</div><div class="wrap"><div class="who">${me?'我':'大六壬断课'}</div><div class="bubble">${(text||'').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</div></div>`;
  box.appendChild(d); box.scrollTop=box.scrollHeight; return d;
}
/* 课体/课格/毕法 300 格：把本盘数据适配到 XSP.detect，命中项只作结构提示，不作断语 */
function xspPan(p){
  const inv=Object.fromEntries(L.D.map(z=>[p.tianpan[z],z]));
  const sha={}; for(const z of L.D) sha[z]=(p.shensha[z]||[]).map(x=>Array.isArray(x)?{name:x[0],type:x[1]}:x);
  const lab=['初传','中传','末传'];
  return {
    day:p.day, dayGan:p.day[0], dayZhi:p.day[1], jiang:p.jiang, shi:p.shi, jian:p.jian,
    yearZhi:(p.year||'').slice(-1), ming:p.ming, nian:p.nian, xun:p.xun,
    kong:Array.isArray(p.kong)?p.kong:String(p.kong||'').split(''),
    tp:p.tianpan, inv, jiangbu:p.jiangbu,
    sikeCells:p.sike.map(c=>c?Object.assign({},c,{gan:L.xunGan(c.zhi,p.xun)||''}):null),
    chuan:p.chuan.map((c,i)=>Object.assign({},c,{gan:L.xunGan(c.zhi,p.xun)||'',label:lab[i]})),
    shensha:sha, keti:p.mode, ketiSub:'',
    off:((L.D.indexOf(p.jiang)-L.D.indexOf(p.shi))%12+12)%12
  };
}
function patternHits(p){
  if(!window.XSP||!window.XS)return [];
  try{
    const PRI={strong:0,method:1,weak:2,look:3,'ge-chuan':4,'ge-kong':5,'ge-lu':6,'ge-jiang':7,'ge-gz':8,'bifa-struct':9,'bifa-sha':10,'bifa-li':11};
    return (window.XSP.detect(xspPan(p))||[]).sort((a,b)=>(PRI[a.tier]||9)-(PRI[b.tier]||9)).slice(0,16);
  }catch(e){ return []; }
}
function hitNames(p,max){
  const hs=(p&&p._hits)||[];
  if(!hs.length)return p&&p.ge?p.ge:'—';
  return hs.slice(0,max||3).map(x=>x.name).join('、')+(hs.length>(max||3)?'等'+hs.length+'格':'');
}
/* 统一全屏弹层：三段式绝对定位（不用 inset/vh/flex），老 WebView 也能正常显示与滚动 */
function sheet(title,hint,build){
  const old=document.getElementById('patternLayer'); if(old&&old.parentNode)old.parentNode.removeChild(old);
  const d=document.createElement('div'); d.id='patternLayer';
  d.style.cssText='position:fixed;left:0;top:0;right:0;bottom:0;background:rgba(0,0,0,.62);z-index:99999;color:#222';
  const box=document.createElement('div');
  box.style.cssText='position:absolute;left:6px;right:6px;top:14px;bottom:14px;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.35)';
  const hd=document.createElement('div');
  hd.style.cssText='position:absolute;left:0;right:0;top:0;padding:10px 14px 8px;box-sizing:border-box;border-bottom:1px solid #e8e8e8;background:#fff';
  hd.innerHTML='<div style="color:#111;font-weight:700;font-size:15px;line-height:21px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(title)+'</div>'
    +'<div style="color:#8a8a8a;font-size:11px;line-height:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(hint||'')+'</div>';
  const body=document.createElement('div');
  body.style.cssText='position:absolute;left:0;right:0;top:58px;bottom:52px;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;padding:4px 14px 14px;font-size:13px;line-height:1.75;color:#222;background:#fff';
  const ft=document.createElement('div');
  ft.style.cssText='position:absolute;left:0;right:0;bottom:0;height:52px;padding:8px 14px;box-sizing:border-box;border-top:1px solid #e8e8e8;background:#fff';
  const btn=document.createElement('button');
  btn.textContent='关闭';
  btn.style.cssText='width:100%;height:34px;border-radius:8px;border:1px solid #d0d0d0;background:#f7f7f7;color:#333;font-size:14px';
  btn.onclick=function(){ if(d.parentNode)d.parentNode.removeChild(d); };
  ft.appendChild(btn);
  box.appendChild(hd); box.appendChild(body); box.appendChild(ft);
  d.appendChild(box);
  d.onclick=function(e){ if(e.target===d && d.parentNode)d.parentNode.removeChild(d); };
  document.body.appendChild(d);
  if(build) build(body);
  body.style.top=(hd.offsetHeight||58)+'px';
  body.scrollTop=0;
  return {root:d,body:body,head:hd,foot:ft};
}
/* 判据全文：优先查 300 格目录，查不到再退回速查表 */
function patternInfo(name){
  try{ if(window.XSP&&XSP.lookup){ const c=XSP.lookup(name); if(c)return c; } }catch(e){}
  return null;
}
const TIER_CN={strong:'核心课体',method:'取传法',weak:'兼看课体',look:'象义参考', 'ge-chuan':'三传格','ge-kong':'空墓鬼格','ge-lu':'禄马贵格','ge-jiang':'神将格','ge-gz':'干支格','bifa-struct':'毕法·结构','bifa-sha':'毕法·神煞','bifa-li':'毕法·理气'};
function tierName(t){ if(!t)return''; return (TIER_CN[t]||t)+'（'+t+'）'; }
window.showPatternList=function(){
  const p=curPan; if(!p){ alert('请先起课'); return; }
  const hs=p._hits||[];
  sheet('本盘识格 · '+hs.length+' 条','点任一条展开判据原文；列表可上下滑动',function(body){
    if(!hs.length){ body.innerHTML='<div style="padding:18px 0;color:#888">本盘无自动命中格</div>'; return; }
    const bar=document.createElement('div');
    bar.style.cssText='display:flex;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid #eee';
    const all=document.createElement('button');
    all.textContent='全部展开';
    all.style.cssText='font-size:12px;padding:5px 10px;border-radius:6px;border:1px solid #d0d0d0;background:#fafafa;color:#333';
    const cat=document.createElement('button');
    cat.textContent='判据库 300 格';
    cat.style.cssText='font-size:12px;padding:5px 10px;border-radius:6px;border:1px solid #d0d0d0;background:#fafafa;color:#333;margin-left:auto';
    cat.onclick=function(){ window.showPatternCatalog(); };
    const cnt=document.createElement('span'); cnt.style.cssText='font-size:11px;color:#999'; cnt.textContent='共 '+hs.length+' 条';
    bar.appendChild(all); bar.appendChild(cnt); bar.appendChild(cat); body.appendChild(bar);
    const rows=[];
    hs.forEach(function(h,k){
      const wrap=document.createElement('div'); wrap.style.cssText='border-bottom:1px solid #eee';
      const head=document.createElement('div'); head.style.cssText='padding:10px 0;cursor:pointer';
      const nm=document.createElement('div');
      nm.innerHTML='<span style="font-weight:600">'+(k+1)+'. '+esc(h.name)+'</span><span style="margin-left:6px;font-size:11px;color:#c0392b">'+esc(tierName(h.tier))+'</span>';
      head.appendChild(nm);
      if(h.note){ const nt=document.createElement('div'); nt.style.cssText='color:#8a8a8a;font-size:12px;margin-top:2px'; nt.textContent=h.note; head.appendChild(nt); }
      const det=document.createElement('div');
      det.style.cssText='display:none;margin:0 0 10px 4px;padding:2px 0 2px 10px;border-left:2px solid #e6e6e6;font-size:12.5px;line-height:1.8';
      const c=patternInfo(h.name);
      let html='';
      if(c){
        html+='<div><b>出处</b> '+esc(c.s||'')+(c.a?'　<span style="color:#2f8f4e">可自动判</span>':'')+'</div>';
        if(c.c) html+='<div><b>判据</b> '+esc(c.c)+'</div>';
        if(c.r) html+='<div><b>读法</b> '+esc(c.r)+'</div>';
      }else if(h.note){ html+='<div>'+esc(h.note)+'</div>'; }
      else html+='<div style="color:#888">判据库无此格原文</div>';
      det.innerHTML=html;
      head.onclick=function(){
        const open=det.style.display==='none'; det.style.display=open?'block':'none';
        nm.setAttribute('data-open',open?'1':'0');
      };
      wrap.appendChild(head); wrap.appendChild(det); body.appendChild(wrap); rows.push(det);
    });
    all.onclick=function(){
      const open=!rows[0]||rows[0].style.display==='none';
      rows.forEach(function(x){ x.style.display=open?'block':'none'; });
      all.textContent=open?'全部收起':'全部展开';
    };
  });
};
/* 300 格判据速查（可按名称/判据关键词过滤） */
window.showPatternCatalog=function(){
  const cat=(window.XSP&&XSP.CATALOG)||[];
  sheet('判据库 · 300 格速查','输入关键词过滤（格名／判据／读法），点条目展开',function(body){
    const bar=document.createElement('div'); bar.style.cssText='padding:6px 0 8px;position:sticky;top:0;background:#fff;z-index:2';
    const inp=document.createElement('input'); inp.type='text'; inp.placeholder='如：轩盖、三交、空亡、禄';
    inp.style.cssText='width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid #d5d5d5;border-radius:8px;font-size:13px;outline:none';
    bar.appendChild(inp); body.appendChild(bar);
    const list=document.createElement('div'); body.appendChild(list);
    function render(kw){
      list.innerHTML='';
      const hit=cat.filter(function(c){ return !kw || (c.n+' '+c.c+' '+c.r+' '+(c.s||'')).indexOf(kw)>=0; });
      const tip=document.createElement('div'); tip.style.cssText='font-size:11px;color:#999;padding:2px 0 6px'; tip.textContent='命中 '+hit.length+' 条'; list.appendChild(tip);
      hit.slice(0,120).forEach(function(c){
        const wrap=document.createElement('div'); wrap.style.cssText='border-bottom:1px solid #eee';
        const head=document.createElement('div'); head.style.cssText='padding:9px 0;cursor:pointer';
        head.innerHTML='<span style="font-weight:600">'+esc(c.n)+'</span><span style="margin-left:6px;font-size:11px;color:#c0392b">'+esc(tierName(c.t))+'</span><span style="margin-left:6px;font-size:11px;color:#999">'+esc(c.s||'')+'</span>';
        const det=document.createElement('div');
        det.style.cssText='display:none;margin:0 0 10px 4px;padding-left:10px;border-left:2px solid #e6e6e6;font-size:12.5px;line-height:1.8';
        det.innerHTML='<div><b>判据</b> '+esc(c.c||'')+'</div><div><b>读法</b> '+esc(c.r||'')+'</div>';
        head.onclick=function(){ det.style.display=det.style.display==='none'?'block':'none'; };
        wrap.appendChild(head); wrap.appendChild(det); list.appendChild(wrap);
      });
    }
    inp.oninput=function(){ render(inp.value.trim()); };
    render('');
  });
};
function showInfoLayer(title,hint,lines,extraBtn){
  sheet(title,hint,function(body){
    const wrap=document.createElement('div');
    let h='';
    lines.forEach(function(line,ix){
      const isHead=/^【/.test(line);
      h+='<div style="'+(isHead?'margin-top:10px;font-weight:600;color:#c0392b;border-bottom:1px solid #f0f0f0;padding-bottom:3px':'padding:5px 0;border-bottom:1px solid #f5f5f5')+'">'+esc(line)+'</div>';
    });
    wrap.innerHTML=h; body.appendChild(wrap);
    if(extraBtn){
      const b=document.createElement('button');
      b.textContent=extraBtn.text; b.style.cssText='margin-top:12px;width:100%;height:34px;border-radius:8px;border:1px solid #d0d0d0;background:#fafafa;color:#333;font-size:13px';
      b.onclick=extraBtn.fn; body.appendChild(b);
    }
  });
}
/* 离线象解（本地规则，不联网）：复用 XSA，按门类生成结构化报告 */
function analyzeOffline(){
  if(!curPan){ alert('请先起课'); return; }
  if(!window.XSA){ alert('离线象解模块未加载，请重装本版 APK'); return; }
  const cat=($('offlineCat')&&$('offlineCat').value)||'通用';
  const btn=$('btnOffline'), old=btn?btn.textContent:'';
  if(btn){ btn.textContent='推演中…'; btn.disabled=true; }
  setTimeout(function(){
    let lines=[];
    try{
      const xp=xspPan(curPan);
      const WXG={甲:'木',乙:'木',丙:'火',丁:'火',戊:'土',己:'土',庚:'金',辛:'金',壬:'水',癸:'水'};
      const WXZ={寅:'木',卯:'木',巳:'火',午:'火',申:'金',酉:'金',亥:'水',子:'水',辰:'土',戌:'土',丑:'土',未:'土'};
      xp.cal={sizhu:{year:$('sYear')?$('sYear').value:'',month:$('sMonth')?$('sMonth').value:'',day:curPan.day,hour:$('sHour')?$('sHour').value:''},correct:null};
      xp.wangshuai={dayWx:WXG[curPan.day[0]]||'',monthWx:WXZ[curPan.jian]||'',state:(curPan.wangshuai&&curPan.wangshuai.state)||'—'};
      xp.keti=curPan.mode;
      xp.question=($('question')&&$('question').value||'').trim();
      xp.category=cat;
      const r=window.XSA.analyze(xp,cat);
      if(r){
        if(r.summary) lines.push(r.summary);
        if(r.score!=null) lines.push('评分 '+(Math.round(Number(r.score)*10)/10)+(r.verdict&&r.verdict.label?'（'+r.verdict.label+'）':'')+(r.verdict&&r.verdict.note?' — '+r.verdict.note:''));
        (r.sections||[]).forEach(function(s){
          lines.push('【'+(s.title||'')+'】');
          (s.lines||[]).forEach(function(l){ lines.push((l.label?l.label+'：':'')+(l.text||'')); });
          if(s.note) lines.push(s.note);
        });
        if(r.factors&&r.factors.length) lines.push('【评分因子】'+r.factors.map(function(f){return f.name+(f.delta>0?'+':'')+f.delta;}).join('、'));
        if(r.disclaimer) lines.push(r.disclaimer);
      }
      if(!lines.length) lines.push('本门暂无自动条目，请看盘面识格与判据原文。');
      showInfoLayer('离线象解 · '+cat,(r&&r.headline)||(curPan.day+'日 '+curPan.jiang+'将 '+curPan.shi+'时'),lines,{text:'查看本盘识格',fn:function(){ window.showPatternList(); }});
    }catch(e){
      let brief='';
      try{ brief=panText(curPan); }catch(e2){ brief=''; }
      const arr=['离线象解出错：'+(e&&e.message?e.message:e),'可先看盘面识格与判据原文；把此条报给开发者即可定位。'];
      if(brief) arr.push('【盘面摘要】'+brief.replace(/\n/g,' '));
      showInfoLayer('离线象解 · '+cat,'本地规则推演异常',arr);
    }finally{
      if(btn){ btn.textContent=old||'离线象解'; btn.disabled=false; }
    }
  },30);
}
window.showCellDetail=function(d){
  const p=curPan;
  if(!p){ alert('请先起课'); return; }
  if(!d){ return; }
  try{
    const tz=p.tianpan[d]||'';
    if(!tz){ showInfoLayer('宫位细读','地盘 '+d,['该宫无天盘神，请重新起课']); return; }
    const g=L.xunGan(tz,p.xun)||'';
    const jb=(p.jiangbu&&p.jiangbu.map)||{};
    const kongStr=Array.isArray(p.kong)?p.kong.join(''):String(p.kong||'');
    const WX={寅:'木',卯:'木',巳:'火',午:'火',申:'金',酉:'金',亥:'水',子:'水',辰:'土',戌:'土',丑:'土',未:'土'};
    const SH={木:'火',火:'土',土:'金',金:'水',水:'木'}, KE={木:'土',土:'水',水:'火',火:'金',金:'木'};
    const w=WX[tz], mw=WX[p.jian];
    const st=!w||!mw?'—':(w===mw?'旺':SH[mw]===w?'相':SH[w]===mw?'休':KE[w]===mw?'囚':'死');
    const CS0={木:'亥',火:'寅',土:'申',金:'巳',水:'申'}; // 五行长生，水土同宫
    const WXG={甲:'木',乙:'木',丙:'火',丁:'火',戊:'土',己:'土',庚:'金',辛:'金',壬:'水',癸:'水'};
    const dgW=WXG[p.day[0]]||'', csAt=CS0[dgW]||'—';
    const ci=(p.chuan||[]).map(function(c){return c&&c.zhi;}).indexOf(tz);
    const shas=(p.shensha&&p.shensha[tz]||[]).map(function(x){ return Array.isArray(x)?x[0]:(x&&x.name)||x; }).filter(Boolean);
    const isBen=p.benming&&p.benming.zhi===d, isNian=p.xingnian&&p.xingnian.zhi===d;
    const lines=[
      '地盘 '+d+' → 天盘 '+(g?g:'')+tz+(kongStr.indexOf(tz)>=0?'（旬空）':''),
      '天将：'+(jb[tz]||'—')+'　六亲：'+(L.liuqin(p.day[0],tz)||'—'),
      '长生：'+(L.changsheng(p.day[0],tz)||'—')+'（'+p.day[0]+dgW+'·长生'+csAt+'）　月令旺衰：'+st+'（月建 '+(p.jian||'—')+'）',
      '三传：'+(ci<0?'不在三传':(['初','中','末'][ci]+'传'))+'　落宫：'+(p.chuan[ci]&&p.chuan[ci].di||d),
      '神煞：'+(shas.length?shas.join('、'):'—'),
      '与日干 '+p.day[0]+'：'+(L.liuqin(p.day[0],tz)||'—')+'　日支 '+p.day[1]+'（'+(WX[p.day[1]]||'—')+'）'+(tz===p.day[1]?'·同支':''),
      '与太岁：'+(p.year&&tz===String(p.year).slice(-1)?'同太岁':'—')+(isBen?'　本命落此宫':'')+(isNian?'　行年落此宫':'')
    ];
    showInfoLayer('宫位细读 · '+d+'宫',p.day+'日 '+p.jiang+'将 '+p.shi+'时',lines,{text:'查看本盘识格',fn:function(){ window.showPatternList(); }});
  }catch(e){
    showInfoLayer('宫位细读出错','地盘 '+d,['错误：'+(e&&e.message?e.message:e),'请重新起课后再点；若仍报错，把此条发给开发者。']);
  }
};
function panText(p){ if(!p)return'';
  const gz=x=>x?((L.xunGan(x.zhi,p.xun)||'空')+x.zhi):'—'; // 完整干支：旬干+地支，空亡标「空」
  const gateRaw=($('gate')&&$('gate').value||'').trim();
  const gate=gateRaw?gateRaw.replace(/门$/,'')+'门':'';
  const q=($('question')&&$('question').value||'').trim();
  return `【盘面】${p.day}日 ${p.jiang}将 ${p.shi}时 月建${p.jian}${p.year?' 太岁'+p.year:''} 旬空${p.kong} 旬首${p.xun}${gate?'　门：'+gate:''}${q?'\n所占：'+q:''}\n四课：${p.sike.map(gz).join('/')}（天将：${p.sike.map(x=>x.jiang).join('/')}）\n三传：${p.chuan.map(x=>gz(x)+'('+x.jiang+'·'+x.lq+')').join(' → ')}　取法：${p.mode}　格：${hitNames(p,16)}\n本命${p.ming}上见${gz(p.benming.shang)}　行年${p.nian}上见${gz(p.xingnian.shang)}\n九宫(地盘位→天盘干支·天将)：${['巳','午','未','申','辰','酉','卯','戌','寅','丑','子','亥'].map(d=>d+'→'+gz({zhi:p.tianpan[d]})+p.jiangbu.map[p.tianpan[d]]).join(' ')}\n神煞：${L.D.map(z=>p.shensha[z]?.length?z+'['+p.shensha[z].map(s=>s[0]).join('·')+']':'').filter(Boolean).join(' ')}`; }
/* 判据库：core=核心判据（全部发）；full=标准判据全量，按当前门裁剪到上下文可承受范围 */
function rulesFor(lvl){
  const core=window.PROMPT_CORE||'';
  if(lvl!=='full') return core;
  const full=window.PROMPT_FULL||core;
  const gateRaw=($('gate')&&$('gate').value||'').trim();
  const gate=gateRaw?gateRaw.replace(/门$/,''):'';
  const parts=full.split(/\n(?=#{1,2} )/);
  const KEY=/五步|六十一条|总则|断课稿|别做的事|神煞起例|起手|认门|铁律|查实|第一主轴/;
  const BASE=100000, LIMIT=150000; let used=0; const picked=[];
  for(const p of parts){ if(KEY.test(p.split('\n')[0]||'')&&used+p.length<=BASE){ picked.push(p); used+=p.length; } }
  if(gate) for(const p of parts){ if(picked.includes(p))continue; const tt=p.split('\n')[0]||'';
    if(!/〇前/.test(tt)&&tt.includes(gate+'门')&&used+p.length<=LIMIT){ picked.push(p); used+=p.length; } }
  const out=picked.join('\n');
  return out.length>core.length?out:core;
}
function sysPrompt(){
  const lvl=$('promptLevel').value||'core';
  const rules=rulesFor(lvl);
  const principles=`【总原则（每课必守，先于一切）】\n1. 详细看盘面：四课三传、天将、六亲、神煞、旬空、禄马、年命逐位看过，落到位次、旺衰、空墓绝、刑冲合害。看盘必检位次（每课逐位写过、不许遗漏）：①发用（初传）②干上③时（占时地支，非时上神／太阳）——三处必看、已做实即已成判断主快、末传与盘外不得压反转；④年命入四课三传（落干上/支上/四课/三传）必看；⑤年命上的类神、救神（子孙/天医/生气/德神/贵人）必看、须点名其位与旺衰空实、不许漏。年命最要紧、能反转局面、是唯一能翻案之处——年命不受\"末传与盘外不压已成判断\"之限（该铁律盘外神将指行年/太岁/月建，年命除外），命上见类神救神旺相不空或年命入传克应即可翻案，但须有据、不许空口拿年命二字翻案；官门青龙主象仍按官门专章独立成立。\n2. 课体课格与判据一起看：先认门、查课体强弱，写出「本课读作」，再逐条核对判据。\n3. 对判据要仔细研读：主句与限句一起看，门、类、位次、层都对上才许用，不许只抄半句或自造。\n4. 不分门跨而错用：别门的否决项、主轴、读法不许搬用（如空墓绝在病门与财官门相反）。\n5. 类不同，同一判据意义不同：先定「这一位在这道题里是谁」，再按本门本类读。\n6. 明文铁律不漏：六十一条铁律与〇前总则逐条自查，落点须能回查库内原文。\n\n8. ★硬约束·末传与盘外不得压已成判断：初传/干上/时已把判断做实即为已成判断、主快，末传与四课三传外神将（年命/行年/太岁/月建等）只表以后变化、不得翻案或下调把握度、严禁据以改判；末传空默认应期、唯真玄空破碎才否决。\n9. ★硬约束·官门青龙与格双主象并列、都重要、互不压制：格不成只否乙线、不得压青龙主象结论与把握度、不得据此判升迁不成；青龙旺不掩格不成。官门升迁成败的唯一开关＝青龙主象是否成立（旺相不空且得禄/印/马任一样「或」月建填，是「或」不是「且」）：主象成立即定能升，官星禄马入不入传、空不空、闭口坐墓、格成不成、末传空只降升哪一级/快慢/到任迟速，不改能升方向；只有主象休囚落空又无填才判不成。官星是站牌(无马不走)/看格不看克/官星空贵而无位/有官无印有位无凭/铸印先查印星/禄马坐墓/盘外官星禄马不入传，均为青龙主象成立后的细节层，严禁据此把能升翻成偏不成或实职无承。\n10. ★硬约束·禄马只认四课三传内现者、盘外不得压青龙；帘幕贵人只按日干贵位起，丑未仅甲戊庚日成立，不许见丑未就当帘幕、不许单凭帘幕临干断落选。\n11. ★硬约束·看盘必检位次（每课逐位写过、写进判词，漏一处＝没看盘不许出断语）：发用（初传）／干上／时（占时地支）三处必看、已做实即主快、末传与盘外不得压反转；年命入四课三传（落干上/支上/四课/三传）要看、命上类神救神（子孙/天医/生气/德神/贵人）也要看、不许漏；年命最要紧、能反转局面、唯一能翻案——年命不受\"末传与盘外不压已成判断\"之限（盘外神将指行年/太岁/月建，年命除外），命上见类神救神旺相不空或年命入传克应即可翻案、须有据。`;
  return `${principles}\n\n你是大六壬断课专家，严格按以下判据体系断课。判据在手，不许凭空发挥；每条断语都要落到盘上具体的字（哪一课哪一传、什么天将神煞、什么应期月），不许说「压力大、有转机」这类放之四海皆准的层话。问什么答什么，说不清的写「不识」。\n\n${rules}\n\n${window.PROMPT_ORACLE ? ('\n\n' + window.PROMPT_ORACLE) : ''}\n\n【课体／课格／毕法目录（300条，识格只作结构提示，不作断语；唯干支五态（生／败／死／墓／绝）取象与三传关系（初末吉凶／三传递生克／传干支／末助初／传墓入墓／前后引从／三传空）已在取象层放开为可下断语，照 ORACLE 判语读（含限句））】\n${window.PATTERN_DIGEST||''}\n\n输出顺序：先写「总体判断」（直说结论、轻重、把握），再写「判断细节」（站位→课名→三层→断→应期→把握）。「讨论整合重写」也照此顺序。`;
}
async function ask(text){
  if(busy)return; const key=Bridge.get('liuren_key','');
  if(!key){ alert('请先在「设置」填 DeepSeek API Key'); document.querySelector('[data-p=p4]').click(); return; }
  busy=true; $('btnSend').disabled=true;
  const bubble=addMsg('…','正在断课…');
  chat.push({role:'user',content:(panText(curPan)?panText(curPan)+'\n\n':'')+(text||'请按此盘断课')});
  try{
    const body={model:$('model').value||'deepseek-flash',messages:[{role:'system',content:sysPrompt()},...chat.slice(-12)],stream:false};
    // 思考模式：deepseek-flash 支持 thinking 参数
    const th=$('think').value; body.thinking={type: th==='true'?'enabled':'disabled'};
    const resp=await Bridge.call({url:'https://api.deepseek.com/chat/completions',key,body});
    const answer=resp; chat.push({role:'assistant',content:answer});
    bubble.querySelector('.who').textContent='AI'; bubble.querySelector('.bubble').textContent=answer;
    bubble.querySelector('.bubble').classList.add('md');
  }catch(e){ bubble.querySelector('.who').textContent='错误'; bubble.querySelector('.bubble').textContent='请求失败：'+e.message; }
  busy=false; $('btnSend').disabled=false; $('chat').scrollTop=$('chat').scrollHeight;
}
$('btnAsk').onclick=()=>{
  if(!curPan){ alert('请先起课'); return; }
  // 断课前用当前表单重新同步盘面（年命/日/将/时等改了未重新起课时，以表单为准）
  const fp={day:$('day').value.trim().replace('日',''),jiang:$('jiang').value.trim(),shi:$('hour').value,
    jian:$('jian').value.trim(),year:$('year').value.trim(),ming:$('ming').value.trim(),nian:$('nian').value.trim()};
  const changed=['day','jiang','shi','jian','year','ming','nian'].some(k=>fp[k]!==curPan[k]);
  if(changed){ try{ curPan=L.paiPan(fp); }catch(e){} }
  document.querySelector('[data-p=p3]').click();
  const q=$('question').value.trim()||'请按此盘断课';
  chat=[]; addMsg('我',q); ask(q);
};
$('btnSend').onclick=()=>{ const t=$('input').value.trim(); if(!t)return; $('input').value=''; addMsg('我',t); ask(t); };
$('input').addEventListener('keydown',e=>{ if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('btnSend').click();} });

/* 设置 */
function loadSet(){
  $('apikey').value=Bridge.get('liuren_key','');
  $('model').value=Bridge.get('liuren_model','deepseek-flash');
  $('promptLevel').value=Bridge.get('liuren_level','core');
  $('think').value=Bridge.get('liuren_think','false');
  $('trueSolar').checked=String(Bridge.get('liuren_trueSolar','false'))==='true';
  $('oracleOn').checked=String(Bridge.get('liuren_oracle','false'))==='true';
  $('longitude').value=Bridge.get('liuren_longitude','');
}
$('btnSave').onclick=()=>{
  Bridge.set('liuren_key',$('apikey').value.trim()); Bridge.set('liuren_model',$('model').value);
  Bridge.set('liuren_level',$('promptLevel').value); Bridge.set('liuren_think',$('think').value);
  Bridge.set('liuren_trueSolar',$('trueSolar').checked?'true':'false'); Bridge.set('liuren_oracle',$('oracleOn').checked?'true':'false'); Bridge.set('liuren_longitude',$('longitude').value.trim());
  $('setMsg').innerHTML='<span class="ok">已保存到本机</span>';
};
window.addEventListener('DOMContentLoaded',loadSet);

/* ===== 案例库 ===== */
const CASES=window.CASES||[];
function myCases(){ try{ return JSON.parse(Bridge.get('liuren_cases','[]')||'[]'); }catch(e){ return []; } }
function saveMyCases(a){ Bridge.set('liuren_cases',JSON.stringify(a)); }
function caseListHTML(list){
  if(!list.length) return '<div class="hint">无匹配案例。</div>';
  return list.slice(0,60).map((c,k)=>`<div class="case-item" data-k="${k}" style="padding:7px 8px;border-bottom:1px solid var(--line);cursor:pointer">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div style="color:var(--acc);font-size:13px">[${esc(c.src)}] ${esc(c.id)} ${c.gate&&c.gate!=='其他'?'· '+esc(c.gate):''}</div>
      <button class="btn2 case-pan-btn" data-k="${k}" style="padding:3px 8px;font-size:11px;flex:none">排此盘</button>
    </div>
    <div style="font-size:12px;color:var(--mut)">${esc(c.day)} ${esc(c.jiang)}将${esc(c.shi)}时 ${c.keti?'· '+esc(c.keti):''}</div>
    <div style="font-size:12px">${esc((c.q||c.text||'').slice(0,50))}</div>
  </div>`).join('')+(list.length>60?`<div class="hint">仅显示前 60 条，共 ${list.length} 条。</div>`:'');
}
function bindList(listEl,detailEl,bodyEl,backEl,getCur){
  const bk=$(backEl);
  if(bk) bk.onclick=()=>{ $(detailEl).style.display='none'; $(listEl).style.display='block'; };
  $(listEl).querySelectorAll('.case-item').forEach(el=>el.onclick=(ev)=>{
    if(ev.target.classList.contains('case-pan-btn')) return; // 排此盘按钮单独处理
    const c=getCur()[+el.dataset.k];
    $(bodyEl).textContent=`【${c.src} ${c.id}】${c.q||''}\n${c.day} ${c.jiang}将 ${c.shi}时 ${c.keti||''}\n门：${c.gate||'—'}\n\n${c.text||'（无原文）'}`;
    $(detailEl).style.display='block'; $(listEl).style.display='none';
  });
}
/* 把古案排成盘并回填起课表单 */
function loadCaseToPan(c){
  const day=cleanDay(c.day), j=cleanZhi(c.jiang), s=cleanZhi(c.shi);
  if(!day||!j||!s){ alert('此案缺日/将/时，无法排盘（原案：'+(c.day||'')+' '+(c.jiang||'')+' '+(c.shi||'')+'）'); return; }
  $('day').value=day; $('jiang').value=j; $('hour').value=s;
  $('jian').value=j; // 古案无日期，月建以将占位（仅影响旺衰，四课三传不受影响）
  const ratBase={甲:0,己:0,乙:2,庚:2,丙:4,辛:4,丁:6,壬:6,戊:8,癸:8}[day[0]]||0;
  $('sHour').value=L.GAN[(ratBase+L.D.indexOf(s))%10]+s;
  $('sYear').value=''; $('sMonth').value='';
  GZ_IDS.forEach(id=>{ const el=$(id); if(el)el.parentElement.classList.add('hand'); });
  setSrc('手排');
  $('ming').value=''; $('nian').value=''; $('year').value='';
  $('question').value='【重断古案 '+c.id+'】'+(c.q||'')+'\n原案：'+c.day+' '+c.jiang+'将 '+c.shi+'时';
  saveForm();
  try{
    curPan=L.paiPan({day,jiang:j,shi:s,jian:j});
    const meta={sizhu:{year:'',month:'',day:day,hour:''},date:'古案 '+c.id,sex:'男'};
    const html=renderJiuGong(curPan,meta);
    $('panView').innerHTML=html; $('panBox').style.display='block'; $('panFull').innerHTML=html;
  }catch(e){ alert('排盘失败：'+e.message); return; }
  document.querySelectorAll('.page').forEach(pg=>pg.classList.remove('on'));
  $('p1').classList.add('on');
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',t.dataset.p==='p1'));
  window.scrollTo(0,0);
}
function bindPanButtons(listEl,getCur){
  $(listEl).querySelectorAll('.case-pan-btn').forEach(btn=>btn.onclick=(ev)=>{
    ev.stopPropagation();
    loadCaseToPan(getCur()[+btn.dataset.k]);
  });
}
/* --- 三库古案 --- */
let caseCur=[];
function showCaseList(list){
  caseCur=list; $('caseDetail').style.display='none'; $('caseList').style.display='block';
  $('caseList').innerHTML=caseListHTML(list);
  bindList('caseList','caseDetail','caseBody','caseBack',()=>caseCur);
  bindPanButtons('caseList',()=>caseCur);
}
function searchCases(){
  const q=$('caseQ').value.trim(), src=$('caseSrc').value, gate=$('caseGate').value;
  let pool=CASES.slice();
  if(src) pool=pool.filter(c=>c.src===src);
  if(gate) pool=pool.filter(c=>(c.gate||'')===gate);
  if(q){ const kws=q.split(/\s+/); pool=pool.filter(c=>kws.every(k=>((c.q||'')+(c.text||'')+(c.keti||'')+(c.id||'')+(c.gate||'')).includes(k))); }
  showCaseList(pool);
}
$('caseGo').onclick=searchCases;
$('caseQ').addEventListener('keydown',e=>{if(e.key==='Enter')searchCases();});
$('caseSrc').onchange=searchCases; $('caseGate').onchange=searchCases;
/* --- 我的案例（独立，不混三库） --- */
let myCur=[], myCurSel=null;
/* 把案例里存的对话渲染成只读留档 */
function renderCaseChat(el,chatArr){
  if(!el) return;
  const arr=Array.isArray(chatArr)?chatArr:[];
  if(!arr.length){ el.innerHTML='<div class="hint">（此案例未存 AI 问答）</div>'; return; }
  const esc2=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  el.innerHTML='<div class="sec" style="margin-top:6px">当时的 AI 问答（留档）</div>'+arr.map(m=>{
    const who=m.role==='user'?'我':(m.role==='assistant'?'AI':(m.role||''));
    const isMe=m.role==='user';
    return '<div style="margin:5px 0;padding:6px 8px;border-radius:6px;background:'+(isMe?'rgba(120,150,190,.10)':'rgba(200,170,90,.08)')+';border-left:3px solid '+(isMe?'var(--mut)':'var(--acc)')+'">'
      +'<div style="font-size:11px;color:var(--mut);margin-bottom:3px">'+esc2(who)+'</div>'
      +'<div style="font-size:12.5px;line-height:1.7;white-space:pre-wrap;word-break:break-word">'+esc2(m.content)+'</div></div>';
  }).join('');
}
/* 用案例的盘从零重新断课（不接续旧对话） */
function redoCase(c){
  if(!c) return;
  const p={day:String(c.day||'').replace('日',''),jiang:c.jiang||'',shi:c.shi||'',
    jian:($('jian')&&$('jian').value||'').trim(),year:'',ming:'',nian:''};
  // 尽量恢复月建：从当前表单读，取不到则用将位兜底，保证能起课
  if(!L.D.includes(p.jian)) p.jian=p.jiang;
  try{
    const pan=L.paiPan(p);
    if(!pan||!pan.sike||!pan.chuan) throw new Error('排盘返回不完整');
    curPan=pan;
    $('panView').innerHTML=renderJiuGong(pan,{sizhu:{year:'',month:'',day:pan.day,hour:''},date:'重断 '+c.id,sex:'男'});
    $('panBox').style.display='block'; $('panFull').innerHTML=$('panView').innerHTML;
  }catch(e){ alert('恢复此盘失败：'+e.message); return; }
  // 切到对话页，清空旧对话，从所占之事从零重断
  const tab3=document.querySelector('[data-p=p3]'); if(tab3) tab3.click(); else { document.querySelectorAll('.page').forEach(pg=>pg.classList.remove('on')); $('p3').classList.add('on'); }
  const q=(c.question||c.q||'请按此盘断课').trim()||'请按此盘断课';
  $('question').value=q;
  $('input').value='';
  chat=[]; $('chat').innerHTML='';
  addMsg('我',q);
  window.scrollTo(0,0);
  ask(q);
}
function refreshMy(){
  const a=myCases(); $('myStat').textContent=a.length+' 条';
  const q=$('myQ').value.trim();
  let pool=a.slice();
  if(q){ const kws=q.split(/\s+/); pool=pool.filter(c=>kws.every(k=>((c.q||'')+(c.text||'')+(c.day||'')).includes(k))); }
  myCur=pool; myCurSel=null; $('myDetail').style.display='none'; $('myList').style.display='block';
  $('myList').innerHTML=caseListHTML(pool);
  bindPanButtons('myList',()=>myCur);
  $('myList').querySelectorAll('.case-item').forEach(el=>el.onclick=(ev)=>{
    if(ev.target.classList.contains('case-pan-btn')) return;
    const c=myCur[+el.dataset.k]; myCurSel=c.id;
    $('myBody').textContent=`【${c.src} ${c.id}】${c.q||''}\n${c.day} ${c.jiang}将 ${c.shi}时 ${c.keti||''}\n\n${c.text||'（无原文）'}`;
    renderCaseChat($('myChat'),c.chat);
    $('myDetail').style.display='block'; $('myList').style.display='none';
  });
  $('myBack').onclick=()=>{ $('myDetail').style.display='none'; $('myList').style.display='block'; };
  $('myRedo').onclick=()=>{
    const c=myCases().find(x=>x.id===myCurSel);
    if(!c){ alert('请先点一条案例'); return; }
    if(chat.length && !confirm('将从零重新断此盘，清空当前对话。继续？')) return;
    redoCase(c);
  };
}
$('myGo').onclick=refreshMy;
$('myQ').addEventListener('keydown',e=>{if(e.key==='Enter')refreshMy();});
$('myDel').onclick=()=>{
  if(!myCurSel){ alert('请先点一条案例'); return; }
  if(!confirm('删除这条我的案例？')) return;
  saveMyCases(myCases().filter(x=>x.id!==myCurSel));
  myCurSel=null; refreshMy();
};
$('caseSeg').querySelectorAll('div').forEach(d=>d.onclick=()=>{
  $('caseSeg').querySelectorAll('div').forEach(x=>x.classList.remove('on'));
  d.classList.add('on');
  const my=d.dataset.t==='my';
  $('caseGu').style.display=my?'none':'block'; $('caseMy').style.display=my?'block':'none';
  if(my) refreshMy();
});
function saveCurCase(title,note,msgId){
  if(!curPan){ alert('请先起课'); return false; }
  const t=(title||'').trim()||curPan.day+'日盘';
  const a=myCases();
  a.unshift({id:'my:'+Date.now(),src:'我的',gate:'其他',day:curPan.day,jiang:curPan.jiang,shi:curPan.shi,
    keti:curPan.mode,q:t,question:($('question')&&$('question').value||'').trim(),
    chat:chat.filter(m=>m&&m.content!=null&&m.role).map(m=>({role:m.role,content:String(m.content)})),
    text:(note?note+'\n\n':'')+'【盘面】\n'+panText(curPan)});
  saveMyCases(a);
  const nChat=chat.filter(m=>m&&m.content!=null&&m.role).length;
  if($(msgId)) $(msgId).innerHTML='<span class="ok">已存到「我的案例」，共 '+a.length+' 条'+(nChat?'（含 '+nChat+' 条 AI 问答）':'')+'</span>';
  refreshMy();
  return true;
}
$('caseSave').onclick=()=>{
  const ok=saveCurCase($('caseTitle').value.trim()||curPan?.day+'日盘',$('caseNote').value.trim(),'caseSaveMsg');
  if(ok){ $('caseTitle').value=''; $('caseNote').value=''; }
};
// 对话页就地保存：断完课直接存盘面+整段AI对话，标题取所占之事
$('btnSaveChat').onclick=()=>{
  const q=($('question')&&$('question').value||'').trim();
  saveCurCase(q||'AI断课 '+curPan?.day,'','chatSaveMsg');
};
/* --- 同盘古案：四课三传精确匹配（在盘面页） --- */
function cleanDay(s){ s=(s||'').replace(/日/g,'').trim(); return L.GAN.includes(s[0])&&L.D.includes(s[1])?s:''; }
function cleanZhi(s){ s=(s||'').replace(/[将时]/g,'').trim(); return L.D.includes(s)?s:''; }
function panSig(p){ return p.sike.map(x=>x.zhi).join('')+'|'+p.chuan.map(x=>x.zhi).join(''); }
let sameCur=[];
function findSameCases(quiet){
  if(!curPan){ if(!quiet)alert('请先起课'); return; }
  const key=panSig(curPan); let computable=0;
  const hit=[];
  for(const c of CASES){
    const day=cleanDay(c.day), j=cleanZhi(c.jiang), s=cleanZhi(c.shi);
    if(!day||!j||!s) continue;
    computable++;
    try{ const p=L.paiPan({day,jiang:j,shi:s,jian:'子'}); if(panSig(p)===key) hit.push(c); }catch(e){}
  }
  sameCur=hit;
  $('sameDetail').style.display='none'; $('sameList').style.display='block';
  $('sameList').innerHTML=`<div class="hint">当前盘签名 四课 ${esc(key.split('|')[0])} ／ 三传 ${esc(key.split('|')[1])}；已比对 ${computable} 条可反算古案，命中 ${hit.length} 条。</div>`+caseListHTML(hit);
  bindList('sameList','sameDetail','sameBody','sameBack',()=>sameCur);
  bindPanButtons('sameList',()=>sameCur);
}
$('caseSame').onclick=()=>findSameCases(false);
window.addEventListener('DOMContentLoaded',()=>{ $('caseStat').textContent=CASES.length+' 案'; showCaseList(CASES); refreshMy(); });
})();
