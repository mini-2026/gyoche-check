# 버튼 여러 개인 알림이 창 위에 떠도 글자가 세로로 깨지거나 버튼이 잘리지 않는지: python3 tests/toast_test.py [index.html]
import sys, os, json, datetime
from playwright.sync_api import sync_playwright
f = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.abspath(__file__)) + '/../android/assets/index.html')
d = (datetime.date.today() + datetime.timedelta(days=2)).isoformat()
S = {'v': 1, 'items': [{'id': 't1', 'cat': 'food', 'name': '우유', 'exp': d, 'start': datetime.date.today().isoformat(), 'loc': '냉장'}], 'events': [], 'shop': [], 'fav': []}
JS = '''() => { const t = document.querySelector('.toast.act'); if (!t) return null; const r = t.getBoundingClientRect(), m = t.firstChild.getBoundingClientRect();
 return { h: Math.round(r.height), msgW: Math.round(m.width), top: Math.round(r.top), n: t.querySelectorAll('button').length, cut: [...t.querySelectorAll('button')].filter(b => { const q = b.getBoundingClientRect(); return q.right > r.right + 1 || q.left < r.left - 1 || q.bottom > r.bottom + 1; }).length }; }'''
bad = 0
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    for w in (320, 360, 430):
        for dark in (False, True):
            for zoom in (1, 1.3):
                c = b.new_context(viewport={'width': w, 'height': 780}, color_scheme='dark' if dark else 'light', device_scale_factor=2)
                pg = c.new_page(); errs = []
                pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if 'Content Security' in m.text else None)
                pg.add_init_script("if(!localStorage.gyoche_v1)localStorage.gyoche_v1=" + json.dumps(json.dumps(S)))
                pg.goto('file://' + f); pg.wait_for_timeout(500)
                pg.evaluate("document.querySelectorAll('.dim').forEach(e=>e.remove())")
                pg.evaluate("[...document.querySelectorAll('main *, #app *, body *')].filter(e=>!e.children.length&&e.textContent.trim()==='우유').pop().click()")
                pg.wait_for_timeout(200)
                pg.evaluate("document.querySelector('.sheet [data-a=eaten]').click()"); pg.wait_for_timeout(150)
                if dark: pg.evaluate("document.documentElement.dataset.theme='dark'")
                a = pg.evaluate(JS)
                pg.evaluate("document.querySelector('#fab').click()"); pg.wait_for_timeout(400)
                if zoom != 1: pg.evaluate("document.querySelector('.toast').style.fontSize='18px';document.querySelectorAll('.toast button').forEach(b=>b.style.fontSize='17px')")
                z = pg.evaluate(JS)
                ok = a and z and z['n'] == 3 and z['cut'] == 0 and z['msgW'] >= 120 and z['h'] < 220 and not errs
                bad += not ok
                print('✅' if ok else '❌', w, 'dark' if dark else 'light', zoom, z, errs[:2])
                if zoom == 1 and os.environ.get('SHOT') and w == 360: pg.screenshot(path=os.environ['SHOT'] + ('d' if dark else 'l') + '.png')
                c.close()
    b.close()
sys.exit(1 if bad else 0)
