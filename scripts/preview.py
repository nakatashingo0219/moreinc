"""各レッスンを1ファイルにまとめ、タブで切り替える確認用ページを作る。使い方: python3 scripts/preview.py 出力先フォルダ"""
import base64, pathlib, sys, re
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
tabs = []
for d in sorted(pathlib.Path('lessons').glob('*/*/')):
    if not (d / 'index.html').exists():
        continue
    s = (d / 'index.html').read_text()
    for f in ('style.css', 'lesson.css'):
        s = s.replace(f'<link rel="stylesheet" href="{f}?v=1">', '<style>\n' + (d / f).read_text() + '\n</style>')
    for img in (d / 'assets').glob('*.png'):
        uri = 'data:image/png;base64,' + base64.b64encode(img.read_bytes()).decode()
        s = s.replace(f'<small>assets/{img.name}</small>', f'<small data-src="{uri}">assets/{img.name}</small>')
    js = ''
    for f in ('script.js', 'lesson.js'):
        s = s.replace(f'<script src="{f}?v=1" defer></script>\n', '')
        js += '<script>(()=>{\n' + (d / f).read_text().replace("'use strict';", '') + '\n})();</script>\n'
    (out / f'{d.name}.html').write_text(s.replace('</body>', js + '</body>'))
    title = re.search(r'<title>(.*?) \|', s).group(1)
    tabs.append((d.name, title))
buttons = ''.join(f'<button data-src="{n}.html" aria-pressed="{str(i == 0).lower()}">{t}</button>' for i, (n, t) in enumerate(tabs))
(out / 'index.html').write_text(f'''<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8"><title>Google広告講座 教材プレビュー</title>
<meta name="claude:search" content="Google広告講座のHTMLレッスンを確認するプレビュー。上のタブでレッスンを切り替える。">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{{margin:0;height:100%}}body{{display:flex;flex-direction:column;font-family:sans-serif}}
nav{{display:flex;gap:6px;overflow-x:auto;padding:8px;background:#102f46}}
button{{font:inherit;font-size:13px;white-space:nowrap;border:0;border-radius:4px;padding:8px 14px;background:#ffffff26;color:#fff;cursor:pointer}}
button[aria-pressed=true]{{background:#fff;color:#102f46;font-weight:700}}iframe{{flex:1;border:0;width:100%}}</style></head>
<body><nav>{buttons}</nav><iframe id="view" src="{tabs[0][0]}.html" title="教材"></iframe>
<script>document.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{{
document.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
document.getElementById('view').src=b.dataset.src}}))</script></body></html>''')
print([n for n, _ in tabs])
