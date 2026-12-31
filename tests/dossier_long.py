"""Faux dossier de 45 punitions, pour l'essai de l'état de compte sur plusieurs pages."""
import json
R = {'p1': dict(k='p', fc=600, c=1, u=1), 'm1': dict(k='m', nom='Sr Dossier Très Long É.', role='Chantre', c=1, u=1), 'ct': dict(k='ct', fc=500, nb=4, des='2027-01', c=1, u=1), 'cv1': dict(k='cv', mid='m1', n=3200, par='Trésorière', c=1798700000000, u=1)}
M = ["Arrivée après la prière matinale", "Consigne d'habillement non suivie pendant le culte du dimanche et la répétition de la veille", "Dérangement léger", "Absence sans prévenir"]
for i in range(45):
    pile = i % 2 == 0
    R[f's{i}'] = dict(k='s', mid='m1', rid='', motif=M[i % 4], type='pile' if pile else 'fc', qte=1 + i % 3 if pile else 500 * (1 + i % 5), prix=600, delai=7, jour=f'2026-{10 + i // 20:02d}-{1 + i % 20:02d}', par='Disciplinaire', c=1000 + i, u=1)
    if i < 20: R[f'v{i}'] = dict(k='v', sid=f's{i}', type='fc', n=(R[f's{i}']['qte'] * 600 if pile else R[f's{i}']['qte']) + (300 if i == 7 else 0), par='Trésorière', c=1798600000000 + i * 1000, u=1)
R['s3']['annule'] = 'Erreur'
print(json.dumps(R, ensure_ascii=False))
