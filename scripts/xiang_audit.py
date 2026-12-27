#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""47 拟象补遗一致性审计（v3.20 立）。

查五件事：
1. data/47_拟象补遗.csv：列齐、关键列无空、门/类/极性合法、按（门,类,字,象）无重复；
2. 47 §九 各节条数与 CSV 分组数一致（9.1–9.16；9.17 比赛 0 条＝源无）；
3. §9.0 门内索引覆盖十七门（十四门＋谋望/来意/比赛），条数一致；
4. 入口可见：§一 速查表/§一·补 表有「§九 补遗」列；§三 每门有 §九 入口行；
5. 断案流文件（SKILL/46/45/02/04）均引「§九」或「拟象补遗」。

用法：python3 scripts/xiang_audit.py [--json]
退出码 0＝全过，1＝有失败项。
"""
import argparse
import collections
import csv
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
CSV_PATH = os.path.join(ROOT, "data", "47_拟象补遗.csv")
MD_PATH = os.path.join(ROOT, "references", "47_象典_门类坐标.md")

MEN = ["通用", "终身", "财运", "婚姻", "疾病", "功名", "前程", "考试",
       "出行", "失物", "官讼", "家宅", "胎产", "天时", "谋望", "来意", "比赛"]
SEC = {"通用": "9.1", "终身": "9.2", "财运": "9.3", "婚姻": "9.4", "疾病": "9.5",
       "功名": "9.6", "前程": "9.7", "考试": "9.8", "出行": "9.9", "失物": "9.10",
       "官讼": "9.11", "家宅": "9.12", "胎产": "9.13", "天时": "9.14",
       "谋望": "9.15", "来意": "9.16", "比赛": "9.17"}
LEI = {"天将", "支神", "六亲", "天干", "神煞", "合象"}
POL = {"正", "反", "中性"}
COLS = ["门", "类", "字", "象", "极性", "出处", "原文摘句", "来源专栏"]
FLOW_FILES = ["SKILL.md", "references/46_人随卦走理气归象规则.md",
              "references/45_形事类象断操作法.md", "references/02_门判据.md",
              "references/04_盲测规程.md"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args()

    fails, notes = [], []
    rows = list(csv.DictReader(open(CSV_PATH, encoding="utf-8-sig")))
    md = open(MD_PATH, encoding="utf-8").read()

    # 1 CSV
    if len(rows) != 546:
        fails.append(f"CSV 条数 {len(rows)} ≠ 546")
    if rows and list(rows[0].keys()) != COLS:
        fails.append(f"CSV 列序异常：{list(rows[0].keys())}")
    bad_empty = [i + 2 for i, r in enumerate(rows) if not all((r.get(c) or "").strip() for c in COLS)]
    if bad_empty:
        fails.append(f"CSV 空列行：{bad_empty[:10]}")
    bad_men = sorted({r["门"] for r in rows} - set(MEN))
    if bad_men:
        fails.append(f"CSV 非法门：{bad_men}")
    bad_lei = sorted({r["类"] for r in rows} - LEI)
    if bad_lei:
        fails.append(f"CSV 非法类：{bad_lei}")
    bad_pol = sorted({r["极性"] for r in rows} - POL)
    if bad_pol:
        fails.append(f"CSV 非法极性：{bad_pol}")
    key = collections.Counter((r["门"], r["类"], r["字"], r["象"]) for r in rows)
    dups = [k for k, v in key.items() if v > 1]
    if dups:
        fails.append(f"CSV 重复（门/类/字/象）{len(dups)} 组：{dups[:3]}")

    by_men = collections.Counter(r["门"] for r in rows)
    by_lei = {m: collections.Counter(r["类"] for r in rows if r["门"] == m) for m in MEN}

    # 2 §九 各节条数
    sec_counts = {}
    for m in MEN:
        sn = SEC[m]
        mm = re.search(rf"^### {re.escape(sn)} {re.escape(m)}（(\d+) 条", md, re.M)
        if not mm:
            fails.append(f"§九 缺节标题：{sn} {m}")
            continue
        sec_counts[m] = int(mm.group(1))
        if int(mm.group(1)) != by_men.get(m, 0):
            fails.append(f"§九 {sn} {m} 标 {mm.group(1)} 条 ≠ CSV {by_men.get(m, 0)} 条")
    if set(by_men) - set(MEN):
        fails.append(f"CSV 有未入 §九 的门：{sorted(set(by_men) - set(MEN))}")

    # 3 §9.0 索引
    m90 = re.search(r"### 9\.0 门内索引.*?(?=\n### 9\.1 )", md, re.S)
    if not m90:
        fails.append("缺 §9.0 门内索引")
    else:
        block = m90.group(0)
        for m in MEN:
            if not re.search(rf"\|\s*{re.escape(m)}\s*\|\s*{by_men.get(m, 0)}\s*\|.*§{re.escape(SEC[m])}", block):
                fails.append(f"§9.0 索引行缺失或条数不符：{m}（应 {by_men.get(m, 0)}，§{SEC[m]}）")

    # 4 入口：§一 速查表 / 一·补 / §三 每门
    m_speed = re.search(r"^## 一、十四门速查.*?\n\n(?=\n*### 一·补)", md, re.S | re.M)
    if not m_speed:
        fails.append("未找到 §一 速查表段")
    else:
        head = m_speed.group(0).split("\n")[:4]
        if not any("§九" in h or "补遗" in h for h in head):
            fails.append("§一 速查表无「§九 补遗」列")
        for m in ["通用", "终身", "财运", "婚姻", "疾病", "功名", "前程", "考试",
                  "出行", "失物", "官讼", "家宅", "胎产", "天时"]:
            if not re.search(rf"\|\s*\*\*{re.escape(m)}\*\*\s*\|.*§{re.escape(SEC[m])}", m_speed.group(0)):
                fails.append(f"§一 速查表 {m} 行未链接 §{SEC[m]}")
    m_bu = re.search(r"### 一·补 三门.*?(?=\n\*\*门对照)", md, re.S)
    if not m_bu:
        fails.append("未找到 §一·补 三门表")
    else:
        for m in ["谋望", "来意", "比赛"]:
            if not re.search(rf"\|\s*\*\*{re.escape(m)}\*\*\s*\|.*§{re.escape(SEC[m])}|源无", m_bu.group(0)):
                fails.append(f"§一·补 三门表 {m} 行未链接 §{SEC[m]}")
    for i, m in enumerate(["通用", "终身", "财运", "婚姻", "疾病", "功名", "前程", "考试",
                           "出行", "失物", "官讼", "家宅", "胎产", "天时"], 1):
        mm = re.search(rf"^### {i}\. {re.escape(m)}\n(?:\n)?(.{{0,300}})", md, re.M | re.S)
        if not mm or "§九" not in mm.group(1):
            fails.append(f"§三 {i}. {m} 缺少 §九 补遗入口行")

    # 5 断案流文件引用
    for rel in FLOW_FILES:
        t = open(os.path.join(ROOT, rel), encoding="utf-8").read()
        if "§九" not in t and "拟象补遗" not in t:
            fails.append(f"断案流 {rel} 未引 §九/拟象补遗")

    out = {
        "csv_rows": len(rows),
        "by_men": dict(by_men),
        "by_lei": {m: dict(by_lei[m]) for m in MEN if by_lei[m]},
        "sec_counts": sec_counts,
        "fails": fails,
        "notes": notes,
    }
    if args.json:
        print(json.dumps(out, ensure_ascii=False, indent=2))
    else:
        print(f"CSV {len(rows)} 条；§九 分节合计 {sum(sec_counts.values())}；门数 {len(by_men)}/17")
        for m in MEN:
            print(f"  {m:<3} {by_men.get(m, 0):>3} 条  §{SEC[m]}  类目 {dict(by_lei[m])}")
        if fails:
            print("\nFAIL %d：" % len(fails))
            for f in fails:
                print("  -", f)
        else:
            print("\nPASS：五项全过（CSV／§九 分节／§9.0 索引／§一§三 入口／断案流引用）")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
