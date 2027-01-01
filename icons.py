from playwright.sync_api import sync_playwright
import base64,pathlib
f=base64.b64encode(pathlib.Path('node_modules/@fontsource/noto-naskh-arabic/files/noto-naskh-arabic-arabic-400-normal.woff2').read_bytes()).decode()
with sync_playwright() as p:
    b=p.chromium.launch(); 
    for s in (192,512):
        pg=b.new_page(viewport={'width':s,'height':s})
        pg.set_content(f'<style>@font-face{{font-family:n;src:url(data:font/woff2;base64,{f})}}body{{margin:0;width:{s}px;height:{s}px;background:#48654a;color:#fbfaf5;display:grid;place-items:center;font:{s*.55}px/1 n}}div{{transform:translateY(-6%)}}</style><div>ح</div>')
        pg.wait_for_timeout(300); pg.screenshot(path=f'dist/pwa/icon-{s}.png')
    b.close()
