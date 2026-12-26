#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""47 案例归纳（原 48；v2 补漏版，2026-12-26）

从 2818 案（cases.js）抽「字→象」与「组合→象」，按十四门归类。

两路并集（A∪B，按 (门,字,象) 并案，同案重复只计 1 次）：
  A 旧路（v1，原样保留）：字＋(为|主|是|作|即|乃|代表|象)＋象，象 1–7 字、严清洗
  B 新路（v2，补漏）：
     · 词表扩：神煞 70+（含 47 §七 已立式者）、十二长生 5、关系 20、月将别名 12、位
     · 句式扩：同「为/主/是/作/即/乃/代表/应/象」但象放宽到 10 字，截断于
               「乘/临/加/带/而/又/与/及/并/受/被」「为/是/即/乃/作」「+×=→」；
               「字者，…也」；「字有…之象」；「A之B」取 B
  C 合象（另表 data/47_合象归纳.csv）：正文「左 = 右」「左 → 右」的「组合→象」句

用法：
  python3 scripts/xiang_induct.py                 # 写两份 CSV＋打印总账
  python3 scripts/xiang_induct.py --frag DIR      # 另出片段（替换 47 归纳表用）
  python3 scripts/xiang_induct.py --md PATH       # 另出整篇 md（旧行为）
  python3 scripts/xiang_induct.py --cases PATH    # 换语料

边界：机器抽句是粗筛，读法仍回 47 坐标与 02 门判据；不新造象、不改原文。
"""
import argparse, json, os, re
from collections import defaultdict, Counter

ZHI = list('子丑寅卯辰巳午未申酉戌亥')
YJ = ['神后', '大吉', '功曹', '太冲', '天罡', '太乙', '胜光', '小吉', '传送', '从魁', '河魁', '登明']
JIANG = ['贵人', '螣蛇', '腾蛇', '朱雀', '六合', '勾陈', '青龙', '天空', '白虎', '太常', '玄武', '太阴', '天后']
LQ = ['妻财', '官鬼', '父母', '兄弟', '子孙']
SHAS = ['驿马', '天马', '丁马', '桃花', '死神', '死气', '病符', '破碎', '天医', '地医', '生气', '血支',
        '血忌', '劫煞', '亡神', '华盖', '将星', '孤辰', '寡宿', '旬空', '空亡', '闭口', '天喜', '日德',
        '日禄', '岁破', '月破', '灾煞', '丧车', '吊客', '天罗', '地网', '罗网', '天网', '天赦', '皇恩',
        '天目', '游神', '飞廉', '羊刃', '飞刃', '胎神', '墓神', '游都', '鲁都', '官符', '大耗', '小耗',
        '月厌', '关神', '四废', '红鸾', '天哭', '天虚', '勾神', '绞神', '成神', '解神', '盗神', '天鬼',
        '五墓', '三丘', '三邱', '田坟煞', '管神', '丧门', '日马', '月破碎']
CS = ['长生', '沐浴', '冠带', '临官', '帝旺']
GX = ['三合', '三刑', '六冲', '六害', '相冲', '相刑', '相害', '相合', '相克', '相生', '伏吟', '反吟',
      '进茹', '退茹', '进连茹', '退连茹', '三传', '四课', '干支', '交车']
WEI = ['干上', '支上', '干阴', '支阴', '初传', '中传', '末传', '年命', '本命', '行年', '日干', '日支',
       '日辰', '先锋门', '正时', '发用', '上神']

CATS = ['通用', '终身', '财运', '婚姻', '疾病', '功名', '前程', '考试', '出行', '失物', '官讼', '家宅', '胎产', '天时']
KIND_ORDER = ['支神', '天将', '六亲', '神煞', '长生', '关系', '位']

# ── v1 词表（旧行为，勿动：照 2026-12-26 前原版 40 煞 / 8 关系 / 12 位）──
V1_SHAS = SHAS[:SHAS.index('飞廉') + 1]   # 到「飞廉」止，原表 39 项
V1_GX = ['三合', '三刑', '六冲', '六害', '进茹', '退茹', '伏吟', '反吟']
V1_WEI = ['干上', '支上', '干阴', '支阴', '初传', '中传', '末传', '年命', '本命', '行年', '日干', '日支']
V1_TERMS = sorted(set(ZHI + JIANG + V1_SHAS + LQ + V1_GX + V1_WEI), key=lambda x: (-len(x), x))
V1_SET = set(V1_TERMS)

# ── v2 词表 ─────────────────────────────────────────────────
V2_TERMS = sorted(set(ZHI + YJ + JIANG + LQ + SHAS + CS + GX + WEI), key=lambda x: (-len(x), x))
V2_SET = set(V2_TERMS)

PAT_V1 = re.compile(r'(' + '|'.join(re.escape(x) for x in V1_TERMS) + r')(?:[\u4e00-\u9fff]{0,2}?)(?:为|主|是|作|即|乃|代表|象)([^，。；、\n]{1,12})')

_TERM_ALT = '|'.join(re.escape(x) for x in V2_TERMS)
PAT_V2A = re.compile(r'(' + _TERM_ALT + r')(?:之?象)?(?:为|主|是|作|即|乃|代表|应|象)([^，。；、\n]+)')
PAT_V2B = re.compile(r'(' + _TERM_ALT + r')(?:之?象)?者[，,]?\s*([^，。；\n]{1,14})')
PAT_V2C = re.compile(r'(' + _TERM_ALT + r')有([^，。；\n]{1,10}?)之象')

BADSTART = re.compile(r'^(否|什么|何|若|如|要|证|说明|谓|论|问|看|知|以|此|它|他|她|这|那|其|该|本课|此课|指|有|无|能|可|会|当|便|则|只|还|就|再|又|也|都|皆|均|不|非|未|自|相|被)')
BADSTART2 = re.compile(r'^(否|什么|何|若|如|要|证|说明|谓|论|问|看|知|以|此|它|他|她|这|那|其|该|本课|此课|指|有|无|能|可|会|当|便|则|只|还|就|再|又|也|都|皆|均|不|非|未|自|相|被|亦|仍|尚|方|才)')
META = {'类', '类神', '用', '用神', '主', '神', '象', '物', '事', '之一', '之类', '此', '它'}
META2 = {'类', '类神', '用', '用神', '主', '神', '象', '物', '事', '之一', '之类', '此', '它', '象也', '之象', '神', '煞', '之', '的'}
BADCH = re.compile(r'[为是的即乃作的了着过被把将]')


def kind_of(tm):
    if tm in ZHI or tm in YJ: return '支神'
    if tm in JIANG: return '天将'
    if tm in LQ: return '六亲'
    if tm in SHAS: return '神煞'
    if tm in CS: return '长生'
    if tm in GX: return '关系'
    return '位'


def clean_v1(y):
    """旧清洗（逐字照 2026-12-26 前原版，保证 A 路与旧 CSV 同）。"""
    y = y.strip()
    y = re.split(r'[（("“”\'；;）)]', y)[0].strip()
    y = re.sub(r'[—:：].*$', '', y).strip()
    if not y or len(y) > 7: return None
    if BADSTART.match(y): return None
    if BADCH.search(y): return None
    if re.search(r'[0-9A-Za-z%？?]', y): return None
    if y.endswith('之') or y.endswith('的'): return None
    for suf in ['之象也', '之象', '之兆', '之神也', '之神', '之类', '者也', '之谓', '者', '也', '矣']:
        if y.endswith(suf) and len(y) > len(suf):
            y = y[:-len(suf)]; break
    y = y.strip()
    if not y or y in META or y in V1_SET or len(y) > 7: return None
    if any(x in y for x in ZHI + JIANG): return None
    return y


def clean_v2(y):
    """新清洗：先截组合（乘/临/加/+×=→）、再截系词、「A之B」取 B；象 1–10 字。"""
    y = y.strip().lstrip('：: ')
    y = re.split(r'[（("“”\'；;）\n]', y)[0]
    y = re.split(r'[—:：+×=→⇒<>]', y)[0]
    y = re.split(r'\s*[-–]\s*', y)[0]
    y = re.split(r'(?:乘|临(?!官)|加|带|而|又|与|及|并|受|被)', y)[0]
    y = re.split(r'(?:为|是|即|乃|作)', y)[0]
    y = y.strip(' 　,，、。')
    if '之' in y or '的' in y:
        y = re.split(r'[之的]', y)[-1].strip()
    for suf in ['之象也', '之象', '之兆', '之神也', '之神', '之类', '者也', '之谓', '者', '也', '矣', '而已', '象']:
        if y.endswith(suf) and len(y) > len(suf):
            y = y[:-len(suf)].strip()
    if not y or len(y) > 10: return None
    if y in META2 or y in V2_SET: return None
    if BADSTART2.match(y): return None
    if re.search(r'[0-9A-Za-z%？?！!]', y): return None
    if any(t in y for t in ZHI + JIANG): return None
    return y


def _add(rec, cat, tm, y, cid, txt, m, kind):
    key = (cat, tm, y)
    r = rec.get(key)
    if r is None:
        s = max(0, m.start() - 12); e = min(len(txt), m.end() + 8)
        r = rec[key] = {'门': cat, '类': kind, '字': tm, '象': y, '案': set(), '例案': cid,
                        '例句': re.sub(r'\s+', ' ', txt[s:e]).strip()}
    r['案'].add(cid)


def build_v1(cases):
    rec = {}
    for c in cases:
        cid = c.get('id'); cat = c.get('cat') or '通用'; txt = c.get('text') or ''
        if cat not in CATS: cat = '通用'
        for m in PAT_V1.finditer(txt):
            tm = m.group(1); y = clean_v1(m.group(2))
            if not y: continue
            _add(rec, cat, tm, y, cid, txt, m, kind_of(tm))
    return rec


def build_v2(cases):
    rec = {}
    for c in cases:
        cid = c.get('id'); cat = c.get('cat') or '通用'; txt = c.get('text') or ''
        if cat not in CATS: cat = '通用'
        for pat in (PAT_V2A, PAT_V2B, PAT_V2C):
            for m in pat.finditer(txt):
                tm = m.group(1); y = clean_v2(m.group(2))
                if not y: continue
                _add(rec, cat, tm, y, cid, txt, m, kind_of(tm))
    return rec


def read_base(path):
    """读旧版 47_案例象归纳.csv（已发布的 v1 表），作为并集底表（旧表全保留）。"""
    import csv, os
    if not path or not os.path.exists(path): return {}
    out = {}
    with open(path, encoding='utf-8-sig') as fh:
        for r in csv.DictReader(fh):
            k = (r['门'], r['字'], r['象'])
            out[k] = {'门': r['门'], '类': r['类'], '字': r['字'], '象': r['象'],
                      '次数': int(r['次数']), '例案': r['例案'], '例句': r['例句']}
    return out


def build(cases, base=None):
    """旧表 ∪ A(v1) ∪ B(v2)，按 (门,字,象) 并案 → list of dict(门,类,字,象,次数,例案,例句)

    次数 = max(旧表次数, 并集案数)：旧表 8127 条全保留，重算只增不减。
    """
    rec = {}
    for k, b in (base or {}).items():
        rec[k] = {'门': b['门'], '类': b['类'], '字': b['字'], '象': b['象'],
                  '案': set(), 'base': b['次数'], '例案': b['例案'], '例句': b['例句']}
    for src in (build_v1(cases), build_v2(cases)):
        for k, r in src.items():
            t = rec.get(k)
            if t is None:
                t = rec[k] = dict(r); t['base'] = 0
            else:
                t['案'] |= r['案']
    out = []
    for r in rec.values():
        r = dict(r); r['次数'] = max(r.pop('base'), len(r.pop('案')))
        out.append(r)
    out.sort(key=lambda r: (-r['次数'], CATS.index(r['门']) if r['门'] in CATS else 99, r['类'], r['字'], r['象']))
    return out


# ── C 路：合象（组合→象）────────────────────────────────────
_NUM = re.compile(r'^[\s]*[\(（]?[0-9①-⑳一二三四五六七八九十]+[\.、）\)]?\s*')
_KEY_COMBO = ZHI + YJ + JIANG + LQ + SHAS + CS + GX + WEI + ['财', '鬼', '官', '父', '兄', '子',
                                                           '贵', '蛇', '朱', '合', '勾', '龙', '空', '虎', '常', '玄', '阴', '后',
                                                           '刑', '冲', '合', '害', '破', '空', '墓', '绝', '生', '克', '脱', '盗',
                                                           '旺', '相', '休', '囚']


def _prep(t):
    t = t.replace('技法清单：', '\n').replace('技法清单:', '\n')
    t = re.sub(r'[ \t]+', ' ', t)
    return re.sub(r'\n+', '\n', t)


def _clean_left(a):
    a = a.strip(' 　\t-—–*·•、，,;；:：()（）[]【】。')
    for _ in range(2):
        a = _NUM.sub('', a).strip(' 　\t')
    a = re.sub(r'^(?:且说|因为|所以|故|盖|凡|若|如|今|又|且|但|而|则|即|是|以|此|其|夫|然|何也|何故|何以|所谓)\s*[，,]?', '', a)
    if '：' in a or ':' in a:
        a = re.split(r'[：:]', a)[-1]
    return a.strip(' 　\t-—–*·•、，,;；:：()（）[]【】。')


def _clean_right(b):
    b = b.strip(' 　*·•')
    b = re.split(r'[（("“”\'；;）—–\-\n:：]', b)[0]
    b = re.split(r'[+×=→⇒]', b)[0]
    b = b.strip('。，, 　')
    if len(b) < 2 or len(b) > 12: return None
    if re.search(r'[0-9A-Za-z%？?！!]', b): return None
    if b.startswith(('是', '的', '了', '这', '那', '其', '此', '即', '而', '且', '也', '都', '就', '还', '不', '无', '有', '若', '如', '要', '为')):
        return None
    return b


def build_combo(cases):
    """正文「左 = 右」「左 → 右」→ 组合→象。左须含字表词、2–18 字；右象 2–12 字。"""
    rec = {}
    for c in cases:
        cid = c.get('id'); cat = c.get('cat') or '通用'
        if cat not in CATS: cat = '通用'
        t = _prep(c.get('text') or '')
        for clause in re.split(r'[\n。；]', t):
            if '=' not in clause and '→' not in clause: continue
            parts = re.split(r'(=|→|⇒)', clause)
            for i in range(0, len(parts) - 2, 2):
                left = _clean_left(parts[i]); right = _clean_right(parts[i + 2])
                if not left or not right: continue
                if len(left) < 2 or len(left) > 18: continue
                if not any(k in left for k in _KEY_COMBO): continue
                if re.match(r'^(背景|时间|公历|农历|四柱|干支|旬空|月将|断|课体|反馈|应验|回复|案验)', left): continue
                if re.search(r'[0-9]', left): continue
                key = (cat, left, right); r = rec.get(key)
                if r is None:
                    r = rec[key] = {'门': cat, '类': '合', '字': left, '象': right, '案': set(), '例案': cid,
                                    '例句': clause[:140]}
                r['案'].add(cid)
    out = []
    for r in rec.values():
        r = dict(r); r['次数'] = len(r.pop('案')); out.append(r)
    out.sort(key=lambda r: (-r['次数'], CATS.index(r['门']), r['字'], r['象']))
    return out


# ── 输出 ────────────────────────────────────────────────────
def write_csv(rows, path):
    import csv
    with open(path, 'w', encoding='utf-8-sig', newline='') as fh:
        w = csv.writer(fh)
        w.writerow(['门', '类', '字', '象', '次数', '例案', '例句'])
        for r in rows:
            w.writerow([r['门'], r['类'], r['字'], r['象'], r['次数'], r['例案'], r['例句']])


def _gate_rows(rows, g):
    return [r for r in rows if r['门'] == g]


def _kind_grp(rs):
    grp = defaultdict(lambda: defaultdict(list))
    for r in rs:
        grp[r['类']][r['字']].append((r['象'], r['次数']))
    out = []
    for k in KIND_ORDER:
        if k not in grp: continue
        rows_k = []
        for tm, ys in grp[k].items():
            ys = sorted(ys, key=lambda x: (-x[1], x[0]))
            rows_k.append((sum(v for _, v in ys), tm, ys))
        rows_k.sort(key=lambda x: (-x[0], x[1]))
        out.append((k, rows_k))
    return out


def frag_gate_table(rows, g, min_n=2):
    rs = [r for r in _gate_rows(rows, g) if r['次数'] >= min_n]
    if not rs: return '（无 ≥2 次条目；一次性见 CSV）', 0
    L = ['| 类 | 字 | 象（次数） |', '|---|---|---|']
    for k, rows_k in _kind_grp(rs):
        for _, tm, ys in rows_k:
            L.append('| %s | %s | %s |' % (k, tm, '、'.join('%s(%d)' % (y, v) for y, v in ys)))
    return '\n'.join(L), len(rs)


def frag_general(rows, min_n=5, top=3, per=28):
    allagg = defaultdict(Counter); allkind = {}
    for r in rows:
        allagg[r['字']][r['象']] += r['次数']; allkind[r['字']] = r['类']
    bykind = defaultdict(list)
    for tm, cnt in allagg.items():
        t = cnt.most_common(top)
        if t[0][1] < min_n: continue
        bykind[allkind[tm]].append((t[0][1], tm, t))
    L = []
    for k in KIND_ORDER:
        items = sorted(bykind.get(k, []), reverse=True)[:per]
        if not items: continue
        L.append('**%s**' % k); L.append('')
        L.append('；'.join('%s→%s' % (tm, '／'.join('%s(%d)' % (y, v) for y, v in top3)) for _, tm, top3 in items))
        L.append('')
    return '\n'.join(L).rstrip()


def frag_samechar(rows, min_n=2, top=3,
                  watch=('酉', '卯', '午', '申', '巳', '亥', '辰', '戌', '子', '未', '寅', '丑',
                         '玄武', '白虎', '六合', '青龙', '天后', '朱雀')):
    L = []
    for tm in watch:
        segs = []
        for g in CATS:
            rs = [r for r in rows if r['门'] == g and r['字'] == tm and r['次数'] >= min_n]
            if rs:
                rs = sorted(rs, key=lambda r: (-r['次数'], r['象']))[:top]
                segs.append('%s：%s' % (g, '、'.join('%s(%d)' % (r['象'], r['次数']) for r in rs)))
        if segs: L.append('- **%s** ｜ %s' % (tm, ' ｜ '.join(segs)))
    return '\n'.join(L)


def write_md(rows, cases, path, min_n=2):
    gate_n = Counter((c.get('cat') or '通用') for c in cases)
    L = ['# 47｜案例归纳·十四门（归纳层片段，xiang_induct.py v2 生成）', '']
    L += ['> 字→象：A 旧路 ∪ B 新路（按 门·字·象 并案）；≥2 次入表，一次性的在 CSV。',
          '> 合象（组合→象）另见 `data/47_合象归纳.csv`。', '']
    L += ['## 总账', '', '| 门 | 案数 | 去重（字→象） | ≥2 次 | ≥3 次 |', '|---|---:|---:|---:|---:|']
    for g in CATS:
        rs = _gate_rows(rows, g)
        L.append('| %s | %d | %d | %d | %d |' % (g, gate_n.get(g, 0), len(rs),
                 sum(1 for r in rs if r['次数'] >= 2), sum(1 for r in rs if r['次数'] >= 3)))
    L += ['| **合计** | %d | %d | %d | %d |' % (len(cases), len(rows),
          sum(1 for r in rows if r['次数'] >= 2), sum(1 for r in rows if r['次数'] >= 3)), '']
    L += ['## 通用高频（跨门合并；每字前 3 象，≥5 次）', '', frag_general(rows), '', '---', '']
    for g in CATS:
        tbl, n = frag_gate_table(rows, g, min_n)
        L += ['## %s（%d 案；≥2 次 %d 条）' % (g, gate_n.get(g, 0), n), '', tbl, '']
    L += ['---', '', '## 同字异门', '', frag_samechar(rows), '', '']
    with open(path, 'w', encoding='utf-8') as fh:
        fh.write('\n'.join(L) + '\n')
    return len(L)


def write_frag(rows, combos, cases, outdir, min_n=2):
    os.makedirs(outdir, exist_ok=True)
    gate_n = Counter((c.get('cat') or '通用') for c in cases)
    # 总账
    L = ['| 门 | 案数 | 去重 | ≥2 | ≥3 | 合象 |', '|---|---:|---:|---:|---:|---:|']
    for g in CATS:
        rs = _gate_rows(rows, g); cs = _gate_rows(combos, g)
        L.append('| %s | %d | %d | %d | %d | %d |' % (g, gate_n.get(g, 0), len(rs),
                 sum(1 for r in rs if r['次数'] >= 2), sum(1 for r in rs if r['次数'] >= 3), len(cs)))
    L.append('| **合计** | %d | %d | %d | %d | %d |' % (len(cases), len(rows),
             sum(1 for r in rows if r['次数'] >= 2), sum(1 for r in rows if r['次数'] >= 3), len(combos)))
    open(os.path.join(outdir, '00_总账.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')
    open(os.path.join(outdir, '02_通用高频.md'), 'w', encoding='utf-8').write(frag_general(rows) + '\n')
    open(os.path.join(outdir, '06_同字异门.md'), 'w', encoding='utf-8').write(frag_samechar(rows) + '\n')
    for i, g in enumerate(CATS, 1):
        tbl, n = frag_gate_table(rows, g, min_n)
        open(os.path.join(outdir, '03_%02d_%s.md' % (i, g)), 'w', encoding='utf-8').write(tbl + '\n')


def coverage(cases):
    hit = set()
    for c in cases:
        t = c.get('text') or ''
        ok = False
        for pat, fn in ((PAT_V1, clean_v1), (PAT_V2A, clean_v2), (PAT_V2B, clean_v2), (PAT_V2C, clean_v2)):
            for m in pat.finditer(t):
                if fn(m.group(2)): ok = True; break
            if ok: break
        if ok: hit.add(c.get('id'))
    return len(hit)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--cases', default='/workspace/liuren-tianshu-desktop/desktop/www/data/cases.js')
    base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    ap.add_argument('--csv', default=os.path.join(base, 'data', '47_案例象归纳.csv'))
    ap.add_argument('--combo-csv', default=os.path.join(base, 'data', '47_合象归纳.csv'))
    ap.add_argument('--frag', default='')
    ap.add_argument('--md', default='')
    ap.add_argument('--min-n', type=int, default=2)
    a = ap.parse_args()
    raw = open(a.cases, encoding='utf-8').read()
    cases = json.loads(raw[raw.find('['):].rstrip().rstrip(';'))
    base = read_base(a.csv)
    rows = build(cases, base); combos = build_combo(cases)
    write_csv(rows, a.csv); write_csv(combos, a.combo_csv)
    if a.frag: write_frag(rows, combos, cases, a.frag, a.min_n)
    if a.md: write_md(rows, cases, a.md, a.min_n)
    print('cases=%d 覆盖=%d 字象=%d (>=2:%d >=3:%d) 合象=%d (>=2:%d) csv=%s combo=%s' % (
        len(cases), coverage(cases), len(rows), sum(1 for r in rows if r['次数'] >= 2), sum(1 for r in rows if r['次数'] >= 3),
        len(combos), sum(1 for r in combos if r['次数'] >= 2), a.csv, a.combo_csv))


if __name__ == '__main__':
    main()
