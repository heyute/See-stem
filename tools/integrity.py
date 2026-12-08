#!/usr/bin/env python3
"""바깥에서 받아 온 리소스의 해시를 다시 계산해서 기록해요.

  python3 tools/integrity.py            # 해시를 계산해 js/integrity.js, index.html(import map·CSP)을 고쳐요
  python3 tools/integrity.py --check    # 고치지 않고, 기록과 실제 파일이 같은지만 확인해요 (다르면 종료 코드 1)
  python3 tools/integrity.py --root DIR # 다른 폴더(시험용 사본 등)에 대해 실행해요

기록 원본은 tools/external.json 이에요. 새 리소스를 넣을 때는 거기에 출처와 원본 해시를 먼저 적어요.
"""
import base64, hashlib, json, os, re, sys

args = sys.argv[1:]
root = os.path.abspath(args[args.index('--root') + 1]) if '--root' in args else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
check = '--check' in args

def sri(path):
    with open(os.path.join(root, path), 'rb') as f:
        return 'sha384-' + base64.b64encode(hashlib.sha384(f.read()).digest()).decode()

manifest = json.load(open(os.path.join(root, 'tools', 'external.json'), encoding='utf8'))
res = manifest['resources']
hashes = {r['path']: sri(r['path']) for r in res}

# 1) js/integrity.js — 실행할 때 대조하는 기록
fonts = [{'path': r['path'], 'family': r['family'], 'weight': r.get('weight', '400')} for r in res if r['kind'] == 'font']
modules = [r['path'] for r in res if r['kind'] == 'module']
js = ('// 자동 생성 파일이에요 (tools/integrity.py). 직접 고치지 마세요.\n'
      '// 바깥에서 받아 온 리소스의 SHA-384 해시. 쓰기 전에 js/verify.js 가 이 값과 대조해요. 출처는 tools/external.json.\n'
      'const INTEGRITY=' + json.dumps(hashes, ensure_ascii=False, indent=1) + ';\n'
      'const INTEGRITY_MODULES=' + json.dumps(modules, ensure_ascii=False) + ';\n'
      'const INTEGRITY_FONTS=' + json.dumps(fonts, ensure_ascii=False) + ';\n')

# 2) index.html — import map(브라우저가 모듈을 불러올 때 직접 대조) + CSP(기록된 것 말고는 바깥 코드 실행 금지)
importmap = json.dumps({'imports': {}, 'integrity': {'./' + p: hashes[p] for p in modules}}, ensure_ascii=False, indent=1)
im_hash = 'sha256-' + base64.b64encode(hashlib.sha256(importmap.encode('utf8')).digest()).decode()
csp = ("default-src 'self'; script-src 'self' '" + im_hash + "'; style-src 'self' 'unsafe-inline'; "
       "img-src 'self' data: blob:; font-src 'self'; "
       "connect-src 'self' https://*.googleapis.com https://*.firebasedatabase.app wss://*.firebasedatabase.app; "
       "frame-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'")
html_p = os.path.join(root, 'index.html')
html = open(html_p, encoding='utf8').read()
block = ('<!-- INTEGRITY:BEGIN (tools/integrity.py 가 자동으로 고쳐요) -->\n'
         '<meta http-equiv="Content-Security-Policy" content="' + csp + '">\n'
         '<script type="importmap">' + importmap + '</script>\n'
         '<!-- INTEGRITY:END -->')
new_html, n = re.subn(r'<!-- INTEGRITY:BEGIN.*?<!-- INTEGRITY:END -->', lambda m: block, html, flags=re.S)
if n != 1:
    sys.exit('index.html 에 INTEGRITY:BEGIN / INTEGRITY:END 표시가 1개 있어야 해요.')

js_p = os.path.join(root, 'js', 'integrity.js')
old_js = open(js_p, encoding='utf8').read() if os.path.exists(js_p) else ''
if check:
    ok = old_js == js and new_html == html
    for p, h in hashes.items():
        print(('같음  ' if p in old_js and h in old_js else '다름  ') + h + '  ' + p)
    print('기록과 파일이 같아요.' if ok else '기록과 파일이 달라요! tools/integrity.py 를 실행하거나, 파일이 바뀐 이유를 확인하세요.')
    sys.exit(0 if ok else 1)
open(js_p, 'w', encoding='utf8').write(js)
open(html_p, 'w', encoding='utf8').write(new_html)
for p, h in hashes.items():
    print(h + '  ' + p)
print('import map 해시', im_hash)
