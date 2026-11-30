"""Contrast report for tokens.css (WCAG 2.x). python3 contrast.py  -> text 4.5, UI/graphics 3."""
import re, os
css = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tokens.css')).read()
HEX = r'--([\w-]+):\s*(#[0-9a-fA-F]{6})'
def lum(h):
    h = h.lstrip('#'); r, g, b = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    f = lambda c: c/12.92 if c <= .03928 else ((c+.055)/1.055)**2.4
    return .2126*f(r)+.7152*f(g)+.0722*f(b)
def cr(a, b):
    x, y = sorted([lum(a), lum(b)], reverse=True); return (x+.05)/(y+.05)
base = dict(re.findall(HEX, re.search(r':root, :root\[data-theme="light"\] \{(.*?)\}', css, re.S).group(1)))
themes = {'light': base}
for name in ('dark', 'sunlit', 'oled'):
    blk = re.search(r':root\[data-theme="%s"\] \{(.*?)\}' % name, css, re.S).group(1)
    themes[name] = {**base, **dict(re.findall(HEX, blk))}
text = [('ink','bg'),('ink','tone'),('ink','tone-2'),('ink-2','bg'),('ink-2','tone'),('ink-3','bg'),('ink-3','tone'),('ink-3','tone-2'),
        ('on-ink','ink'),('on-ink','ink-hover'),('on-ink','ink-press'),
        ('danger','bg'),('danger','tone'),('warning','bg'),('warning','tone'),('success','bg'),('success','tone')]
ui = [('line-strong','bg'),('line-strong','tone'),('ink','bg')]
fails = 0
for n, v in themes.items():
    print(n.upper())
    for a, c in text + ui:
        need = 3 if (a, c) in ui else 4.5
        r = cr(v[a], v[c]); ok = r >= need; fails += (not ok)
        print(f"  {a:12s} on {c:9s} {r:5.1f}  need {need}  {'ok' if ok else 'FAIL'}")
print('FAILURES:', fails)
