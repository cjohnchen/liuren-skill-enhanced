#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""47 案例归纳（原 48）：从 2818 案（cases.js）里抽「字 → 象」句，按十四门归类。

用法：
  python3 scripts/xiang_induct.py [--cases PATH] [--csv PATH] [--md PATH]

  CSV → data/47_案例象归纳.csv（默认写）；--md 可选，出「归纳层片段」（替换 47 §三 各门的表）。

思路：
  · 抽句：正文里匹配「<字><为|主|是|作|即|乃|代表|象><象>」，字取字表（十二支神／十二天将／六亲／神煞／位／关系）；
  · 清洗：截到标点、去括注引号、去「之象/之神/也」、限 1–7 字、剔混句与元词；
  · 聚案：同一 (门, 字, 象) 记「案数」（同案重复只计 1）；
  · 出表：只列案数 ≥2 的（一次性的留 CSV），按门 → 类分节。
边界：机器抽句是粗筛，读法仍回 47 坐标与 02 门判据；不新造象、不改原文。
"""
import argparse, json, os, re, sys
from collections import defaultdict, Counter

ZHI = list('子丑寅卯辰巳午未申酉戌亥')
JIANG = ['贵人', '螣蛇', '腾蛇', '朱雀', '六合', '勾陈', '青龙', '天空', '白虎', '太常', '玄武', '太阴', '天后']
SHAS = ['驿马', '天马', '丁马', '桃花', '死神', '死气', '病符', '破碎', '天医', '地医', '生气', '血支',
        '血忌', '劫煞', '亡神', '华盖', '将星', '孤辰', '寡宿', '旬空', '空亡', '闭口', '天喜', '日德',
        '日禄', '岁破', '月破', '灾煞', '丧车', '吊客', '天罗', '地网', '罗网', '天网', '天赦', '皇恩',
        '天目', '游神', '飞廉']
WEI = ['干上', '支上', '干阴', '支阴', '初传', '中传', '末传', '年命', '本命', '行年', '日干', '日支']
LQ = ['妻财', '官鬼', '父母', '兄弟', '子孙']
GX = ['三合', '三刑', '六冲', '六害', '进茹', '退茹', '伏吟', '反吟']

CATS = ['通用', '终身', '财运', '婚姻', '疾病', '功名', '前程', '考试', '出行', '失物', '官讼', '家宅', '胎产', '天时']
TERMS = sorted(set(JIANG + SHAS + WEI + ZHI + LQ + GX), key=len, reverse=True)
TSET = set(TERMS)


def klass(tm):
    if tm in JIANG: return '天将'
    if tm in SHAS: return '神煞'
    if tm in WEI: return '位'
    if tm in LQ: return '六亲'
    if tm in GX: return '关系'
    return '支神'


PAT = re.compile(r'(' + '|'.join(re.escape(x) for x in TERMS) + r')(?:[\u4e00-\u9fff]{0,2}?)(?:为|主|是|作|即|乃|代表|象)([^，。；、\n]{1,12})')
BADSTART = re.compile(r'^(否|什么|何|若|如|要|证|说明|谓|论|问|看|知|以|此|它|他|她|这|那|其|该|本课|此课|指|有|无|能|可|会|当|便|则|只|还|就|再|又|也|都|皆|均)')
META = {'类', '类神', '用', '用神', '主', '神', '象', '物', '事', '之一', '之类', '此', '它'}
BADCH = re.compile(r'[为是的即乃作的了着过被把将]')


def clean_y(y):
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
    if not y or y in META or y in TSET or len(y) > 7: return None
    if any(x in y for x in ZHI + JIANG): return None
    return y


def build(cases):
    """→ list of dict(门, 类, 字, 象, 次数, 例案, 例句, 案子集集合)"""
    rec = {}
    for c in cases:
        cid = c.get('id'); cat = c.get('cat') or '通用'; txt = c.get('text') or ''
        if cat not in CATS: cat = '通用'
        for m in PAT.finditer(txt):
            tm = m.group(1); y = clean_y(m.group(2))
            if not y: continue
            key = (cat, tm, y)
            r = rec.get(key)
            if r is None:
                s = max(0, m.start() - 12); e = min(len(txt), m.end() + 8)
                snip = re.sub(r'\s+', ' ', txt[s:e]).strip()
                r = rec[key] = {'门': cat, '类': klass(tm), '字': tm, '象': y, '案': set(), '例案': cid, '例句': snip}
            r['案'].add(cid)
    out = []
    for r in rec.values():
        r['次数'] = len(r['案']); r.pop('案')
        out.append(r)
    out.sort(key=lambda r: (-r['次数'], CATS.index(r['门']), r['字'], r['象']))
    return out


def write_csv(rows, path):
    import csv
    with open(path, 'w', encoding='utf-8-sig', newline='') as fh:
        w = csv.writer(fh)
        w.writerow(['门', '类', '字', '象', '次数', '例案', '例句'])
        for r in rows:
            w.writerow([r['门'], r['类'], r['字'], r['象'], r['次数'], r['例案'], r['例句']])


def write_md(rows, cases, path, min_n=2, top_per_gate=60):
    from collections import defaultdict
    gate_n = Counter((c.get('cat') or '通用') for c in cases)
    by_gate = defaultdict(list)
    for r in rows:
        by_gate[r['门']].append(r)
    KIND_ORDER = ['支神', '天将', '六亲', '神煞', '关系', '位']
    L = []
    A = L.append
    A('# 47｜案例归纳·十四门（归纳层片段，xiang_induct.py 生成）')
    A('')
    A('> **怎么来的**：`scripts/xiang_induct.py` 读 `cases.js` 2818 案（邵 342／神言易 601／汇选 821／冯 147／现壬 485／镜雪 422），'
      '在正文里匹配「字＋为/主/是/作/即/乃/代表/象＋象」，按门聚合（同案重复只计一次），只列**案数 ≥2** 的，单次出现的在 CSV。')
    A('> **怎么用**：跟 `47_象典_门类坐标` 并读——47 上半是**坐标（规则层，门×类→该看哪些字）**，本片段是**归纳（实证：语料里这些字真被读成过什么）**；'
      '两边冲突时以 `02` 门判据与 47 坐标为准，归纳只作「读象时的备选与例句」。')
    A('> **边界**：机器抽句是粗筛，含噪声（反例、转述、个别误切）；一条象是否可用仍看门类对不对（`47` §0：未定门类不查象）。**不新造象、不改原文**。')
    A('')
    total = len(rows); n2 = sum(1 for r in rows if r['次数'] >= 2); n3 = sum(1 for r in rows if r['次数'] >= 3)
    A('## 总账')
    A('')
    A('| 门 | 案数 | 去重（字→象） | ≥2 次 | ≥3 次 |')
    A('|---|---:|---:|---:|---:|')
    for g in CATS:
        rs = by_gate.get(g, [])
        A('| %s | %d | %d | %d | %d |' % (g, gate_n.get(g, 0), len(rs),
          sum(1 for r in rs if r['次数'] >= 2), sum(1 for r in rs if r['次数'] >= 3)))
    A('| **合计** | %d | %d | %d | %d |' % (len(cases), total, n2, n3))
    A('')
    A('## 〇 全库通用高频（跨门合并；每个字取前 3 象，≥5 次）')
    A('')
    allagg = defaultdict(Counter)
    allkind = {}
    for r in rows:
        allagg[r['字']][r['象']] += r['次数']
        allkind[r['字']] = r['类']
    bykind = defaultdict(list)
    for tm, cnt in allagg.items():
        top = cnt.most_common(3)
        if top[0][1] < 5: continue
        bykind[allkind[tm]].append((top[0][1], tm, top))
    for k in KIND_ORDER:
        items = sorted(bykind.get(k, []), reverse=True)[:28]
        if not items: continue
        A('**%s**' % k)
        A('')
        A('；'.join('%s→%s' % (tm, '／'.join('%s(%d)' % (y, v) for y, v in top)) for _, tm, top in items))
        A('')
    A('---')
    A('')
    for g in CATS:
        rs = [r for r in by_gate.get(g, []) if r['次数'] >= min_n]
        A('## %s（%d 案；≥2 次 %d 条）' % (g, gate_n.get(g, 0), len(rs)))
        A('')
        if not rs:
            A('（无 ≥2 次条目；一次性见 CSV）')
            A('')
            continue
        A('| 类 | 字 | 象（次数） |')
        A('|---|---|---|')
        grp = defaultdict(lambda: defaultdict(list))
        for r in rs:
            grp[r['类']][r['字']].append((r['象'], r['次数']))
        for k in KIND_ORDER:
            if k not in grp: continue
            rows_k = []
            for tm, ys in grp[k].items():
                ys = sorted(ys, key=lambda x: -x[1])
                rows_k.append((sum(v for _, v in ys), tm, ys))
            rows_k.sort(key=lambda x: (-x[0], x[1]))
            for _, tm, ys in rows_k:
                A('| %s | %s | %s |' % (k, tm, '、'.join('%s(%d)' % (y, v) for y, v in ys)))
        A('')
    A('---')
    A('')
    A('## 附：同字异门（同一个字被不同门读成不同的象）')
    A('')
    watch = ['酉', '卯', '午', '申', '巳', '亥', '辰', '戌', '子', '未', '寅', '丑', '玄武', '白虎', '六合', '青龙', '天后', '朱雀']
    for tm in watch:
        segs = []
        for g in CATS:
            rs = [r for r in by_gate.get(g, []) if r['字'] == tm and r['次数'] >= 2]
            if rs:
                rs = sorted(rs, key=lambda r: -r['次数'])[:3]
                segs.append('%s：%s' % (g, '、'.join('%s(%d)' % (r['象'], r['次数']) for r in rs)))
        if segs:
            A('- **%s** ｜ %s' % (tm, ' ｜ '.join(segs)))
    A('')
    A('> 「有门有类才有象」的语料实证：同一个酉，疾病门读「肺／血」，婚姻门读「私门／酒」，失物门读「婢／镜子／钥匙」，官讼门读「破碎煞」。')
    A('')
    A('---')
    A('')
    A('## 来源与复算')
    A('')
    A('- 输入：`/workspace/liuren-tianshu-desktop/desktop/www/data/cases.js`（2818 案）。')
    A('- 脚本：`scripts/xiang_induct.py`；明细 CSV：`data/47_案例象归纳.csv`（全量 8000+ 条，含「例案」与「例句」原句）。')
    A('- 复算：`python3 scripts/xiang_induct.py`（同输入同输出；改清洗规则须重跑并回写本表头）。')
    A('- 配套：`47_象典_门类坐标`（规则层坐标）、`46_人随卦走理气归象规则`（落事定门类）、`33`/`34`/`35`（月将／天将／神煞六亲原卡）。')
    with open(path, 'w', encoding='utf-8') as fh:
        fh.write('\n'.join(L) + '\n')
    return len(L)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--cases', default='/workspace/liuren-tianshu-desktop/desktop/www/data/cases.js')
    base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    ap.add_argument('--csv', default=os.path.join(base, 'data', '47_案例象归纳.csv'))
    ap.add_argument('--md', default='')
    ap.add_argument('--min-n', type=int, default=2)
    ap.add_argument('--top', type=int, default=60)
    a = ap.parse_args()
    raw = open(a.cases, encoding='utf-8').read()
    i = raw.find('[')
    cases = json.loads(raw[i:].rstrip().rstrip(';'))
    rows = build(cases)
    write_csv(rows, a.csv)
    n = write_md(rows, cases, a.md, a.min_n, a.top) if a.md else 0
    print('cases=%d rows=%d (>=2:%d >=3:%d) csv=%s md=%s(%d lines)' % (
        len(cases), len(rows), sum(1 for r in rows if r['次数'] >= 2), sum(1 for r in rows if r['次数'] >= 3), a.csv, a.md or '-', n))


if __name__ == '__main__':
    main()
