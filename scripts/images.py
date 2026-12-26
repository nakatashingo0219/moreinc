"""画像を入れる場所を全レッスンから集めて一覧(CSV)にする。使い方: python3 scripts/images.py 出力CSV"""
import csv, html, pathlib, re, sys
rows = []
for page in sorted(pathlib.Path('lessons').glob('*/*/index.html')):
    s = page.read_text()
    for m in re.finditer(r'<div class="capture-pending">.*?<p>(.*?)</p><small>(.*?)</small>', s, re.S):
        desc, name = (html.unescape(re.sub(r'<.*?>', '', x)) for x in m.groups())
        sec = re.findall(r'id="section-(\d+)"', s[:m.start()])
        rows.append([page.parent.name, f'セクション{sec[-1]}' if sec else '冒頭', name, desc,
                     '済' if (page.parent / name).exists() else '未'])
with open(sys.argv[1], 'w', newline='', encoding='utf-8') as f:
    w = csv.writer(f)
    w.writerow(['レッスン', '場所', 'ファイル名', '画像の内容', '状態'])
    w.writerows(rows)
print(f'画像 {len(rows)}か所 / 未 {sum(r[4] == "未" for r in rows)}か所')
