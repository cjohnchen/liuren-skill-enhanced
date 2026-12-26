#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""02_门判据.md 条款级元数据标签生成器（2026-12-26 立）
规则（38_条款效力与元数据.md）：
  A = 门总纲／铁律／≥3 案（跨批）
  B = 2 案或多案单批／门内通则
  C = 单案（n=1）／单案号引文
未在 43 表内出现、或表内标 C 的条款，引用时一律按 C 级处理：只作旁证、不进 p、不压方向。
用法：python3 scripts/tag_clauses.py            # 生成 43 表并统计
      python3 scripts/tag_clauses.py --mark     # 同时给单案判据行加〔C〕尾标
"""
import io, re, sys, os

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
P02 = os.path.join(BASE, 'references', '02_门判据.md')
OUT = os.path.join(BASE, 'references', '43_条款级标签表.md')

REF = re.compile(r'镜雪\s*(\d{2,3})|(?<!\d)#(\d{2,3})|(?<!\d)(\d{3})\s*案')
GATE = re.compile(r'官门|财门|病门|婚门|试门|胎产门|失物门|讼门|行门|宅门|吉凶门|谋望门|来意门|比赛门|天时门|终身门|年运|其他门|评奖门|功名门')


def refs(line):
    return {next(g for g in m.groups() if g) for m in REF.finditer(line)}


def level_of(k, heading=False):
    if k >= 3:
        return 'A'
    if k == 2:
        return 'B'
    if k == 1:
        return 'C'
    return 'B' if not heading else 'A'


def main():
    mark = '--mark' in sys.argv
    lines = io.open(P02, encoding='utf-8').read().split('\n')
    gate = '通则'
    rows = []
    changed = 0
    for i, l in enumerate(lines, 1):
        s = l.strip()
        if s.startswith('#') and not s.startswith('#!'):
            m = GATE.search(s)
            if m:
                gate = m.group(0)
            k = len(refs(s))
            if k == 0 and ('总纲' in s or '通则' in s):
                lv = 'A'
            elif k == 0:
                # 节题：含「第N批/多批/案」样本 → B；单案立条 → C
                if re.search(r'第[一二三四五六七八九十]+批|多批|案实证|全量|通读', s):
                    lv = 'A'
                else:
                    lv = 'B'
            else:
                lv = level_of(k, heading=True)
            rows.append((i, gate, lv, ','.join(sorted(refs(s))), '节', s.lstrip('# ').strip()[:48]))
            continue
        if not s or s.startswith(('```', '---', '|')):
            continue
        k = len(refs(l))
        if k == 0:
            continue
        lv = level_of(k)
        rows.append((i, gate, lv, ','.join(sorted(refs(l))), '条', re.sub(r'\s+', ' ', s.lstrip('->*★ '))[:48]))
        if mark and lv == 'C' and s.startswith(('- ', '* ', '★')) and '〔C〕' not in l:
            lines[i - 1] = l.rstrip() + ' 〔C〕'
            changed += 1

    if mark and changed:
        io.open(P02, 'w', encoding='utf-8').write('\n'.join(lines))

    cnt = {}
    for r in rows:
        cnt[(r[2], r[4])] = cnt.get((r[2], r[4]), 0) + 1
    out = ['# 43. 条款级标签表（自动生成，2026-12-26）', '',
           '> 由 `scripts/tag_clauses.py` 从 `02_门判据.md` 生成；改 02 后重跑本脚本。',
           '> 级别按 `38_条款效力与元数据.md`：A＝总纲/铁律/多批多案；B＝两案或门内通则；C＝单案（n=1）。',
           '> **取级顺序**：条级覆盖（表内「条」行）＞ 所在节默认级（表内「节」行）＞ 无节无条＝C。C 级只作旁证、不进 p、不压方向；C 级永远不得压过 A／B 级。',
           '> 本表只登记「有没有资格压」，不改变条款内容；判案仍先过 `41` 成立三证与 `39` 条件角色。', '',
           '| 行 | 门 | 级 | 案号 | 类 | 条款摘录 |', '|---:|---|---|---|---|---|']
    for r in rows:
        out.append('| {} | {} | {} | {} | {} | {} |'.format(*r))
    out += ['', '## 统计', '', '| 级 | 节 | 条 | 合计 |', '|---|---:|---:|---:|']
    for lv in ('A', 'B', 'C'):
        a = cnt.get((lv, '节'), 0)
        b = cnt.get((lv, '条'), 0)
        out.append('| {} | {} | {} | {} |'.format(lv, a, b, a + b))
    io.open(OUT, 'w', encoding='utf-8').write('\n'.join(out) + '\n')
    print('rows', len(rows), 'by level', {lv: sum(v for (k, t), v in cnt.items() if k == lv) for lv in 'ABC'}, 'marked', changed)


if __name__ == '__main__':
    main()
