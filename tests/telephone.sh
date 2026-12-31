#!/usr/bin/env bash
# Essai sur un téléphone Android simulé : ouverture, démarrage, connexion à GitHub avec une fausse clé.
set -u; mkdir -p essai; P=cd.salem.discipline
vue() { adb exec-out screencap -p > "essai/$1.png"; }
fin() {
  # Petites images et textes dans le journal, pour relire l'essai sans télécharger
  echo "TEXTES $(voir | grep -oE ' (text|package)="[^"]+"' | sort -u | tr '\n' ' ')"
  ffmpeg -v error -i essai/ouverture.mp4 -vf "fps=2,scale=150:-1,tile=8x2" -frames:v 1 -y essai/film.jpg
  for i in film echec 2-accueil 4-cle 5-reponse 6-enregistrer 7-etat; do [ -f essai/$i.png ] && ffmpeg -v error -i essai/$i.png -vf scale=300:-1 -y essai/$i.jpg; [ -f essai/$i.jpg ] && echo "IMAGE $i $(base64 -w0 essai/$i.jpg)"; done
  for i in essai/long-*.png; do n=$(basename $i .png); ffmpeg -nostdin -v error -i $i -q:v 5 -y essai/$n.jpg; base64 -w0 essai/$n.jpg | fold -w 6000 | sed "s/^/MORCEAU $n /"; echo; done
}
journal() { adb logcat -d -b all | grep -E 'cd\.salem|am_crash|am_anr|am_proc_died|wm_set_resumed|wm_finish|wm_task_to_back|wm_pause|lowmemorykiller|crash_dump|Renderer' | cut -c1-230 | tail -70 | sed 's/^/JOURNAL /'; }
trap 'fin; journal' EXIT
voir() { adb shell uiautomator dump /sdcard/v.xml >/dev/null 2>&1; adb shell cat /sdcard/v.xml; }
toucher() { for i in $(seq 12); do c=$(voir | python3 -c "
import re,sys
for m in re.finditer(r'<node [^>]*>',sys.stdin.read()):
    n=m.group(0); t=re.search(r' text=\"([^\"]*)\"',n).group(1)+'|'+re.search(r'content-desc=\"([^\"]*)\"',n).group(1)+'|'+re.search(r'resource-id=\"([^\"]*)\"',n).group(1)
    if sys.argv[1].lower() in t.lower() and not (sys.argv[1]=='Allow|' and 't allow' in t.lower()):
        a=list(map(int,re.findall(r'\d+',re.search(r'bounds=\"([^\"]*)\"',n).group(1)))); print((a[0]+a[2])//2,(a[1]+a[3])//2); break" "$1"); [ -n "$c" ] && { adb shell input tap $c; sleep 1; return 0; }; sleep 1; adb shell input keyevent 224; done; echo "ECHEC : « $1 » introuvable"; vue echec; adb logcat -d | grep -iE 'Discipline|chromium|AndroidRuntime' | tail -40; exit 1; }
adb shell settings put global hide_error_dialogs 1; sleep 20
adb install Glad-Discipline.apk || exit 1
adb shell am start -W -n $P/.MainActivity >/dev/null; adb shell am force-stop $P; sleep 2; adb logcat -c
adb shell screenrecord --time-limit 12 --bit-rate 4000000 /sdcard/o.mp4 & sleep 1.5
adb shell am start -n $P/.MainActivity; wait; adb pull /sdcard/o.mp4 essai/ouverture.mp4
vue 1-debut; toucher "Commencer un suivi"; toucher f-nom; adb shell input text Essai; toucher f-mt; adb shell input text 1000; adb shell input keyevent 4; sleep 1; toucher "Ouvrir le suivi"; sleep 1; vue 2-accueil
toucher "Réglages"; toucher "Activer le partage"; vue 3-partage
toucher f-jeton; adb shell input text github_pat_faux; adb shell input keyevent 4; sleep 1
adb shell input swipe 500 1500 500 500; sleep 1; vue 4-cle; toucher "Activer"; sleep 3; vue 5-notifs; toucher "Allow|"; sleep 4; vue 5-reponse
voir > essai/fin.xml
# Rapport Excel : enregistré par l'écran d'Android, puis relu
adb shell am force-stop $P; adb shell am start -n $P/.MainActivity >/dev/null; for i in $(seq 25); do voir | grep -q 'text="Caisse des punitions"' && break; sleep 2; done; sleep 12; adb shell input tap 540 1100; sleep 2; adb shell input swipe 500 1500 500 500; sleep 2; toucher "Rapport Excel"; sleep 1; toucher "Enregistrer sur le"; sleep 4; vue 6-enregistrer; toucher "SAVE|"; sleep 4
F=$(adb shell find /sdcard/Download /sdcard/Documents -name "'*.xlsx'" 2>/dev/null | head -1 | tr -d '\r'); echo "rapport : $F"
adb pull "$F" essai/rapport.xlsx; unzip -tq essai/rapport.xlsx || { echo "ECHEC : rapport illisible"; exit 1; }
# État de compte en PDF, avec de vraies saisies
adb shell am force-stop $P; adb shell am start -n $P/.MainActivity >/dev/null; for i in $(seq 25); do voir | grep -q 'text="Caisse des punitions"' && break; sleep 2; done; sleep 12; adb shell input tap 540 1100; sleep 2
toucher "Membres"; toucher "Ajouter un membre"; toucher f-nom; adb shell input text Essai%sPersonne; adb shell input keyevent 4; sleep 1; toucher "Enregistrer"; sleep 1; toucher "Essai Personne"; adb shell input swipe 500 1700 500 900; sleep 1; toucher "Ajouter une ancienne"
toucher "|p_m"; adb shell input text 3; adb shell input keyevent 4; sleep 1; toucher "|f_m"; adb shell input text 1500; adb shell input keyevent 4; sleep 1; adb shell input swipe 500 1700 500 700; sleep 1; toucher "Enregistrer"; sleep 1
adb shell input swipe 500 900 500 1700; sleep 1; toucher "Voir son"; sleep 1; vue 7-etat; adb shell input swipe 500 1700 500 300; adb shell input swipe 500 1700 500 300; sleep 2; toucher "Enregistrer le PDF"; sleep 4; toucher "SAVE|"; sleep 4
F=$(adb shell find /sdcard/Download /sdcard/Documents -name "'*.pdf'" 2>/dev/null | head -1 | tr -d '\r'); echo "rapport : $F"; adb pull "$F" essai/etat.pdf; pdftoppm -r 80 -png essai/etat.pdf essai/pdf && cp essai/pdf-1.png essai/8-pdf.png && pdftotext essai/etat.pdf - | tr '\n' ' ' | grep -q "Essai Personne.*Ancienne punition" || { echo "ECHEC : PDF illisible"; exit 1; }
# Règlement : page affichée si le texte est fourni (absent du dépôt public)
adb logcat -d | grep -E "Uncaught|SyntaxError|ReferenceError" | grep -i asset && { echo "ECHEC : erreur dans la page"; exit 1; }
# Long dossier, écrit directement dans l'application (l'émulateur le permet)
adb root >/dev/null; sleep 4; adb shell am force-stop $P; python3 tests/dossier_long.py > essai/fiches.json; adb push essai/fiches.json /data/data/$P/files/fiches.json >/dev/null
adb shell "chown \$(stat -c %u:%g /data/data/$P/files) /data/data/$P/files/fiches.json; restorecon /data/data/$P/files/fiches.json; rm -f /sdcard/Download/*.pdf"
adb shell am start -n $P/.MainActivity >/dev/null; for i in $(seq 25); do voir | grep -q 'text="Caisse des punitions"' && break; sleep 2; done; sleep 12; adb shell input tap 540 1100; sleep 2
toucher "Membres"; toucher "Sr Dossier"; sleep 1; toucher "Voir son"; sleep 2; for i in $(seq 9); do adb shell input swipe 500 1700 500 300 150; done; sleep 2; toucher "Enregistrer le PDF"; sleep 4; toucher "SAVE|"; sleep 4
F=$(adb shell find /sdcard/Download /sdcard/Documents -name "'*.pdf'" 2>/dev/null | head -1 | tr -d '\r'); echo "rapport : $F"; adb pull "$F" essai/long.pdf; pdftoppm -r 80 -png essai/long.pdf essai/long; pdfinfo essai/long.pdf | grep Pages | sed 's/^/rapport : /'
 grep -oE ' text="[^"]+"' essai/fin.xml | tr '\n' ' '; echo
grep -qE "fausse ou expir|Pas de connexion" essai/fin.xml || { echo "ECHEC : réponse de GitHub non affichée"; exit 1; }
adb shell dumpsys jobscheduler | grep -c "$P/.Partage" | sed 's/^/tâches de synchronisation : /'
adb logcat -d -b crash | grep cd.salem && exit 1
adb logcat -d | grep -E "E Discipline" && exit 1
echo "téléphone : tout est bon"
