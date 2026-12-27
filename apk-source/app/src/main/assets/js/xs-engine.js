/* 大六壬·玄枢 —— 排盘内核
 * 月将加时、四课三传（九宗门）、天将、旬空、遁干、神煞、年命、旺衰。
 * 所有计算离线完成；不依赖网络。
 */
(function (root) {
  'use strict';

  const ZHI = '子丑寅卯辰巳午未申酉戌亥'.split('');
  const GAN = '甲乙丙丁戊己庚辛壬癸'.split('');
  const JIAZI = [];
  for (let i = 0; i < 60; i++) JIAZI.push(GAN[i % 10] + ZHI[i % 12]);

  const zi = (z) => ZHI.indexOf(z);
  const gi = (g) => GAN.indexOf(g);
  const addZ = (z, n) => ZHI[((zi(z) + n) % 12 + 12) % 12];
  const addG = (g, n) => GAN[((gi(g) + n) % 10 + 10) % 10];
  const chong = (z) => addZ(z, 6);
  const liuhe = { 子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午' };
  const sanhe = { 申: '水', 子: '水', 辰: '水', 亥: '木', 卯: '木', 未: '木', 寅: '火', 午: '火', 戌: '火', 巳: '金', 酉: '金', 丑: '金' };
  const GAN_HE = { 甲: '己', 乙: '庚', 丙: '辛', 丁: '壬', 戊: '癸', 己: '甲', 庚: '乙', 辛: '丙', 壬: '丁', 癸: '戊' };
  const WX_MU = { 木: '未', 火: '戌', 土: '戌', 金: '丑', 水: '辰' };

  const WX_G = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
  const WX_Z = { 寅: '木', 卯: '木', 巳: '火', 午: '火', 申: '金', 酉: '金', 亥: '水', 子: '水', 辰: '土', 戌: '土', 丑: '土', 未: '土' };
  const SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
  const KE = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
  const BEI_SHENG = { 木: '水', 火: '木', 土: '火', 金: '土', 水: '金' };
  const BEI_KE = { 木: '金', 火: '水', 土: '木', 金: '火', 水: '土' };

  const JI = { 甲: '寅', 乙: '辰', 丙: '巳', 丁: '未', 戊: '巳', 己: '未', 庚: '申', 辛: '戌', 壬: '亥', 癸: '丑' };

  // 天乙贵人：昼贵、夜贵（甲戊庚牛羊，乙己鼠猴乡，丙丁猪鸡位，壬癸兔蛇藏，辛逢虎马）
  const GUI_REN = {
    甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'],
    乙: ['子', '申'], 己: ['子', '申'],
    丙: ['亥', '酉'], 丁: ['亥', '酉'],
    壬: ['卯', '巳'], 癸: ['卯', '巳'],
    辛: ['午', '寅']
  };

  const JIANG12 = ['贵人', '螣蛇', '朱雀', '六合', '勾陈', '青龙', '天空', '白虎', '太常', '玄武', '太阴', '天后'];
  const JIANG_ABBR = { 贵人: '贵', 螣蛇: '蛇', 朱雀: '雀', 六合: '合', 勾陈: '勾', 青龙: '龙', 天空: '空', 白虎: '虎', 太常: '常', 玄武: '玄', 太阴: '阴', 天后: '后' };
  const JIANG_GOOD = { 贵人: 1, 青龙: 1, 六合: 1, 太常: 1, 天后: 1 };
  const JIANG_BAD = { 螣蛇: 1, 朱雀: 0.6, 勾陈: 1, 天空: 1, 白虎: 1, 玄武: 1, 太阴: 0.2 };

  // 五行长生起点（六壬用五行长生，不分阴阳，一律顺行；水土同宫，土长生同水）
  const CS_START = { 木: '亥', 火: '寅', 土: '申', 金: '巳', 水: '申' };
  const CS12 = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养'];
  const YANG_GAN = { 甲: 1, 丙: 1, 戊: 1, 庚: 1, 壬: 1 };

  const LU = { 甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子' };
  const YANG_REN = { 甲: '卯', 乙: '辰', 丙: '午', 丁: '未', 戊: '午', 己: '未', 庚: '酉', 辛: '戌', 壬: '子', 癸: '丑' };
  const DE = { 甲: '寅', 乙: '申', 丙: '巳', 丁: '亥', 戊: '巳', 己: '寅', 庚: '申', 辛: '巳', 壬: '亥', 癸: '巳' };
  const WENCHANG = { 甲: '巳', 乙: '午', 丙: '申', 丁: '酉', 戊: '申', 己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯' };
  const TAI_SHEN = { 甲: '酉', 乙: '申', 丙: '子', 丁: '亥', 戊: '子', 己: '亥', 庚: '卯', 辛: '寅', 壬: '午', 癸: '巳' };
  const YOU_DU = { 甲: '丑', 乙: '子', 丙: '寅', 丁: '巳', 戊: '申', 己: '丑', 庚: '子', 辛: '寅', 壬: '巳', 癸: '申' };

  const MA = { 申: '寅', 子: '寅', 辰: '寅', 寅: '申', 午: '申', 戌: '申', 巳: '亥', 酉: '亥', 丑: '亥', 亥: '巳', 卯: '巳', 未: '巳' };
  const SAN = {
    申: { 驿马: '寅', 桃花: '酉', 劫煞: '巳', 灾煞: '午', 亡神: '亥', 将星: '子', 华盖: '辰' },
    子: { 驿马: '寅', 桃花: '酉', 劫煞: '巳', 灾煞: '午', 亡神: '亥', 将星: '子', 华盖: '辰' },
    辰: { 驿马: '寅', 桃花: '酉', 劫煞: '巳', 灾煞: '午', 亡神: '亥', 将星: '子', 华盖: '辰' },
    寅: { 驿马: '申', 桃花: '卯', 劫煞: '亥', 灾煞: '子', 亡神: '巳', 将星: '午', 华盖: '戌' },
    午: { 驿马: '申', 桃花: '卯', 劫煞: '亥', 灾煞: '子', 亡神: '巳', 将星: '午', 华盖: '戌' },
    戌: { 驿马: '申', 桃花: '卯', 劫煞: '亥', 灾煞: '子', 亡神: '巳', 将星: '午', 华盖: '戌' },
    巳: { 驿马: '亥', 桃花: '午', 劫煞: '寅', 灾煞: '卯', 亡神: '申', 将星: '酉', 华盖: '丑' },
    酉: { 驿马: '亥', 桃花: '午', 劫煞: '寅', 灾煞: '卯', 亡神: '申', 将星: '酉', 华盖: '丑' },
    丑: { 驿马: '亥', 桃花: '午', 劫煞: '寅', 灾煞: '卯', 亡神: '申', 将星: '酉', 华盖: '丑' },
    亥: { 驿马: '巳', 桃花: '子', 劫煞: '申', 灾煞: '酉', 亡神: '寅', 将星: '卯', 华盖: '未' },
    卯: { 驿马: '巳', 桃花: '子', 劫煞: '申', 灾煞: '酉', 亡神: '寅', 将星: '卯', 华盖: '未' },
    未: { 驿马: '巳', 桃花: '子', 劫煞: '申', 灾煞: '酉', 亡神: '寅', 将星: '卯', 华盖: '未' }
  };
  const XUE_JI = { 寅: '丑', 卯: '未', 辰: '寅', 巳: '申', 午: '卯', 未: '酉', 申: '辰', 酉: '戌', 戌: '巳', 亥: '亥', 子: '午', 丑: '子' };
  const WANG_WANG = { 寅: '寅', 卯: '巳', 辰: '申', 巳: '亥', 午: '卯', 未: '午', 申: '酉', 酉: '子', 戌: '辰', 亥: '未', 子: '戌', 丑: '丑' };
  const TIAN_MA = ['午', '申', '戌', '子', '寅', '辰'];
  const YUE_YAN = { 寅: '戌', 卯: '酉', 辰: '申', 巳: '未', 午: '午', 未: '巳', 申: '辰', 酉: '卯', 戌: '寅', 亥: '丑', 子: '子', 丑: '亥' };
  const GUAN_SHEN = { 春: '丑', 夏: '辰', 秋: '未', 冬: '戌' };
  const TIAN_XI = { 春: '戌', 夏: '丑', 秋: '辰', 冬: '未' };
  const TIAN_SHE = { 春: '寅', 夏: '午', 秋: '申', 冬: '子' };
  const SI_FEI = { 春: ['申', '酉'], 夏: ['亥', '子'], 秋: ['寅', '卯'], 冬: ['巳', '午'] };
  const GU_CHEN = { 春: ['巳', '丑'], 夏: ['申', '辰'], 秋: ['亥', '未'], 冬: ['寅', '戌'] };
  const XUN_DING = { 甲子: '卯', 甲戌: '丑', 甲申: '亥', 甲午: '酉', 甲辰: '未', 甲寅: '巳' };
  const XUN_WEI = { 甲子: '酉', 甲戌: '未', 甲申: '巳', 甲午: '卯', 甲辰: '丑', 甲寅: '亥' };
  const SAN_XING = { 子: '卯', 卯: '子', 寅: '巳', 巳: '申', 申: '寅', 丑: '戌', 戌: '未', 未: '丑', 辰: '辰', 午: '午', 酉: '酉', 亥: '亥' };

  const JIE_JIAN = { 立春: '寅', 惊蛰: '卯', 清明: '辰', 立夏: '巳', 芒种: '午', 小暑: '未', 立秋: '申', 白露: '酉', 寒露: '戌', 立冬: '亥', 大雪: '子', 小寒: '丑' };
  const QI_JIANG = { 雨水: '亥', 春分: '戌', 谷雨: '酉', 小满: '申', 夏至: '未', 大暑: '午', 处暑: '巳', 秋分: '辰', 霜降: '卯', 小雪: '寅', 冬至: '丑', 大寒: '子' };
  const JIE_NAMES = Object.keys(JIE_JIAN);
  const QI_NAMES = Object.keys(QI_JIANG);

  const SEASON = { 寅: '春', 卯: '春', 辰: '春', 巳: '夏', 午: '夏', 未: '夏', 申: '秋', 酉: '秋', 戌: '秋', 亥: '冬', 子: '冬', 丑: '冬' };

  /* ---------------- 历法 ---------------- */
  function jdn(y, m, d) {
    const a = Math.floor((14 - m) / 12);
    const yy = y + 4800 - a;
    const mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  function dayGZ(y, m, d) {
    const n = ((jdn(y, m, d) - jdn(2000, 1, 7)) % 60 + 60) % 60;
    return GAN[n % 10] + ZHI[n % 12];
  }
  function jdnToDate(n) {
    // Gregorian from JDN (Fliegel-Van Flandern)
    let l = n + 68569;
    const n4 = Math.floor(l / 146097);
    l -= Math.floor((146097 * n4) / 4);
    const i = Math.floor((4000 * (l + 1)) / 1461001);
    l = l - Math.floor((1461 * i) / 4) + 31;
    const j = Math.floor((80 * l) / 2447);
    const d = l - Math.floor((2447 * j) / 80);
    l = Math.floor(j / 11);
    const m = j + 2 - 12 * l;
    const y = 100 * (n4 - 49) + i + l;
    return { y, m, d };
  }
  const pad = (n) => (n < 10 ? '0' : '') + n;

  const TERM_INDEX = {};
  function termsForYear(y) {
    if (TERM_INDEX[y] !== undefined) return TERM_INDEX[y];
    const table = (root && root.JIEQI_DATA) || {};
    const raw = table[y] || table[String(y)] || null;
    TERM_INDEX[y] = raw ? raw.map((it) => ({ m: it[0], d: it[1], h: it[2], min: it[3], name: it[4] })) : null;
    return TERM_INDEX[y];
  }
  function allTermsAround(y) {
    const out = [];
    for (let yy = y - 1; yy <= y + 1; yy++) {
      const list = termsForYear(yy);
      if (list) for (const t of list) out.push({ y: yy, m: t.m, d: t.d, h: t.h, min: t.min, name: t.name });
    }
    out.sort((a, b) => (a.y * 100000000 + a.m * 1000000 + a.d * 10000 + a.h * 100 + a.min) - (b.y * 100000000 + b.m * 1000000 + b.d * 10000 + b.h * 100 + b.min));
    return out;
  }
  function dtVal(y, m, d, h, min) { return y * 100000000 + m * 1000000 + d * 10000 + h * 100 + min; }
  function findTerms(y, m, d, h, min) {
    const list = allTermsAround(y);
    const v = dtVal(y, m, d, h, min);
    const ctx = { prev: null, next: null, prevJie: null, prevQi: null, list };
    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      const tv = dtVal(t.y, t.m, t.d, t.h, t.min);
      if (tv <= v) {
        ctx.prev = t;
        if (JIE_JIAN[t.name]) ctx.prevJie = t;
        if (QI_JIANG[t.name]) ctx.prevQi = t;
      } else { ctx.next = t; break; }
    }
    return ctx;
  }
  function shiftDate(y, m, d, addDays) {
    const n = jdn(y, m, d) + addDays;
    return jdnToDate(n);
  }

  function calcCalendar(y, m, d, h, min, opts) {
    opts = opts || {};
    const notes = [];
    let cy = y, cm = m, cd = d, ch = h, cmin = min;

    // 真太阳时：经度差 + 均时差
    let offsetMin = 0;
    if (opts.trueSolar) {
      const tz = (opts.tzOffsetMin === undefined || opts.tzOffsetMin === null) ? -new Date(y, m - 1, d, h, min).getTimezoneOffset() : opts.tzOffsetMin;
      const stdLon = tz / 4; // 15° per hour
      const lon = (opts.longitude === undefined || opts.longitude === null || opts.longitude === '') ? stdLon : Number(opts.longitude);
      const doy = jdn(y, m, d) - jdn(y, 1, 1) + 1;
      const B = 2 * Math.PI * (doy - 81) / 364;
      const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
      offsetMin = (lon - stdLon) * 4 + eot;
      const total = h * 60 + min + offsetMin;
      const deltaDays = Math.floor(total / 1440);
      let rem = total - deltaDays * 1440;
      const nd = shiftDate(y, m, d, deltaDays);
      cy = nd.y; cm = nd.m; cd = nd.d;
      ch = Math.floor(rem / 60); cmin = Math.round(rem % 60);
      if (cmin >= 60) { cmin -= 60; ch += 1; }
      if (ch >= 24) { ch -= 24; const nd2 = shiftDate(cy, cm, cd, 1); cy = nd2.y; cm = nd2.m; cd = nd2.d; }
      notes.push('真太阳时校正 ' + (offsetMin >= 0 ? '+' : '') + offsetMin.toFixed(1) + ' 分钟（经度 ' + lon.toFixed(1) + '°，均时差）');
    }

    const terms = findTerms(cy, cm, cd, ch, cmin);
    const prev = terms.prev;

    // 年柱：立春为界
    const lichun = allTermsAround(cy).find((t) => t.name === '立春' && t.y === cy) || allTermsAround(cy - 1).find((t) => t.name === '立春' && t.y === cy - 1);
    let yearForPillar = cy;
    if (lichun) {
      const lv = dtVal(lichun.y, lichun.m, lichun.d, lichun.h, lichun.min);
      if (dtVal(cy, cm, cd, ch, cmin) < lv) yearForPillar = cy - 1;
    }
    const yGan = GAN[((yearForPillar - 4) % 10 + 10) % 10];
    const yZhi = ZHI[((yearForPillar - 4) % 12 + 12) % 12];

    // 月建：以「节」为界；月干：五虎遁
    let jian = terms.prevJie && JIE_JIAN[terms.prevJie.name] ? JIE_JIAN[terms.prevJie.name] : null;
    if (!jian) {
      const fallback = { 1: '丑', 2: '寅', 3: '卯', 4: '辰', 5: '巳', 6: '午', 7: '未', 8: '申', 9: '酉', 10: '戌', 11: '亥', 12: '子' };
      jian = fallback[cm];
      notes.push('节气表缺失，月建按公历月估算');
    }
    const tigerBase = { 甲: 2, 己: 2, 乙: 4, 庚: 4, 丙: 6, 辛: 6, 丁: 8, 壬: 8, 戊: 0, 癸: 0 }[yGan];
    const mOff = (zi(jian) - zi('寅') + 12) % 12;
    const mGan = GAN[(tigerBase + mOff) % 10];

    // 月将：以「中气」为界
    let jiang = terms.prevQi && QI_JIANG[terms.prevQi.name] ? QI_JIANG[terms.prevQi.name] : null;
    if (!jiang) {
      const fallback = { 1: '子', 2: '亥', 3: '戌', 4: '酉', 5: '申', 6: '未', 7: '午', 8: '巳', 9: '辰', 10: '卯', 11: '寅', 12: '丑' };
      jiang = fallback[cm];
    }

    // 时支
    const shi = ZHI[Math.floor(((ch % 24) + 1) / 2) % 12];

    // 日柱：夜子时进位（23:00-23:59 算次日日柱）
    let dayDate = { y: cy, m: cm, d: cd };
    if (opts.yezi && ch === 23) {
      dayDate = shiftDate(cy, cm, cd, 1);
      notes.push('夜子时：日柱进为次日');
    }
    const dGZ = dayGZ(dayDate.y, dayDate.m, dayDate.d);
    const dGan = dGZ[0], dZhi = dGZ[1];

    // 时柱：五鼠遁（基于（进位后的）日干）
    const ratBase = { 甲: 0, 己: 0, 乙: 2, 庚: 2, 丙: 4, 辛: 4, 丁: 6, 壬: 6, 戊: 8, 癸: 8 }[dGan];
    const hGan = GAN[(ratBase + zi(shi)) % 10];
    const hourGZ = hGan + shi;

    const xunOffset = (zi(dZhi) - gi(dGan) + 12) % 12;
    const xun = '甲' + ZHI[xunOffset];
    const kong = addZ(ZHI[xunOffset], 10) + addZ(ZHI[xunOffset], 11);

    return {
      input: { y, m, d, h, min, trueSolar: !!opts.trueSolar, yezi: !!opts.yezi, longitude: opts.longitude, tzOffsetMin: opts.tzOffsetMin },
      correct: { y: cy, m: cm, d: cd, h: ch, min: cmin, offsetMin },
      sizhu: {
        year: yGan + yZhi, month: mGan + jian, day: dGZ, hour: hourGZ,
        yearGan: yGan, yearZhi: yZhi, monthGan: mGan, monthZhi: jian, dayGan: dGan, dayZhi: dZhi, hourGan: hGan, hourZhi: shi
      },
      jian, jiang, shi,
      xun, kong: [kong[0], kong[1]],
      prevTerm: prev ? { name: prev.name, y: prev.y, m: prev.m, d: prev.d, h: prev.h, min: prev.min } : null,
      nextTerm: terms.next ? { name: terms.next.name, y: terms.next.y, m: terms.next.m, d: terms.next.d, h: terms.next.h, min: terms.next.min } : null,
      season: SEASON[jian] || '',
      notes
    };
  }

  /* ---------------- 关系 ---------------- */
  function sheng(a, b) { return SHENG[a] === b; }
  function ke(a, b) { return KE[a] === b; }
  function beisheng(a) { return BEI_SHENG[a]; }
  function beike(a) { return BEI_KE[a]; }
  function liuqin(dayGan, zhi) {
    const gw = WX_G[dayGan], zw = WX_Z[zhi];
    if (gw === zw) return '兄弟';
    if (SHENG[gw] === zw) return '子孙';
    if (SHENG[zw] === gw) return '父母';
    if (KE[gw] === zw) return '妻财';
    if (KE[zw] === gw) return '官鬼';
    return '';
  }
  function changsheng(dayGan, zhi) {
    const wx = WX_G[dayGan];
    const start = zi(CS_START[wx]);
    const off = ((zi(zhi) - start) % 12 + 12) % 12;
    return CS12[off];
  }
  function isYangGan(g) { return !!YANG_GAN[g]; }
  function isYangZhi(z) { return zi(z) % 2 === 0; }
  function xingOf(z) { return SAN_XING[z] === z ? chong(z) : SAN_XING[z]; }
  function isSelfXing(z) { return SAN_XING[z] === z; }

  function wangShuai(dayGan, jian) {
    const mw = WX_Z[jian] || '土';
    const gw = WX_G[dayGan];
    let state;
    if (gw === mw) state = '旺';
    else if (SHENG[mw] === gw) state = '相';
    else if (SHENG[gw] === mw) state = '休';
    else if (KE[gw] === mw) state = '囚';
    else state = '死';
    return { monthWx: mw, dayWx: gw, state };
  }

  /* ---------------- 排盘 ---------------- */
  function tianpan(jiang, shi) {
    const map = {}, inv = {};
    const off = (zi(jiang) - zi(shi) + 12) % 12;
    for (let i = 0; i < 12; i++) {
      const d = ZHI[i], t = ZHI[(i + off) % 12];
      map[d] = t; inv[t] = d;
    }
    return { map, inv, off };
  }

  function xunGan(dayGZ, zhi) {
    const xun = xunShouOf(dayGZ);
    const off = (zi(zhi) - zi(xun[1]) + 12) % 12;
    if (off >= 10) return '';
    return GAN[off];
  }
  function xunShouOf(dayGZ) {
    const g = dayGZ[0], z = dayGZ[1];
    const off = (zi(z) - gi(g) + 12) % 12;
    return '甲' + ZHI[off];
  }

  function jiangBu(dayGan, shi, tp) {
    const day = ['卯', '辰', '巳', '午', '未', '申'].indexOf(shi) >= 0;
    const pair = GUI_REN[dayGan];
    const gui = day ? pair[0] : pair[1];
    const pos = tp.inv[gui];
    const fwd = ['亥', '子', '丑', '寅', '卯', '辰'].indexOf(pos) >= 0;
    const map = {};
    for (let n = 0; n < 12; n++) {
      const p = ZHI[((zi(pos) + (fwd ? n : -n)) % 12 + 12) % 12];
      map[tp.map[p]] = JIANG12[n];
    }
    return { map, gui, pos, dir: fwd ? '顺' : '逆', day };
  }

  function fourLessons(dayGan, dayZhi, tp) {
    const a = tp.map[JI[dayGan]];
    const b = tp.map[a];
    const c = tp.map[dayZhi];
    const d = tp.map[c];
    return [
      { idx: 1, name: '干上', lower: dayGan, lowerWx: WX_G[dayGan], upper: a, lowerIsGan: true },
      { idx: 2, name: '干阴', lower: a, lowerWx: WX_Z[a], upper: b },
      { idx: 3, name: '支上', lower: dayZhi, lowerWx: WX_Z[dayZhi], upper: c },
      { idx: 4, name: '支阴', lower: c, lowerWx: WX_Z[c], upper: d }
    ];
  }

  function shehaiDepth(cand, tp) {
    // 天盘用神从所临地盘，顺数至本家，计途中地盘克用神者
    const pos = tp.inv[cand];
    const n = (zi(cand) - zi(pos) + 12) % 12;
    let cnt = 0;
    for (let k = 1; k <= n; k++) {
      const z = ZHI[(zi(pos) + k) % 12];
      if (ke(WX_Z[z], WX_Z[cand])) cnt++;
    }
    return cnt;
  }

  function pickByShehai(dayGan, dayZhi, tp, cands) {
    const uniq = [...new Set(cands)];
    if (uniq.length === 1) return { pick: uniq[0], note: '' };
    const depths = {};
    for (const c of uniq) depths[c] = shehaiDepth(c, tp);
    const max = Math.max(...uniq.map((c) => depths[c]));
    let pool = uniq.filter((c) => depths[c] === max);
    if (pool.length === 1) return { pick: pool[0], note: '涉害深者' };
    const meng = pool.filter((c) => ['寅', '申', '巳', '亥'].includes(tp.inv[c]));
    if (meng.length) pool = meng;
    else {
      const zhong = pool.filter((c) => ['子', '午', '卯', '酉'].includes(tp.inv[c]));
      if (zhong.length) pool = zhong;
    }
    if (pool.length === 1) return { pick: pool[0], note: '孟仲季取' };
    const gu = tp.map[JI[dayGan]];
    const zhi = tp.map[dayZhi];
    const pref = isYangGan(dayGan) ? gu : zhi;
    if (pool.includes(pref)) return { pick: pref, note: '刚干取干上，柔干取支上' };
    return { pick: pool[0], note: '' };
  }

  function chooseYong(dayGan, dayZhi, tp) {
    const sk = fourLessons(dayGan, dayZhi, tp);
    const zei = [], kk = [];
    for (const x of sk) {
      if (ke(x.lowerWx, WX_Z[x.upper])) zei.push(x.upper);       // 下贼上
      if (ke(WX_Z[x.upper], x.lowerWx)) kk.push(x.upper);        // 上克下
    }
    const resolveMulti = (cands, baseName) => {
      const uniq = [...new Set(cands)];
      if (uniq.length === 1) return { pick: uniq[0], method: baseName, keti: zei.length ? '重审' : '元首', sub: '' };
      const bi = uniq.filter((c) => isYangZhi(c) === isYangGan(dayGan));
      if (bi.length === 1) return { pick: bi[0], method: '比用', keti: '知一', sub: '' };
      const pool = bi.length ? bi : uniq;
      const sh = pickByShehai(dayGan, dayZhi, tp, pool);
      return { pick: sh.pick, method: '涉害', keti: '涉害', sub: sh.note };
    };
    const withKeti = (r, keti, sub) => Object.assign({}, r, { method: keti, keti, sub: r.sub ? (sub + '·' + r.sub) : sub });

    // 伏吟：有克仍以贼克取用，课体记伏吟
    if (tp.off === 0) {
      if (zei.length || kk.length) {
        return withKeti(resolveMulti(zei.length ? zei : kk, '贼克'), '伏吟', '有克');
      }
      const gu = tp.map[JI[dayGan]], zhi = tp.map[dayZhi];
      const first = isYangGan(dayGan) ? gu : zhi; // 自任 / 自信
      return { pick: first, method: '伏吟', keti: '伏吟', sub: isYangGan(dayGan) ? '自任' : '自信' };
    }
    // 返吟：有克仍以贼克取用，课体记返吟
    if (tp.off === 6) {
      if (zei.length || kk.length) {
        return withKeti(resolveMulti(zei.length ? zei : kk, '贼克'), '返吟', '有克');
      }
      return { pick: MA[dayZhi], method: '返吟', keti: '返吟', sub: '无亲' };
    }

    if (zei.length) return resolveMulti(zei, '贼克');
    if (kk.length) return resolveMulti(kk, '贼克');

    // 八专：干支同位，四课仅两课（先于遥克）
    if (JI[dayGan] === dayZhi) {
      const gu = tp.map[JI[dayGan]];
      const first = isYangGan(dayGan) ? addZ(gu, 2) : addZ(sk[3].upper, -2);
      return { pick: first, method: '八专', keti: '八专', sub: isYangGan(dayGan) ? '刚日顺三' : '柔日逆三' };
    }
    // 遥克：上神克日干为蒿矢；日干克上神为弹射
    const ups = sk.slice(1).map((x) => x.upper);
    const hao = [...new Set(ups.filter((u) => ke(WX_Z[u], WX_G[dayGan])))];
    const tan = [...new Set(ups.filter((u) => ke(WX_G[dayGan], WX_Z[u])))];
    if (hao.length || tan.length) {
      const arr = hao.length ? hao : tan;
      const kind = hao.length ? '蒿矢' : '弹射';
      if (arr.length === 1) return { pick: arr[0], method: '遥克', keti: '遥克', sub: kind };
      const bi = arr.filter((c) => isYangZhi(c) === isYangGan(dayGan));
      if (bi.length === 1) return { pick: bi[0], method: '遥克', keti: '遥克', sub: kind + '·比用' };
      const sh = pickByShehai(dayGan, dayZhi, tp, bi.length ? bi : arr);
      return { pick: sh.pick, method: '遥克', keti: '遥克', sub: kind + '·涉害' };
    }
    // 别责：四课不全（上神去重少于四）
    const upsAll = sk.map((x) => x.upper);
    if ([...new Set(upsAll)].length < 4) {
      const first = isYangGan(dayGan)
        ? tp.map[JI[GAN_HE[dayGan]]]
        : addZ(dayZhi, 4);
      return { pick: first, method: '别责', keti: '别责', sub: isYangGan(dayGan) ? '刚日干合' : '柔日支前三合' };
    }
    // 昴星
    if (isYangGan(dayGan)) {
      return { pick: tp.map['酉'], method: '昴星', keti: '昴星', sub: '虎视' };
    }
    return { pick: tp.inv['酉'], method: '昴星', keti: '昴星', sub: '冬蛇掩目' };
  }

  function sanChuan(dayGan, dayZhi, tp, chosen) {
    const c1 = chosen.pick;
    let c2, c3;
    const gu = tp.map[JI[dayGan]], zhi = tp.map[dayZhi];
    if (chosen.method === '伏吟') {
      if (isSelfXing(c1)) {
        // 初传自刑：转用另一课（干上/支上），末传再刑（自刑取冲）
        c2 = (c1 === gu) ? zhi : gu;
      } else {
        c2 = SAN_XING[c1];
      }
      c3 = isSelfXing(c2) ? chong(c2) : SAN_XING[c2];
    } else if (chosen.method === '返吟') {
      if (chosen.sub === '无亲') { c2 = zhi; c3 = gu; }
      else { c2 = tp.map[c1]; c3 = tp.map[c2]; }
    } else if (chosen.method === '八专' || chosen.method === '别责') {
      c2 = gu; c3 = gu;
    } else if (chosen.keti === '昴星') {
      if (chosen.sub === '虎视') { c2 = zhi; c3 = gu; } else { c2 = gu; c3 = zhi; }
    } else {
      c2 = tp.map[c1]; c3 = tp.map[c2];
    }
    return [c1, c2, c3];
  }

  const KETI_INFO = {
    元首: { nature: '上克下，事顺而正', level: '平' },
    重审: { nature: '下贼上，事须再议', level: '平' },
    知一: { nature: '比用取一，事在两可', level: '平' },
    涉害: { nature: '涉害取用，事多迟滞', level: '滞' },
    遥克: { nature: '遥相克应，力不切身', level: '滞' },
    昴星: { nature: '昴星静守，宜退不宜进', level: '滞' },
    别责: { nature: '别责取用，事出旁枝', level: '滞' },
    八专: { nature: '八专同位，事多偏党', level: '滞' },
    伏吟: { nature: '伏吟不动，事主静守', level: '滞' },
    返吟: { nature: '返吟反复，事多更变', level: '滞' }
  };

  function buildShenSha(dayGan, dayZhi, jian, yearZhi, ming, nian, xun, kong) {
    const tab = {};
    for (const z of ZHI) tab[z] = [];
    const put = (z, name, src) => { if (z && ZHI.includes(z)) tab[z].push({ name, src }); };

    put('辰', '天罡', '固'); put('辰', '天罗', '固');
    put('戌', '天魁', '固'); put('戌', '地网', '固');
    put('申', '传送', '固');

    put(LU[dayGan], '日禄', '干');
    put(YANG_REN[dayGan], '羊刃', '干');
    put(chong(YANG_REN[dayGan]), '飞刃', '干');
    put(DE[dayGan], '日德', '干');
    put(WENCHANG[dayGan], '文昌', '干');
    put(TAI_SHEN[dayGan], '胎神', '干');
    put(WX_MU[WX_G[dayGan]], '墓神', '干');
    put(YOU_DU[dayGan], '游都', '干');
    put(chong(YOU_DU[dayGan]), '鲁都', '干');

    const pair = GUI_REN[dayGan];
    put(pair[0], '贵人', '昼贵');
    put(pair[1], '贵人', '夜贵');

    for (const [z, src] of [[dayZhi, '日'], [jian, '月'], [yearZhi, '年'], [ming, '命'], [nian, '行']]) {
      if (!z) continue;
      const s = SAN[z];
      if (!s) continue;
      for (const nm of ['驿马', '桃花', '劫煞', '灾煞', '亡神', '将星', '华盖']) put(s[nm], nm, src);
    }

    if (jian) {
      put(addZ(jian, -2), '生气', '月');
      put(addZ(jian, 4), '死气', '月');
      put(addZ(jian, 3), '死神', '月');
      put(addZ(jian, -1), '血支', '月');
      put(XUE_JI[jian], '血忌', '月');
      put(addZ(jian, 6), '月破', '月');
      put(addZ(jian, 6), '大耗', '月');
      put(addZ(jian, 2), '天医', '月');
      put(addZ(jian, 2), '天目', '月');
      put(TIAN_MA[((zi(jian) - zi('寅')) % 6 + 6) % 6], '天马', '月');
      put(YUE_YAN[jian], '月厌', '月');
      const s = SEASON[jian] || '';
      put(GUAN_SHEN[s], '关神', '月');
      put(TIAN_XI[s], '天喜', '月');
      put(addZ(jian, 4), '官符', '月');
      put(WANG_WANG[jian], '往亡', '月');
      put(addZ(jian, 8), '光怪', '月');
      put(TIAN_SHE[s], '天赦', '月');
      for (const z of (SI_FEI[s] || [])) put(z, '四废', '月');
      const pd = ['寅', '申', '巳', '亥'].includes(dayZhi) ? '酉' : (['子', '午', '卯', '酉'].includes(dayZhi) ? '巳' : '丑');
      put(pd, '破碎', '日');
      const pm = ['寅', '申', '巳', '亥'].includes(jian) ? '酉' : (['子', '午', '卯', '酉'].includes(jian) ? '巳' : '丑');
      put(pm, '月破碎', '月');
    }

    if (yearZhi) {
      put(yearZhi, '太岁', '年');
      put(addZ(yearZhi, -1), '病符', '年');
      put(chong(yearZhi), '岁破', '年');
      put(addZ(yearZhi, 2), '丧门', '年');
      put(addZ(yearZhi, -2), '吊客', '年');
      const s = SEASON[yearZhi] || '春';
      const gc = GU_CHEN[s] || [];
      put(gc[0], '孤辰', '年');
      put(gc[1], '寡宿', '年');
    }

    if (XUN_DING[xun]) {
      put(XUN_DING[xun], '丁马', '旬');
      for (const z of kong) put(z, '旬空', '旬');
      put(XUN_WEI[xun], '闭口', '旬');
    }

    for (const z of ZHI) {
      const seen = new Set();
      tab[z] = tab[z].filter((x) => {
        const k = x.name + '|' + x.src;
        if (seen.has(k)) return false;
        seen.add(k); return true;
      });
    }
    return tab;
  }

  function makeCell(zhi, pan, extra) {
    const jb = pan.jiangbu;
    return Object.assign({
      zhi,
      di: pan.inv[zhi],
      jiang: jb.map[zhi] || '',
      jiangAbbr: JIANG_ABBR[jb.map[zhi]] || '',
      gan: xunGan(pan.day, zhi),
      lq: liuqin(pan.dayGan, zhi),
      cs: changsheng(pan.dayGan, zhi),
      wx: WX_Z[zhi],
      kong: pan.kong.includes(zhi),
      sha: pan.shensha[zhi] || []
    }, extra || {});
  }

  function qiPan(opts) {
    opts = opts || {};
    let dayGan, dayZhi, jiang, shi, jian, yearZhi;
    let cal = null;

    if (opts.manual && opts.day) {
      // 手排 / 古案复盘：只给日柱、月将、时支、月建
      dayGan = opts.day[0]; dayZhi = opts.day[1];
      jiang = opts.jiang; shi = opts.shi; jian = opts.jian || opts.jiang || '子';
      yearZhi = opts.yearZhi || '';
      const xunOff = (zi(dayZhi) - gi(dayGan) + 12) % 12;
      cal = {
        sizhu: { day: dayGan + dayZhi, year: opts.yearGZ || '', month: '', hour: (opts.hourGZ || '') },
        jian, jiang, shi,
        xun: '甲' + ZHI[xunOff],
        kong: [ZHI[(xunOff + 10) % 12], ZHI[(xunOff + 11) % 12]],
        season: SEASON[jian] || '',
        notes: ['手排盘（古案复盘），月建仅用于旺衰神煞参考'],
        manual: true
      };
    } else {
      const now = opts.date || {};
      cal = calcCalendar(
        now.y, now.m, now.d, now.h, now.min,
        { trueSolar: opts.trueSolar, longitude: opts.longitude, yezi: opts.yezi, tzOffsetMin: opts.tzOffsetMin }
      );
      dayGan = cal.sizhu.dayGan; dayZhi = cal.sizhu.dayZhi;
      jiang = opts.jiang || cal.jiang;
      shi = opts.shi || cal.shi;
      jian = opts.jian || cal.jian;
      yearZhi = cal.sizhu.yearZhi;
    }

    // 手排校正：可单独覆盖四柱、月建、月将、太岁
    if (opts.override) {
      const ov = opts.override;
      const sz = cal.sizhu || (cal.sizhu = {});
      const touched = [];
      const validGZ = (g) => typeof g === 'string' && /^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]$/.test(g);
      const validZ = (z) => typeof z === 'string' && ZHI.includes(z);
      const setGZ = (prefix, gz) => {
        sz[prefix] = gz;
        sz[prefix + 'Gan'] = gz[0];
        sz[prefix + 'Zhi'] = gz[1];
      };
      if (validGZ(ov.dayGZ)) {
        dayGan = ov.dayGZ[0]; dayZhi = ov.dayGZ[1];
        setGZ('day', ov.dayGZ); touched.push('日柱' + ov.dayGZ);
      }
      if (validGZ(ov.hourGZ)) {
        setGZ('hour', ov.hourGZ); shi = ov.hourGZ[1]; touched.push('时柱' + ov.hourGZ);
      }
      if (validGZ(ov.yearGZ)) {
        setGZ('year', ov.yearGZ); yearZhi = ov.yearGZ[1]; touched.push('年柱' + ov.yearGZ);
      }
      if (validGZ(ov.monthGZ)) {
        setGZ('month', ov.monthGZ); jian = ov.monthGZ[1]; touched.push('月柱' + ov.monthGZ);
      } else if (validGZ(ov.yearGZ) && sz.yearGan) {
        // 年柱校正后，月干随五虎遁调整
        const tigerBase = { 甲: 2, 己: 2, 乙: 4, 庚: 4, 丙: 6, 辛: 6, 丁: 8, 壬: 8, 戊: 0, 癸: 0 }[sz.yearGan];
        const mg = GAN[(tigerBase + (zi(jian) - zi('寅') + 12) % 12) % 10];
        sz.month = mg + jian;
        sz.monthGan = mg;
        sz.monthZhi = jian;
      }
      if (validZ(ov.jian)) {
        jian = ov.jian;
        if (!validGZ(ov.monthGZ)) {
          // 仅改月建：按月建与年干以五虎遁重排月柱
          const yg = sz.yearGan || cal.sizhu.yearGan || '甲';
          const tigerBase = { 甲: 2, 己: 2, 乙: 4, 庚: 4, 丙: 6, 辛: 6, 丁: 8, 壬: 8, 戊: 0, 癸: 0 }[yg];
          const mg = GAN[(tigerBase + (zi(jian) - zi('寅') + 12) % 12) % 10];
          sz.month = mg + jian;
          sz.monthGan = mg;
        }
        sz.monthZhi = jian;
        touched.push('月建' + jian);
      }
      if (validZ(ov.jiang)) { jiang = ov.jiang; touched.push('月将' + jiang); }
      if (validZ(ov.shi)) {
        shi = ov.shi;
        if (sz.hour) sz.hour = (sz.hour[0] || '') + shi;
        sz.hourZhi = shi; touched.push('时支' + shi);
      }
      if (validZ(ov.taishui)) { yearZhi = ov.taishui; touched.push('太岁' + yearZhi); }
      cal.jian = jian; cal.jiang = jiang; cal.shi = shi;
      if (touched.length) {
        cal.notes = (cal.notes || []).concat(['手排校正：' + touched.join('、') + '，旺衰神煞按校正后干支推算']);
        cal.manualOverride = true;
      }
    }

    const tp = tianpan(jiang, shi);
    const jb = jiangBu(dayGan, shi, tp);
    const sk = fourLessons(dayGan, dayZhi, tp);
    const xun = xunShouOf(dayGan + dayZhi);
    const kong = [ZHI[(zi(xun[1]) + 10) % 12], ZHI[(zi(xun[1]) + 11) % 12]];
    cal.xun = xun;
    cal.kong = kong.slice();
    const chosen = chooseYong(dayGan, dayZhi, tp);
    const chuanZ = sanChuan(dayGan, dayZhi, tp, chosen);

    const pan = {
      cal,
      dayGan, dayZhi, day: dayGan + dayZhi,
      jiang, shi, jian, yearZhi, taishui: yearZhi,
      ming: opts.ming || '', nian: opts.nian || '', sex: opts.sex || '男', birthYear: opts.birthYear || '',
      category: opts.category || '通用', question: opts.question || '',
      xun, kong,
      tp: tp.map, inv: tp.inv, off: tp.off,
      jiangbu: jb,
      sike: sk,
      shensha: null,
      chuan: [],
      chosen,
      keti: chosen.keti, ketiSub: chosen.sub, method: chosen.method,
      wangshuai: wangShuai(dayGan, jian),
      season: SEASON[jian] || ''
    };
    pan.shensha = buildShenSha(dayGan, dayZhi, jian, yearZhi, pan.ming, pan.nian, xun, kong);

    pan.sikeCells = sk.map((s) => makeCell(s.upper, pan, { lower: s.lower, lowerWx: s.lowerWx, lowerIsGan: !!s.lowerIsGan, lesson: s.name }));
    pan.chuan = chuanZ.map((z, i) => makeCell(z, pan, { idx: i, label: ['初传', '中传', '末传'][i] }));
    pan.chuanRaw = chuanZ;

    // 年命上神
    if (pan.ming && ZHI.includes(pan.ming)) {
      const z = pan.tp[pan.ming];
      pan.benming = { zhi: pan.ming, shang: makeCell(z, pan) };
    }
    if (pan.nian && ZHI.includes(pan.nian)) {
      const z = pan.tp[pan.nian];
      pan.xingnian = { zhi: pan.nian, shang: makeCell(z, pan) };
    }

    pan.ketiInfo = KETI_INFO[pan.keti] || { nature: '', level: '平' };
    return pan;
  }

  /* ---------------- 年命 ---------------- */
  function xingNian(ming, taishui, sex, birthYear, curYear) {
    if (!ZHI.includes(ming) || !ZHI.includes(taishui)) return null;
    const male = sex !== '女';
    const zhiB = male
      ? ZHI[((zi('寅') + zi(taishui) - zi(ming)) % 12 + 12) % 12]
      : ZHI[((zi('申') + zi(ming) - zi(taishui)) % 12 + 12) % 12];
    const by = parseInt(birthYear, 10), cy = parseInt(curYear, 10);
    if (by > 1900 && by <= cy + 1 && !isNaN(by)) {
      const age = cy - by + 1;
      const gan = male ? GAN[((gi('丙') + age - 1) % 10 + 10) % 10] : GAN[((gi('壬') - (age - 1)) % 10 + 10) % 10];
      const zhiA = male ? ZHI[((zi('寅') + age - 1) % 12 + 12) % 12] : ZHI[((zi('申') - (age - 1)) % 12 + 12) % 12];
      return { zhi: zhiA, gan, full: gan + zhiA, age, method: '出生年虚岁', agree: zhiA === zhiB, zhiB };
    }
    return { zhi: zhiB, gan: '', full: zhiB, age: null, method: '本命+太岁', zhiB };
  }

  /* ---------------- 导出 ---------------- */
  root.XS = {
    ZHI, GAN, JIAZI, JIANG12, JIANG_ABBR, JIANG_GOOD, JIANG_BAD,
    zi, gi, addZ, chong, liuhe, sanhe, WX_G, WX_Z, SHENG, KE, JI,
    sheng, ke, liuqin, changsheng, wangShuai, xingOf,
    jdn, dayGZ, calcCalendar, qiPan, tianpan, xunGan, xunShouOf, xingNian,
    KETI_INFO, CS12, LU, YANG_REN, DE, MA, SAN, SEASON
  };
})(typeof window !== 'undefined' ? window : globalThis);
