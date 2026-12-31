# Glad Discipline

Application Android du groupe de louange Glad (Paroisse Ditalala) : sanctions du règlement, décisions du disciplinaire, paiements en piles ou en francs, reste dû et monnaie à remettre.

## Partage entre téléphones, sans serveur

Les téléphones écrivent dans un seul fichier, `donnees.glad`, sur la branche `donnees` de ce dépôt. Ce fichier est chiffré (AES-256) avec le mot de passe du groupe : les visiteurs du dépôt ne peuvent lire ni les noms ni les montants. **N'effacez pas la branche `donnees`.**

Ne mettez jamais dans ce dépôt : le mot de passe du groupe, une clé GitHub, la clé de signature, `web/membres.js` (la liste des membres), ou `web/roi.js` et `web/reglement.pdf` (le règlement ; `python3 outils/roi.py fichier.pdf` les recrée).

## Compiler

Sur Ubuntu 24.04 : `sudo apt install openjdk-17-jdk-headless aapt dalvik-exchange apksigner zipalign libandroid-23-java`, puis `CLE=cle.p12 CLE_MDP=… ./build.sh`. Il faut toujours la même clé de signature pour que les mises à jour s'installent. Augmentez `versionCode` dans `AndroidManifest.xml` à chaque version.

Pour préremplir les membres : `web/membres.js` contient `const MEMBRES = ['Nom 1', 'Nom 2'];`.

- `web/calcul.js` : tous les calculs d'argent, vérifiés par `tests/calcul.test.js`
- `src/.../Synchro.java` et `Coffre.java` : partage et chiffrement, vérifiés par `tests/SynchroTest.java`
- `tests/interface.py` : parcours complet des écrans
