"""Parcours complet dans Chrome, à la taille du téléphone. Captures dans build/ecrans/."""
import os, sys, pathlib
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent; O = R/'build/ecrans'; O.mkdir(parents=True, exist_ok=True)
SHIM = """window.J=[];window.Native={fiches:()=>localStorage.f||'{}',config:()=>localStorage.c||'{}',ajouter:s=>{const f=JSON.parse(localStorage.f||'{}');Object.assign(f,JSON.parse(s));localStorage.f=JSON.stringify(f);return true},
regler:s=>{localStorage.c=s;return true},synchroniser:()=>setTimeout(()=>App.synchro({ok:true,neuf:0}),50),inviter:r=>'GLADINV1.abc.def-'+r,ouvrirInvitation:(c,p)=>p==='bon'?JSON.stringify({depot:'a/b',jeton:'github_pat_x',role:'caisse'}):'passe',
rapport:(s,n,e)=>{J.push(n+' '+e);window.SPEC=s;return true},sombre:()=>false,notifs(){},partager:(t,w)=>J.push(t),copier(){},lien:u=>J.push(u),barres(){}};"""
bad = []
def ok(n, c): print('OK   ' if c else 'ECHEC', n); c or bad.append(n)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'))
    c = b.new_context(viewport=dict(width=384, height=790), device_scale_factor=2, timezone_id='Africa/Kinshasa', has_touch=True)
    g = c.new_page(); g.set_default_timeout(5000); g.on('pageerror', lambda e: bad.append(str(e)) or print('ERREUR', e))
    g.clock.install(time='2026-12-10T15:20:00+01:00'); g.add_init_script(SHIM)
    g.route('**/membres.js', lambda r: r.fulfill(body="const MEMBRES=['Fr Paul A.','Sr Marie B.','Fr Jean-Baptiste au Nom Très Long K.','Sr Anne C.'];", content_type='text/javascript'))
    g.goto(f'file://{R}/web/index.html'); g.wait_for_timeout(300)
    def shot(n): g.clock.run_for(400); g.screenshot(path=str(O/f'{n}.png')); ok(n+' : rien ne dépasse', g.evaluate("document.documentElement.scrollWidth<=innerWidth && (!$('.feuille')||$('.feuille').scrollWidth<=$('.feuille').clientWidth)"))
    a = lambda s: g.click(s)
    act = lambda n, v=None, z='': g.click(f'{z} [data-a={n}]' + (f'[data-v="{v}"]' if v is not None else ''))
    txt = lambda s: g.locator(s).first.inner_text().replace('\u202f', ' ').replace('\xa0', ' ')
    ok('ouverture affichée', g.locator('#ouverture').count() == 1)
    for t in [.9, 1.5, 2.2, 3.4, 5.8]:
        g.evaluate("t=>{const e=document.createElement('canvas');e.id='essai';e.width=768;e.height=1580;e.style='position:fixed;inset:0;z-index:200;width:384px;height:790px';document.body.append(e);const c=e.getContext('2d');c.scale(2,2);Ouverture.image(c,t,384,790)}", t); g.screenshot(path=str(O/f'00-{t}.png')); g.evaluate("$('#essai').remove()")
    a('#ouverture'); g.clock.run_for(500); ok("toucher passe l'ouverture", g.locator('#ouverture').count() == 0)
    shot('01-debut'); act('etape', 'creer'); act('okCreer'); ok('nom exigé', g.locator('.err').count() == 1)
    g.fill('#f-nom', 'Responsable'); g.fill('#f-mt', '1 000'); shot('02-creer'); act('okCreer'); shot('03-accueil-vide')
    ok('4 membres, 7 règles', g.evaluate("membres().length") == 4 and g.evaluate("V('r').length") == 7)
    # habillement : 2 personnes, 2 piles
    act('nouvelle'); act('okSanction'); ok('personne exigée', 'personne' in txt('.err'))
    act('qui', 'm00'); act('qui', 'm01'); act('regle', 'r06'); shot('04-sanction'); ok('équivalent', '2 000 FC' in txt('.res')); act('okSanction'); ok('2 sanctions', g.evaluate("V('s').length") == 2)
    # dérangement léger : 2 avertissements puis sanction
    for i in range(2): g.clock.run_for(1000); act('nouvelle'); act('qui', 'm02'); act('regle', 'r02'); act('avertir')
    act('nouvelle'); act('qui', 'm02'); act('regle', 'r02'); ok('2 avertissements atteints', '2 avertissements sur 2' in txt('.res.a')); g.locator('.res.a').scroll_into_view_if_needed(); shot('05-avertis'); g.clock.run_for(1000); act('okSanction')
    ok('compteur remis à zéro', g.evaluate("C.avertis(R,'m02','r02')") == 0)
    # décision du disciplinaire en francs, antidatée
    act('nouvelle'); act('qui', 'm03'); act('libre', '1'); g.fill('#f-motif', 'Absence sans prévenir'); a('[data-k=type][data-v=fc]'); g.fill('#f-mt', '1500'); g.fill('#f-jour', '2026-12-01')
    ok('saisie gardée', g.input_value('#f-motif') == 'Absence sans prévenir'); g.evaluate("document.querySelector('.feuille').scrollTop=9999"); shot('06-libre'); act('okSanction')
    ok('bloquée après 7 jours', g.evaluate("C.bilan(R,auj()).bloques.join()") == 'm03')
    # partiel puis excédent
    act('payer'); shot('07-qui-paie'); act('payeur', 'm00'); g.fill('#f-mt', '600'); ok('reste 1 400', 'Reste 1 400 FC' in txt('#res b')); shot('08-partiel'); act('okPayer'); ok('annonce du reste', '1 400' in txt('#toast'))
    act('payer'); act('payeur', 'm00'); g.fill('#f-mt', '2000'); ok('600 d avance', "600 FC d'avance" in txt('#res b')); shot('09-excedent'); act('okPayer')
    ok('caisse 2 600 dont 600 d avance', g.evaluate("(b=>b.caisse+'/'+b.avance)(C.bilan(R,auj()))") == '2600/600'); shot('10-accueil')
    g.evaluate("scrollTo(0,9999)"); shot('10b-accueil-bas'); g.evaluate("scrollTo(0,0)")
    # hausse du prix : l'ancienne dette ne bouge pas
    act('page', 'regles', 'nav'); act('prix'); g.fill('#f-mt', '1500'); shot('11-prix'); act('okPrix'); shot('12-reglement')
    ok('ancienne dette inchangée', g.evaluate("dettes('m01')[0].st.reste") == 2000)
    act('page', 'sanctions', 'nav'); shot('13-sanctions'); act('partager', 'dues'); print(g.evaluate("J.at(-1)"))
    act('sanction', g.evaluate("dettes('m01')[0].id")); act('payerCelle'); a('[data-k=type][data-v=pile]'); a('[data-k=n][data-v="1"]'); a('[data-k=n][data-v="1"]'); ok('2 piles soldent', 'bon' in txt('#res b')); shot('14-piles'); act('okPayer')
    act('filtre', 'payees'); act('sanction', g.evaluate("V('s').find(s=>s.mid=='m00').id")); shot('15-detail'); act('fermer')
    # l'avance paie la punition suivante, puis on la rend
    act('nouvelle'); act('qui', 'm00'); act('regle', 'r00'); ok('avance annoncée', '600 FC' in txt('.res.v')); g.locator('.res.v').scroll_into_view_if_needed(); shot('33-avance-annoncee'); act('okSanction')
    N = g.evaluate("V('s').sort((a,b)=>b.c-a.c)[0].id"); ok('avance déduite', g.evaluate(f"st(sanction('{N}')).reste") == 900); g.evaluate(f"A.sanction('{N}')"); shot('34-avance-deduite'); act('fermer'); g.evaluate(f"poser({{'{N}':{{x:1}}}})")
    act('page', 'membres', 'nav'); act('membre', 'm00'); shot('35-membre-avance'); act('rendre'); act('rendre'); ok('avance rendue', g.evaluate("C.bilan(R,auj()).avance") == 0 and g.evaluate("C.bilan(R,auj()).caisse") == 2000); act('fermer'); g.evaluate("A.sanction(V('s').find(s=>s.mid=='m00').id)")
    act('annuler'); g.fill('#f-raison', 'Erreur de personne'); shot('16-annuler'); act('okAnnuler'); ok('annulée : 2 000 d avance', g.evaluate("C.bilan(R,auj()).avance") == 2000)
    # contributions
    act('page', 'caisse', 'nav'); shot('36-caisse-vide'); act('ftarif'); ok('2 000 par mois proposés', '2 000 FC' in txt('#totTarif b')); shot('37-tarif'); act('desMois', '-1'); act('okTarif'); ok('début en novembre', g.evaluate("C.tarifs(R)[0].des") == '2026-11')
    def donne(m, n): act('cpayer', z='main'); act('cpayeur', m); g.fill('#f-mt', n)
    donne('m00', '5000'); ok('5 000 : 2 mois + 1 000', "1 000 FC d'avance" in txt('#suite b') and 'Janvier 2027 : 1 000 FC sur 2 000 FC' in txt('#suite')); shot('38-contrib-5000'); act('okContrib')
    donne('m01', '1200'); ok('1 200 : reste 2 800', 'Reste 2 800 FC' in txt('#suite b')); shot('39-contrib-1200'); act('okContrib')
    act('cpayer', z='main'); act('cpayeur', 'm02'); act('cmontant', '4000'); act('okContrib'); shot('40-caisse'); ok('décembre : 2 complets', '2 payés' in txt('.compte'))
    act('mois', '-1'); shot('41-caisse-novembre'); ok('novembre : 1 en partie', '1 en partie' in txt('.compte')); act('mois', '1'); act('mois', '1'); ok('janvier : avance visible', 'Janvier 2027' in txt('.mois b') and '1 en partie' in txt('.compte')); act('mois', '-1')
    act('partager', 'contrib'); print(g.evaluate("J.at(-1)")); act('cmembre', 'm01'); shot('42-contrib-membre'); act('partager', 'crappel'); print(g.evaluate("J.at(-1)")); act('fermer'); ok('caisse contributions 10 200', g.evaluate("C.caisseContrib(R)") == 10200)
    act('page', 'accueil', 'nav'); g.evaluate("scrollTo(0,500)"); shot('43-accueil-contrib')
    act('page', 'membres', 'nav'); act('membre', 'm03'); act('fmembre', z='#sheet'); shot('44-modifier-membre'); act('contribue'); act('okMembre'); ok('ne participe plus', g.evaluate("contribs().length") == 3)
    act('page', 'sanctions', 'nav'); g.evaluate("window.NET=()=>(b=>b.reste-b.avance)(C.bilan(R,auj()));window.AV=NET()"); act('anciennes'); act('okAnciennes'); ok('saisie exigée', 'au moins' in txt('.err'))
    g.fill('[data-c=p_m00]', '3'); g.fill('[data-c=f_m00]', '1 500'); g.fill('[data-c=f_m01]', '700'); g.fill('#f-prix', '800'); ok('total 4 600', '4 600 FC' in txt('#totAnc b')); a('[data-k=delai][data-v="1"]'); ok('saisie gardée', g.input_value('[data-c=p_m00]') == '3'); g.evaluate("document.querySelector('.feuille').scrollTop=0"); shot('29-anciennes'); g.evaluate("document.querySelector('.feuille').scrollTop=9999"); shot('30-anciennes-bas'); act('okAnciennes')
    ok('3 dettes ajoutées, 4 600', g.evaluate("NET()-AV") == 4600 and g.evaluate("V('s').filter(s=>s.anc).length") == 3); ok('pas de blocage immédiat', g.evaluate("C.bilan(R,auj()).bloques.join()") == 'm03'); ok('prix actuel inchangé', g.evaluate('C.prix(R)') == 1500)
    g.evaluate("A.anciennes('m00')"); ok('signale le déjà noté', '3 piles' in txt('.anc .t-a')); ok('une seule personne', g.locator('.anc').count() == 1); shot('31-ancienne-seule'); act('fermer')
    g.evaluate("A.sanction(V('s').find(s=>s.anc&&s.type=='pile').id)"); ok("origine affichée", "avant l'application" in txt('.feuille')); shot('32-detail-ancienne'); act('payerCelle'); g.fill('#f-mt', '100'); ok('avance de 2 000 déduite, puis partiel', 'Reste 300 FC' in txt('#res b')); act('fermer')
    act('page', 'accueil', 'nav'); g.evaluate("V('s').filter(s=>s.anc).forEach(s=>poser({[s.id]:{x:1}}))"); act('rapport'); ok('ce mois : 4 sanctions', '4 sanctions' in txt('#apercu b')); shot('27-rapport')
    act('choisir', 'dernier'); ok('mois dernier vide', 'Aucune' in txt('#apercu b')); act('choisir', 'dates'); g.fill('#f-du', '2026-12-01'); g.fill('#f-au', '2026-12-05'); ok('dates au choix', '1 sanction' in txt('#apercu b')); shot('28-rapport-dates')
    act('okRapport', 'envoyer'); ok('nom du fichier', g.evaluate("J.at(-1)") == 'Rapport discipline Glad 2026-12-01 au 2026-12-05.xlsx true'); act('choisir', 'tout'); act('okRapport', 'garder'); (O.parent/'rapport.json').write_text(g.evaluate("SPEC")); act('fermer')
    act('page', 'membres', 'nav'); shot('17-membres'); act('membre', 'm03'); shot('18-membre'); act('fmembre', 'm03'); act('retirerMembre'); ok('retrait refusé si dette', 'attente' in txt('.err')); g.fill('#f-nom', 'Sr Anne D.'); act('okMembre'); ok('nom modifié', g.evaluate("nom('m03')") == 'Sr Anne D.')
    act('fmembre'); g.fill('#f-nom', 'Fr Nouveau'); act('okMembre'); ok('membre ajouté', g.evaluate("membres().length") == 5)
    act('page', 'regles', 'nav'); act('fregle', 'r01'); shot('19-regle'); act('fermer')
    act('page', 'accueil', 'nav'); act('partager', 'bloques'); act('reglages'); shot('20-reglages'); act('fpartage'); shot('21-partage')
    mp = g.evaluate("F.passe"); ok('mot de passe solide ' + mp, len(mp) == 24); act('okPartage'); ok('clé exigée', 'clé' in txt('.err'))
    g.fill('#f-depot', 'https://github.com/FranckSalem/glad-discipline'); g.fill('#f-jeton', 'github_pat_abc'); act('okPartage'); g.clock.run_for(200); shot('22-partage-ok'); ok('dépôt nettoyé', g.evaluate("cf.depot") == 'FranckSalem/glad-discipline')
    act('inviter'); shot('23-inviter'); act('envoyerCode'); ok('code envoyé sans mot de passe', 'GLADINV1' in g.evaluate("J.at(-1)") and mp not in g.evaluate("J.at(-1)")); act('fermer')
    g.evaluate("A.reglages()"); a('[data-k=theme][data-v=nuit]'); act('fermer'); shot('24-nuit'); act('payer'); shot('25-nuit-payer'); act('fermer')
    g.set_viewport_size(dict(width=320, height=640)); g.evaluate('A.anciennes()'); shot('petit-anciennes'); act('fermer')
    for v in ['accueil', 'sanctions', 'caisse', 'membres', 'regles']: act('page', v, 'nav'); shot('petit-' + v)
    # deuxième téléphone, rôle caisse
    g.evaluate("localStorage.clear()"); g.reload(); a('#ouverture'); g.clock.run_for(500); g.set_viewport_size(dict(width=384, height=790)); act('etape', 'rejoindre'); g.fill('#f-nom', 'Caissière'); g.fill('#f-code', 'Bonjour : GLADINV1.abc.def merci'); g.fill('#f-passe', 'faux'); act('okRejoindre'); ok('mauvais mot de passe', 'mot de passe' in txt('.err')); shot('26-rejoindre')
    g.fill('#f-passe', 'bon'); act('okRejoindre'); ok('la caisse ne sanctionne pas', g.locator('[data-a=nouvelle]').count() == 0 and g.locator('[data-a=payer]').count() == 1); act('page', 'caisse', 'nav'); ok('la caisse ne fixe pas le montant', g.locator('[data-a=ftarif]').count() == 0)
    b.close()
print('ECHECS :', bad) if bad else print('tout est bon'); sys.exit(bool(bad))
