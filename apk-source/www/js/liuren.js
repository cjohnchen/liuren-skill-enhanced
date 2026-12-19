/* 六壬排盘内核 —— 从 skill scripts/{blind,engine,shensha,nianming,form}.py 精确移植
 * 只做机械排盘，不下断语。断语交给 DeepSeek + skill 判据。
 */
(function (root) {
'use strict';

const D='子丑寅卯辰巳午未申酉戌亥'.split('');
const GAN='甲乙丙丁戊己庚辛壬癸'.split('');
const ix=z=>D.indexOf(z), gix=g=>GAN.indexOf(g);
const add=(z,n)=>D[((ix(z)+n)%12+12)%12];
const chong=z=>add(z,6);

const JI={甲:'寅',乙:'辰',丙:'巳',丁:'未',戊:'巳',己:'未',庚:'申',辛:'戌',壬:'亥',癸:'丑'};
const GUI_JIANG={甲:['丑','未'],戊:['丑','未'],庚:['丑','未'],乙:['子','申'],己:['子','申'],
  丙:['亥','酉'],丁:['亥','酉'],壬:['巳','卯'],癸:['巳','卯'],辛:['午','寅']};
const GUI_SHA={甲:['丑','未'],戊:['丑','未'],庚:['丑','未'],乙:['子','申'],己:['子','申'],
  丙:['亥','酉'],丁:['亥','酉'],壬:['卯','巳'],癸:['卯','巳'],辛:['寅','午']};
const JIANG12=['贵人','螣蛇','朱雀','六合','勾陈','青龙','天空','白虎','太常','玄武','太阴','天后'];
const CS={甲:'亥',乙:'亥',丙:'寅',丁:'寅',戊:'申',己:'申',庚:'巳',辛:'巳',壬:'申',癸:'申'};
const CS12=['长生','沐浴','冠带','临官','帝旺','衰','病','死','墓','绝','胎','养'];
const ZHI_WX={寅:'木',卯:'木',巳:'火',午:'火',申:'金',酉:'金',亥:'水',子:'水',辰:'土',戌:'土',丑:'土',未:'土'};
const WXG={甲:'木',乙:'木',丙:'火',丁:'火',戊:'土',己:'土',庚:'金',辛:'金',壬:'水',癸:'水'};
const KE={木:'土',土:'水',水:'火',火:'金',金:'木'};
const SHENG={木:'火',火:'土',土:'金',金:'水',水:'木'};
const HE={甲:'己',己:'甲',乙:'庚',庚:'乙',丙:'辛',辛:'丙',丁:'壬',壬:'丁',戊:'癸',癸:'戊'};
const MA={申:'寅',子:'寅',辰:'寅',寅:'申',午:'申',戌:'申',巳:'亥',酉:'亥',丑:'亥',亥:'巳',卯:'巳',未:'巳'};
const MENG=['寅','申','巳','亥'], ZHONG=['子','午','卯','酉'];
const XING={子:'卯',卯:'子',寅:'巳',巳:'申',申:'寅',丑:'戌',戌:'未',未:'丑',辰:'辰',午:'午',酉:'酉',亥:'亥'};
const ke=(a,b)=>KE[a]===b, yang=d=>'甲丙戊庚壬'.includes(d[0]);
const bi=(d,z)=>(gix(d[0])%2)===(ix(z)%2);
const xing=z=>XING[z]===z?chong(z):XING[z];

/* ---------- 节气：公历日期 → 月建/月将（2024-2027） ---------- */
const JIEQI={
 2024:[[1,6,'小寒'],[1,20,'大寒'],[2,4,'立春'],[2,19,'雨水'],[3,5,'惊蛰'],[3,20,'春分'],[4,4,'清明'],[4,19,'谷雨'],[5,5,'立夏'],[5,20,'小满'],[6,5,'芒种'],[6,21,'夏至'],[7,6,'小暑'],[7,22,'大暑'],[8,7,'立秋'],[8,22,'处暑'],[9,7,'白露'],[9,22,'秋分'],[10,8,'寒露'],[10,23,'霜降'],[11,7,'立冬'],[11,22,'小雪'],[12,6,'大雪'],[12,21,'冬至']],
 2025:[[1,5,'小寒'],[1,20,'大寒'],[2,3,'立春'],[2,18,'雨水'],[3,5,'惊蛰'],[3,20,'春分'],[4,4,'清明'],[4,20,'谷雨'],[5,5,'立夏'],[5,21,'小满'],[6,5,'芒种'],[6,21,'夏至'],[7,7,'小暑'],[7,22,'大暑'],[8,7,'立秋'],[8,23,'处暑'],[9,7,'白露'],[9,23,'秋分'],[10,8,'寒露'],[10,23,'霜降'],[11,7,'立冬'],[11,22,'小雪'],[12,7,'大雪'],[12,21,'冬至']],
 2026:[[1,5,'小寒'],[1,20,'大寒'],[2,4,'立春'],[2,18,'雨水'],[3,5,'惊蛰'],[3,20,'春分'],[4,5,'清明'],[4,20,'谷雨'],[5,5,'立夏'],[5,21,'小满'],[6,5,'芒种'],[6,21,'夏至'],[7,7,'小暑'],[7,23,'大暑'],[8,7,'立秋'],[8,23,'处暑'],[9,7,'白露'],[9,23,'秋分'],[10,8,'寒露'],[10,23,'霜降'],[11,7,'立冬'],[11,22,'小雪'],[12,7,'大雪'],[12,22,'冬至']],
 2027:[[1,5,'小寒'],[1,20,'大寒'],[2,4,'立春'],[2,19,'雨水'],[3,6,'惊蛰'],[3,21,'春分'],[4,5,'清明'],[4,20,'谷雨'],[5,6,'立夏'],[5,21,'小满'],[6,6,'芒种'],[6,21,'夏至'],[7,7,'小暑'],[7,23,'大暑'],[8,8,'立秋'],[8,23,'处暑'],[9,8,'白露'],[9,23,'秋分'],[10,8,'寒露'],[10,24,'霜降'],[11,8,'立冬'],[11,22,'小雪'],[12,7,'大雪'],[12,22,'冬至']]
};
const JIE_JIAN={立春:'寅',惊蛰:'卯',清明:'辰',立夏:'巳',芒种:'午',小暑:'未',立秋:'申',白露:'酉',寒露:'戌',立冬:'亥',大雪:'子',小寒:'丑'};
const ZHONG_JIANG={大寒:'子',雨水:'亥',春分:'戌',谷雨:'酉',小满:'申',夏至:'未',大暑:'午',处暑:'巳',秋分:'辰',霜降:'卯',小雪:'寅',冬至:'丑'};
function jianjiangFromDate(y,m,d){
  let ev=[]; const ext=(typeof window!=='undefined'&&window.JIEQI_DATA)||{};
  for(const yy of [y-1,y,y+1]){
    const rows=ext[yy]||ext[String(yy)];
    if(rows){ for(const [mm,dd,hh,mi,nm] of rows) ev.push([new Date(yy,mm-1,dd,hh||0,mi||0),nm]); }
    else { for(const [mm,dd,nm] of (JIEQI[yy]||[])) ev.push([new Date(yy,mm-1,dd),nm]); }
  }
  if(!ev.length) return [null,null];
  ev.sort((a,b)=>a[0]-b[0]);
  const dt=new Date(y,m-1,d); let jian=null,jiang=null;
  for(const [ed,nm] of ev){ if(ed>dt) break; if(JIE_JIAN[nm]) jian=JIE_JIAN[nm]; if(ZHONG_JIANG[nm]) jiang=ZHONG_JIANG[nm]; }
  return [jian,jiang];
}
/* 干支日：以 2000-01-07 甲子 为锚 */
function ganzhiFromDate(y,m,d){
  const base=new Date(2000,0,7), dt=new Date(y,m-1,d);
  const n=Math.round((dt-base)/86400000);
  return GAN[((n%10)+10)%10]+D[((n%12)+12)%12];
}
/* 完整四柱：年柱(立春分界)、月柱(五虎遁)、日柱、时柱(五鼠遁) */
function ganzhiFull(y,m,d,shi){
  const day=ganzhiFromDate(y,m,d);
  const dt=new Date(y,m-1,d);
  // 年柱：立春前算上一年。立春约2月4日，取节气表实际日期
  const lichun=(JIEQI[y]||[]).find(e=>e[2]==='立春')||[2,4];
  let yy=y; if(m<lichun[0]||(m===lichun[0]&&d<lichun[1])) yy=y-1;
  const yg=((yy-4)%10+10)%10, yz=((yy-4)%12+12)%12;
  const year=GAN[yg]+D[yz];
  // 月柱：以「节」分界定月支，五虎遁定月干
  const jieOrder=[['立春','寅'],['惊蛰','卯'],['清明','辰'],['立夏','巳'],['芒种','午'],['小暑','未'],
    ['立秋','申'],['白露','酉'],['寒露','戌'],['立冬','亥'],['大雪','子'],['小寒','丑']];
  let mz='';
  for(const yy2 of [y-1,y]) for(const [mm,dd,nm] of (JIEQI[yy2]||[])){
    const pair=jieOrder.find(p=>p[0]===nm); if(!pair)continue;
    const ed=new Date(yy2,mm-1,dd); if(ed<=dt) mz=pair[1];
  }
  if(!mz) mz=D[(m+10)%12]; // 兜底
  const ygan0=GAN[yg];
  const tigerBase={'甲':2,'己':2,'乙':4,'庚':4,'丙':6,'辛':6,'丁':8,'壬':8,'戊':0,'癸':0}[ygan0]; // 寅月天干序号
  const mOff=(ix(mz)-ix('寅')+12)%12;
  const month=GAN[(tigerBase+mOff)%10]+mz;
  // 时柱：五鼠遁，日干起子
  const dgan0=day[0], ratBase={'甲':0,'己':0,'乙':2,'庚':2,'丙':4,'辛':4,'丁':6,'壬':6,'戊':8,'癸':8}[dgan0];
  const hour=GAN[(ratBase+ix(shi))%10]+shi;
  return {year,month,day,hour};
}
/* 旬干：旬首顺推到该支的天干；旬空两支返回 null */
function xunGan(zhi,xun){
  const off=(ix(zhi)-ix(xun[1])+12)%12;
  if(off>=10) return null;
  return GAN[(gix(xun[0])+off)%10];
}

/* 行年推算：B法=本命+太岁+性别推地支；A法=出生年虚岁推干支。两法地支一致。
 * male: 男一岁丙寅顺行 → 行年支 = 寅 + (太岁-本命)，女一岁壬申逆行 → 申 + (本命-太岁)
 * 虚岁 n = 今年 - 出生年 + 1（立春后计，简化按公历年； corrected: 男丙寅+(n-1)，女壬申-(n-1)）
 * 返回 {zhi, gan, full, age, method}
 */
function xingnian(ming, taishui, sex, birthYear, curYear){
  if(!D.includes(ming) || !D.includes(taishui)) return null;
  const male = sex !== '女';
  // B法：本命+太岁+性别 → 行年地支
  const zhi = male
    ? D[((ix('寅') + ix(taishui) - ix(ming)) % 12 + 12) % 12]
    : D[((ix('申') + ix(ming) - ix(taishui)) % 12 + 12) % 12];
  // A法：出生年虚岁 → 完整干支（含天干）
  const by = parseInt(birthYear, 10), cy = parseInt(curYear, 10);
  let gan='', age=null, full=zhi;
  if(by>1900 && by<=cy+1){
    age = cy - by + 1; // 虚岁
    gan = male
      ? GAN[((GAN.indexOf('丙') + age - 1) % 10 + 10) % 10]
      : GAN[((GAN.indexOf('壬') - (age - 1)) % 10 + 10) % 10];
    // 用A法地支覆盖（应与B法一致），取A为权威
    const zA = male
      ? D[((ix('寅') + age - 1) % 12 + 12) % 12]
      : D[((ix('申') - (age - 1)) % 12 + 12) % 12];
    full = gan + zA;
    return {zhi:zA, gan, full, age, method:'出生年虚岁', agree:(zA===zhi)};
  }
  return {zhi, gan:'', full:zhi, age:null, method:'本命+太岁'};
}

/* ---------- 基础排盘（blind.py） ---------- */
function kong(day){ const h=((ix(day[1])-gix(day[0]))%12+12)%12; return D[(h+10)%12]+D[(h+11)%12]; }
function xunshou(day){ return '甲'+D[((ix(day[1])-gix(day[0]))%12+12)%12]; }
function tianpan(jiang,shi){ const j=ix(jiang),s=ix(shi),o={}; for(let d=0;d<12;d++)o[D[d]]=D[(d+j-s+12)%12]; return o; }
function sike(day,tp){ const a=tp[JI[day[0]]],b=tp[a],c=tp[day[1]],d=tp[c]; return [a,b,c,d]; }
function jiangbu(day,shi,tp){
  const pr=GUI_JIANG[day[0]], gui='卯辰巳午未申'.includes(shi)?pr[0]:pr[1];
  const inv={}; for(const k in tp)inv[tp[k]]=k;
  const pos=inv[gui], fwd='亥子丑寅卯辰'.includes(pos), out={}, idx=ix(pos);
  for(let n=0;n<12;n++){ const p=D[((idx+(fwd?n:-n))%12+12)%12]; out[tp[p]]=JIANG12[n]; }
  return {map:out,gui,pos,dir:fwd?'顺':'逆'};
}
function changsheng(g,z){ return ZHI_WX[z]?CS12[((ix(z)-ix(CS[g]))%12+12)%12]:'?'; }
function liuqin(g,z){ if(!ZHI_WX[z])return '?'; const gw=WXG[g],zw=ZHI_WX[z];
  if(zw===gw)return '兄弟'; if(SHENG[gw]===zw)return '子孙'; if(SHENG[zw]===gw)return '父母'; if(KE[gw]===zw)return '妻财'; return '官鬼'; }

/* ---------- 三传（engine.py） ---------- */
function sikeE(day,t){ const g=day[0],z=day[1],a=t[JI[g]],b=t[a],c=t[z],d=t[c];
  return [[WXG[g],a],[ZHI_WX[a],b],[ZHI_WX[z],c],[ZHI_WX[c],d]]; }
function shehai(day,t,cand){ const inv={}; for(const k in t)inv[t[k]]=k; const sc={};
  for(const X of cand){ const i0=ix(inv[X]),i1=ix(X),n=(i1-i0+12)%12; let cnt=0;
    for(let k=1;k<=n;k++){ const z=D[(i0+k)%12]; if(ke(ZHI_WX[z],ZHI_WX[X]))cnt++; } sc[X]=cnt; }
  return sc; }
function uniq(a){ const o=[]; for(const x of a)if(!o.includes(x))o.push(x); return o; }
function deepest(pool,sc){ const mx=Math.max.apply(null,pool.map(u=>sc[u])); return pool.filter(u=>sc[u]===mx); }
function tie(day,t,cand,tag,sc){
  if(cand.length===1)return[cand[0],tag,''];
  const deep=deepest(cand,sc); if(deep.length===1)return[deep[0],tag,''];
  const gu=t[JI[day[0]]],zhi=t[day[1]], pref=yang(day)?gu:zhi, other=yang(day)?zhi:gu;
  if(deep.includes(pref))return[pref,tag,'']; if(deep.includes(other))return[other,tag,'']; return[deep[0],tag,''];
}
function pick(day,t,us,tag){
  if(us.length===1)return[us[0],tag+'独用',''];
  const bs=us.filter(u=>bi(day,u)); if(bs.length===1)return[bs[0],tag+'比用',''];
  const pool=bs.length?bs:us, cands=uniq(pool), sc=shehai(day,t,cands);
  const inv={}; for(const k in t)inv[t[k]]=k;
  for(const [cats,nm] of [[MENG,'见机'],[ZHONG,'察微']]){
    const sub=cands.filter(u=>cats.includes(inv[u])); if(sub.length)return tie(day,t,sub,tag+'涉害'+nm,sc); }
  return tie(day,t,cands,tag+'涉害缀瑕',sc);
}
function chu(day,jiang,shi){
  const t=tianpan(jiang,shi), sk=sikeE(day,t);
  const zei=sk.filter(x=>ke(x[0],ZHI_WX[x[1]])).map(x=>x[1]);
  const kk=sk.filter(x=>ke(ZHI_WX[x[1]],x[0])).map(x=>x[1]);
  if(jiang===shi){ if(zei.length||kk.length)return pick(day,t,zei.length?zei:kk,'伏吟有克-');
    return [yang(day)?t[JI[day[0]]]:t[day[1]],'伏吟-自任自信','']; }
  if(((ix(jiang)-ix(shi))%12+12)%12===6){ if(zei.length||kk.length)return pick(day,t,zei.length?zei:kk,'返吟有克-');
    return [MA[day[1]],'返吟-无亲取马','']; }
  const us=zei.length?zei:kk; if(us.length)return pick(day,t,us,zei.length?'贼克-':'克克-');
  if(JI[day[0]]===day[1]){ if(yang(day))return[D[(ix(t[JI[day[0]]])+2)%12],'八专-刚日顺三',''];
    return[D[(ix(sk[3][1])-2+12)%12],'八专-柔日逆三','']; }
  const ups=sk.slice(1).map(x=>x[1]);
  const yao=ups.filter(u=>ke(ZHI_WX[u],WXG[day[0]]));
  if(yao.length){ if(yao.length===1)return[yao[0],'遥克-蒿矢','']; const bs=yao.filter(u=>bi(day,u)); return[(bs.length?bs:yao)[0],'遥克-蒿矢比用','']; }
  const fan=ups.filter(u=>ke(WXG[day[0]],ZHI_WX[u]));
  if(fan.length){ if(fan.length===1)return[fan[0],'遥克-弹射','']; const bs=fan.filter(u=>bi(day,u)); return[(bs.length?bs:fan)[0],'遥克-弹射比用','']; }
  if(uniq(sk.map(x=>x[1])).length<4){ if(yang(day))return[t[JI[HE[day[0]]]],'别责-刚日干合','']; return[D[(ix(day[1])+4)%12],'别责-柔日支前三合','']; }
  const inv={}; for(const k in t)inv[t[k]]=k;
  if(yang(day))return[t['酉'],'昴星-虎视','']; return[inv['酉'],'昴星-冬蛇掩目',''];
}
function sanchuan(day,jiang,shi){
  const [c1,mode,note]=chu(day,jiang,shi), t=tianpan(jiang,shi);
  const gu=t[JI[day[0]]], zhi=t[day[1]]; let c2,c3;
  if(jiang===shi){ c2=(XING[c1]===c1)?(c1===gu?zhi:gu):xing(c1); c3=xing(c2); }
  else if(mode.includes('虎视')){ c2=zhi;c3=gu; }
  else if(mode.includes('冬蛇')){ c2=gu;c3=zhi; }
  else if(mode.includes('别责')||mode.includes('八专')){ c2=c3=gu; }
  else if(mode==='返吟-无亲取马'){ c2=zhi;c3=gu; }
  else { c2=t[c1]; c3=t[c2]; }
  return {chuan:[c1,c2,c3],mode,note};
}

/* ---------- 课体格局：只认三传组合已定的硬格，不做推测 ---------- */
const GE_SET={ '午卯子':'轩盖（高盖）', '巳戌卯':'铸印', '申午辰':'断轮' };
const GE_SANHE={ '申子辰':'润下', '寅午戌':'炎上', '亥卯未':'曲直', '巳酉丑':'从革' };
function geju(chuan){
  if(!chuan||chuan.length!==3)return '';
  const key=[...chuan].sort().join('');
  for(const k in GE_SET){ if(key===[...k].sort().join('')) return GE_SET[k]; }
  const s=chuan.join('');
  if(GE_SANHE[s])return GE_SANHE[s];
  if(chuan.every(z=>'辰戌丑未'.includes(z)))return '稼穑';
  if(chuan.every(z=>'子午卯酉'.includes(z)))return '三交';
  return '';
}

/* ---------- 神煞（shensha.py） ---------- */
const LU={甲:'寅',乙:'卯',丙:'巳',丁:'午',戊:'巳',己:'午',庚:'申',辛:'酉',壬:'亥',癸:'子'};
const YANG_REN={甲:'卯',乙:'辰',丙:'午',丁:'未',戊:'午',己:'未',庚:'酉',辛:'戌',壬:'子',癸:'丑'};
const DE={甲:'寅',乙:'申',丙:'巳',丁:'亥',戊:'巳',己:'寅',庚:'申',辛:'巳',壬:'亥',癸:'巳'};
const SAN={申子辰:{驿马:'寅',桃花:'酉',劫煞:'巳',灾煞:'午',亡神:'亥',将星:'子'},
  寅午戌:{驿马:'申',桃花:'卯',劫煞:'亥',灾煞:'子',亡神:'巳',将星:'午'},
  巳酉丑:{驿马:'亥',桃花:'午',劫煞:'寅',灾煞:'卯',亡神:'申',将星:'酉'},
  亥卯未:{驿马:'巳',桃花:'子',劫煞:'申',灾煞:'酉',亡神:'寅',将星:'卯'}};
function san(z,n){ for(const k in SAN)if(k.includes(z))return SAN[k][n]; return ''; }
const XUEJI={寅:'丑',卯:'未',辰:'寅',巳:'申',午:'卯',未:'酉',申:'辰',酉:'戌',戌:'巳',亥:'亥',子:'午',丑:'子'};
const WANGWANG={寅:'寅',卯:'巳',辰:'申',巳:'亥',午:'卯',未:'午',申:'酉',酉:'子',戌:'辰',亥:'未',子:'戌',丑:'丑'};
const TIANMA=['午','申','戌','子','寅','辰'];
const YUEYAN={寅:'戌',卯:'酉',辰:'申',巳:'未',午:'午',未:'巳',申:'辰',酉:'卯',戌:'寅',亥:'丑',子:'子',丑:'亥'};
const SEASON={寅:'春',卯:'春',辰:'春',巳:'夏',午:'夏',未:'夏',申:'秋',酉:'秋',戌:'秋',亥:'冬',子:'冬',丑:'冬'};
const GUANSHEN={春:'丑',夏:'辰',秋:'未',冬:'戌'}, TIANXI={春:'戌',夏:'丑',秋:'辰',冬:'未'};
const TIANSHE={春:'寅',夏:'午',秋:'申',冬:'子'}, SIFEI={春:['申','酉'],夏:['亥','子'],秋:['寅','卯'],冬:['巳','午']};
const GUCHEN={春:['巳','丑'],夏:['申','辰'],秋:['亥','未'],冬:['寅','戌']};
const YOUDU={甲:'丑',己:'丑',乙:'子',庚:'子',丙:'寅',辛:'寅',丁:'巳',壬:'巳',戊:'申',癸:'申'};
const XUN_DING={甲子:'卯',甲戌:'丑',甲申:'亥',甲午:'酉',甲辰:'未',甲寅:'巳'};
const XUN_KONG={甲子:['戌','亥'],甲戌:['申','酉'],甲申:['午','未'],甲午:['辰','巳'],甲辰:['寅','卯'],甲寅:['子','丑']};
const FIXED={辰:['天罡','天罗'],戌:['天魁','地网'],申:['传送']};
function shensha(day,month,year,ming,nian){
  const g=day[0],z=day[1], tab={}; for(const x of D)tab[x]=[];
  const put=(zz,n,s)=>{ if(zz&&n)tab[zz].push([n,s]); };
  for(const zz in FIXED)for(const n of FIXED[zz])put(zz,n,'固');
  put(LU[g],'日禄','干'); put(YANG_REN[g],'羊刃','干'); put(chong(YANG_REN[g]),'飞刃','干'); put(DE[g],'日德','干');
  put(add(CS[g],10),'胎神','干');
  if(g==='戊'||g==='己')put(add(CS[g],10)==='午'?'子':'午','胎神','干');
  put(add(CS[g],8),'墓神','干');
  const gp=GUI_SHA[g]; put(gp[0],'贵人','干昼'); put(gp[1],'贵人','干夜');
  for(const [zz,src] of [[z,'日'],[month,'月'],[year,'年'],[ming,'命'],[nian,'行']]){
    if(!zz)continue; for(const nm of ['驿马','桃花','劫煞','灾煞','亡神','将星'])put(san(zz,nm),nm,src); }
  put(add(month,-2),'生气','月'); put(add(month,4),'死气','月'); put(add(month,3),'死神','月');
  put(add(month,-1),'血支','月'); put(XUEJI[month]||'','血忌','月'); put(add(month,6),'月破','月'); put(add(month,6),'大耗','月');
  put(add(month,2),'天医','月'); put(add(month,2),'天目','月');
  put(TIANMA[((ix(month)-ix('寅'))%6+6)%6],'天马','月');
  put(YUEYAN[month]||'','月厌','月'); put(GUANSHEN[SEASON[month]],'关神','月'); put(TIANXI[SEASON[month]],'天喜','月');
  put(add(month,4),'官符','月'); put(WANGWANG[month]||'','往亡','月'); put(add(month,8),'光怪','月'); put(TIANSHE[SEASON[month]],'天赦','月');
  for(const zz of SIFEI[SEASON[month]])put(zz,'四废','月');
  put(YOUDU[g],'游都','干'); put(chong(YOUDU[g]),'鲁都','干');
  const pd='寅申巳亥'.includes(z)?'酉':('子午卯酉'.includes(z)?'巳':'丑'); put(pd,'破碎','日');
  const pm='寅申巳亥'.includes(month)?'酉':('子午卯酉'.includes(month)?'巳':'丑'); put(pm,'月破碎','月·仅程度');
  if(year){ put(year,'太岁','年'); put(add(year,-1),'病符','年'); put(chong(year),'岁破','年'); put(add(year,2),'丧门','年');
    put(add(year,-2),'吊客','年'); const gc=GUCHEN[SEASON[year]]; put(gc[0],'孤辰','年'); put(gc[1],'寡宿','年'); }
  const xun=xunshou(day);
  if(XUN_DING[xun]){ put(XUN_DING[xun],'丁马','旬'); for(const zz of XUN_KONG[xun])put(zz,'旬空','旬'); }
  for(const zz of D){ const seen=new Set(); tab[zz]=tab[zz].filter(x=>{ const k=x.join('|'); if(seen.has(k))return false; seen.add(k); return true; }); }
  return tab;
}

/* ---------- 顶层：完整排盘 ---------- */
function paiPan(p){
  const day=p.day, jiang=p.jiang, shi=p.shi, month=p.jian||'', year=p.year||'', ming=p.ming||'', nian=p.nian||'';
  const tp=tianpan(jiang,shi), jb=jiangbu(day,shi,tp), sk=sike(day,tp), kg=kong(day), {chuan,mode,note}=sanchuan(day,jiang,shi);
  const ssh=shensha(day,month,year,ming,nian);
  const pos=Object.fromEntries(D.map(z=>[tp[z],z])); // 天盘神 → 地盘位
  const cell=z=>z?{zhi:z,jiang:jb.map[z]||'',lq:liuqin(day[0],z),cs:changsheng(day[0],z),
    sha:ssh[z]||[],di:pos[z]||'',kong:kg.includes(z)}:null;
  const benming=ming?cell(tp[ming]):null, xingnian=nian?cell(tp[nian]):null;
  return {
    day,jiang,shi,jian:month,year,ming,nian,xun:xunshou(day),kong:kg,
    tianpan:tp,jiangbu:jb,sike:[cell(sk[0]),cell(sk[1]),cell(sk[2]),cell(sk[3])],
    chuan:chuan.map(cell),mode,note,ge:geju(chuan),
    benming:{zhi:ming,shang:benming},xingnian:{zhi:nian,shang:xingnian},
    shensha:ssh,
    season:SEASON[month]||'',
    wangshuai:(()=>{ const g=WXG[day[0]], s=SEASON[month]; const wang={春:'木',夏:'火',秋:'金',冬:'水'}[s];
      return {dayGan:g,season:s,state:g===wang?'旺':SHENG[g]===wang?'休':KE[g]===wang?'囚':(KE[wang]===g?'死':'相')}; })()
  };
}

root.Liuren={D,GAN,JI,JIANG12,paiPan,tianpan,sike,jiangbu,kong,xunshou,xunGan,changsheng,liuqin,sanchuan,chu,geju,shensha,jianjiangFromDate,ganzhiFromDate,ganzhiFull,xingnian};
})(typeof window!=='undefined'?window:globalThis);
