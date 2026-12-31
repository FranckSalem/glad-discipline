"""Extrait le règlement d'un PDF vers web/roi.js (texte intégral) et web/reglement.pdf. Ces deux fichiers ne vont pas dans le dépôt public.
Usage : python3 outils/roi.py reglement.pdf"""
import json, re, shutil, subprocess, sys
brut = subprocess.run(['pdftotext', '-layout', sys.argv[1], '-'], capture_output=True, text=True, check=True).stdout
L = [x for x in brut.replace('\f', '\n').split('\n') if x.strip() and not re.match(r'\s*(Page \|\d+|ROI\s+LE GROUPE GLAD)\s*$', x)]
titre, chap, fin, col = L[0].strip(), [], [], {}
def coller(a, b): return a + ('' if a.endswith('-') else ' ') + b
for x in L[1:]:
    t = re.sub(r'\s+', ' ', x).strip()
    if t.startswith('CHAP '): chap.append({'t': t, 'arts': []}); continue
    m = re.match(r'Art (\d+)\s*\.?\s*(.*)', t)
    if m: chap[-1]['arts'].append({'n': int(m[1]), 'p': [m[2]]}); continue
    if fin or t.startswith('Fait à'): fin.append(t); continue
    a = chap[-1]['arts'][-1]
    noms = [n for n in re.split(r'\s{2,}', x.strip()) if n]
    if a['n'] == 2 and re.match(r'(Fr|Sr|Anc\.|Pa\.) ', re.sub(r'^\W+', '', noms[0])):
        for n in noms:
            n = re.sub(r'^\W+', '', n); c = x.index(n) // 22; col.setdefault(c, []).append(n)
        continue
    if t.startswith('-'): a['p'].append(t)
    else: a['p'][-1] = coller(a['p'][-1], t)
for a in chap[0]['arts']:
    if a['n'] == 2: a['l'] = [n for c in sorted(col) for n in col[c]]
R = {'titre': titre, 'chap': chap, 'fin': fin}
open('web/roi.js', 'w', encoding='utf-8').write('const ROI = ' + json.dumps(R, ensure_ascii=False, indent=1) + ';\n'); shutil.copy(sys.argv[1], 'web/reglement.pdf')
# Contrôle : exactement les mêmes mots que dans le PDF
mots = lambda s: sorted(re.findall(r'\w+', s)); tout = ' '.join([titre, *[c['t'] for c in chap], *['Art %d ' % a['n'] + ' '.join(a['p'] + a.get('l', [])) for c in chap for a in c['arts']], *fin])
assert mots(tout) == mots('\n'.join(L)), set(mots(tout)) ^ set(mots('\n'.join(L)))
print(len(mots(tout)), 'mots identiques au PDF ;', sum(len(c['arts']) for c in chap), 'articles')
