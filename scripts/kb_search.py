#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""六壬知识库检索（《袖里乾坤》取象/断法卡片）。

把知识库正文按卡片编号切成条目，支持按卡片号、关键词检索。
检索结果供断课时「认象、取类、旁参」，是取象知识，不是断课判据；
定吉凶成败仍走案卷判据（见 references/37_判据优先级与冲突消解.md）。

用法
  python3 scripts/kb_search.py --list                    # 列出全部卡片编号+标题
  python3 scripts/kb_search.py --card T7.3               # 出某卡片全文（贵人）
  python3 scripts/kb_search.py --card A2.疾病             # 出疾病占
  python3 scripts/kb_search.py --q 驿马 --limit 5         # 关键词检索
  python3 scripts/kb_search.py --q 帘幕贵人 --card-only   # 只列命中卡片
  python3 scripts/kb_search.py --q 婚姻 --json            # 机器可读

字段
  card   卡片号（S 已删；本库只有 T=中编技术 / A=下编应用）
  title  卡片标题
  text   卡片正文
"""
import argparse, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT_KB = os.path.join(HERE, "..", "data", "kb_body.md")

# 卡片起始：### T7.3 / ### A2.疾病 / ## T5 / ## X16 毕法赋（《寻源编》检索库）/ ### T6.1 等
# X 编号 = 《大六壬寻源编》检索卡片（data/kb_xunyuan.md，按需检索旁参）
RE_CARD = re.compile(r'^(#{2,4})\s+((?:T|A|X)\d+(?:\.\d+)?(?:\.[^ ]+)?|A2\.[^\s]+)\s*(.*)$')


def load_cards(path):
    if not os.path.exists(path):
        return [], f"知识库文件不存在：{path}"
    lines = open(path, encoding="utf-8").read().split("\n")
    marks = []
    for i, ln in enumerate(lines):
        m = RE_CARD.match(ln)
        if m:
            marks.append((i, m.group(2), m.group(3).strip(), len(m.group(1))))
    cards = []
    for k, (i, num, title, lvl) in enumerate(marks):
        j = marks[k + 1][0] if k + 1 < len(marks) else len(lines)
        body = "\n".join(lines[i:j]).strip()
        cards.append({"card": num, "title": title, "text": body})
    if not cards:
        return [], f"未在 {path} 解析到 T/A 卡片"
    return cards, None


def main():
    ap = argparse.ArgumentParser(description="六壬知识库检索（袖里乾坤取象/断法）")
    ap.add_argument("--kb", default=DEFAULT_KB, help="知识库正文路径（默认随副本自带）")
    ap.add_argument("--list", action="store_true", help="列出全部卡片号+标题")
    ap.add_argument("--card", help="按卡片号精确/前缀匹配，出全文")
    ap.add_argument("--q", help="关键词检索（正文命中）")
    ap.add_argument("--limit", type=int, default=5, help="检索返回条数（默认5）")
    ap.add_argument("--card-only", action="store_true", help="检索只列卡片号+命中行")
    ap.add_argument("--json", action="store_true", help="机器可读输出")
    a = ap.parse_args()

    cards, err = load_cards(a.kb)
    if err:
        if a.json:
            print(json.dumps({"error": err}, ensure_ascii=False))
        else:
            print("错误：" + err, file=sys.stderr)
        sys.exit(1)

    if a.list:
        out = [{"card": c["card"], "title": c["title"]} for c in cards]
        if a.json:
            print(json.dumps(out, ensure_ascii=False, indent=2))
        else:
            for c in out:
                print(f"  {c['card']:<14} {c['title']}")
            print(f"\n共 {len(out)} 张卡片")
        return

    if a.card:
        hits = [c for c in cards if c["card"] == a.card or c["card"].startswith(a.card + ".")]
        if a.json:
            print(json.dumps(hits, ensure_ascii=False, indent=2))
        else:
            for c in hits:
                print("=" * 60)
                print(c["text"])
        if not hits:
            print(f"未找到卡片 {a.card}（可先 --list 查看）", file=sys.stderr)
        return

    if a.q:
        kw = a.q
        hits = []
        for c in cards:
            idx = c["text"].find(kw)
            if idx >= 0:
                line_no = c["text"][:idx].count("\n") + 1
                snippet = c["text"].split("\n")[line_no - 1].strip()[:120]
                hits.append({**c, "hit_line": line_no, "snippet": snippet})
        out = hits[: a.limit]
        if a.json:
            print(json.dumps(out, ensure_ascii=False, indent=2))
        else:
            print(f"「{kw}」命中 {len(hits)} 张卡片，显示前 {len(out)}：\n")
            for c in out:
                print(f"  [{c['card']}] {c['title']}  (第{c['hit_line']}行)")
                if not a.card_only:
                    print(f"      {c['snippet']}")
        return

    ap.print_help()


if __name__ == "__main__":
    main()
