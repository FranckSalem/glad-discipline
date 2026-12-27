"""Le SDK de compilation (Android 6) ne connaît pas les attributs d'ouverture d'Android 12.
Le style v31 utilise deux attributs provisoires ; ce script les remplace dans resources.arsc par
android:windowSplashScreenBackground (0x0101062c) et android:windowSplashScreenAnimatedIcon (0x0101062d)."""
import re, struct, sys, zipfile
apk, gen, sortie = sys.argv[1:4]
r = open(gen, encoding='utf-8').read()
ids = {n: int(re.search(r'\b%s=(0x[0-9a-f]+)' % n, r).group(1), 16) for n in ('aaFond', 'abIcone')}
with zipfile.ZipFile(apk) as a, zipfile.ZipFile(sortie, 'w') as z:
    for i in a.infolist():
        d = a.read(i)
        if i.filename == 'resources.arsc':
            for n, v in (('aaFond', 0x0101062c), ('abIcone', 0x0101062d)):
                p = struct.pack('<I', ids[n]); assert d.count(p) == 1, (n, d.count(p)); d = d.replace(p, struct.pack('<I', v))
        z.writestr(i, d, i.compress_type)
