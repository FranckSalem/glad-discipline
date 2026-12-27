package cd.salem.discipline;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Base64;
import java.util.Iterator;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Partage par GitHub. L'état est un ensemble de fiches {id: {k, u, ...}} ; pour une même fiche, la plus récente (u) gagne.
 * Chaque sanction et chaque versement est une fiche à part : deux téléphones peuvent donc écrire en même temps sans rien perdre.
 * Aucun appel Android ici : tout se teste sur ordinateur.
 */
final class Synchro {
  static String BRANCHE = "donnees";
  static final String FICHIER = "donnees.glad", ENTETE = "GLAD1", INVITE = "GLADINV1";

  static final class Erreur extends Exception { Erreur(String m) { super(m); } }
  static final class Resultat { JSONObject distant; boolean envoye; }

  private static final class Rep { int code; String corps = ""; JSONObject json() throws JSONException { return new JSONObject(corps); } }

  final String api, depot, jeton, passe;
  int pause = 700;

  Synchro(String api, String depot, String jeton, String passe) { this.api = api; this.depot = depot; this.jeton = jeton; this.passe = passe; }

  static boolean plusRecent(JSONObject a, JSONObject b) {
    if (b == null) return true;
    long x = a.optLong("u"), y = b.optLong("u");
    return x != y ? x > y : a.optString("t").compareTo(b.optString("t")) > 0;
  }

  /** Ajoute dans « dans » les fiches plus récentes de « de ». Rend celles qui ont changé. */
  static JSONObject fusionner(JSONObject dans, JSONObject de) throws JSONException {
    JSONObject neuf = new JSONObject();
    for (Iterator<String> i = de.keys(); i.hasNext(); ) {
      String id = i.next();
      JSONObject f = de.optJSONObject(id);
      if (f != null && plusRecent(f, dans.optJSONObject(id))) { dans.put(id, f); neuf.put(id, f); }
    }
    return neuf;
  }

  /** Lit le fichier commun, y ajoute les fiches locales, et le renvoie s'il a changé. */
  Resultat lancer(JSONObject local) throws Exception {
    for (int essai = 0; essai < 6; essai++) {
      Rep r = appel("GET", "/contents/" + FICHIER + "?ref=" + BRANCHE, null);
      JSONObject tout = new JSONObject();
      String sha = null;
      byte[] sel = Coffre.hasard(16);
      if (r.code == 200) {
        JSONObject j = r.json();
        sha = j.getString("sha");
        String txt = new String(Base64.getMimeDecoder().decode(j.getString("content")), "UTF-8");
        try { tout = new JSONObject(Coffre.ouvrir(ENTETE, txt, passe)); }
        catch (Coffre.MauvaisPasse e) { throw new Erreur("Le mot de passe du groupe n'est pas le bon."); }
        catch (IllegalArgumentException e) { throw new Erreur("Le fichier commun est illisible. Rien n'a été modifié."); }
        sel = Coffre.sel(txt);
      } else if (r.code == 404) preparer();
      else refuser(r);
      Resultat res = new Resultat();
      int neuf = fusionner(tout, local).length();
      res.distant = tout;
      if (neuf == 0) return res;
      JSONObject c = new JSONObject().put("message", "Mise à jour").put("branch", BRANCHE)
          .put("content", Base64.getEncoder().encodeToString(Coffre.fermer(ENTETE, tout.toString(), passe, sel).getBytes("UTF-8")));
      if (sha != null) c.put("sha", sha);
      Rep w = appel("PUT", "/contents/" + FICHIER, c);
      if (w.code == 200 || w.code == 201) { res.envoye = true; return res; }
      // Un autre téléphone a écrit entre-temps : on relit et on recommence.
      if (w.code != 409 && w.code != 422) refuser(w);
      Thread.sleep(pause * (essai + 1) + (long) (Math.random() * pause));
    }
    throw new Erreur("Les autres téléphones écrivent en même temps. Nouvel essai dans une minute.");
  }

  private void preparer() throws Exception {
    Rep d = appel("GET", "", null);
    if (d.code == 404) throw new Erreur("Dépôt introuvable, ou la clé n'y a pas accès.");
    if (d.code != 200) refuser(d);
    if (appel("GET", "/git/ref/heads/" + BRANCHE, null).code == 200) return;
    Rep p = appel("GET", "/git/ref/heads/" + d.json().getString("default_branch"), null);
    if (p.code == 409 || p.code == 404) throw new Erreur("Le dépôt est vide. Ajoutez-y un premier fichier, par exemple un README.");
    if (p.code != 200) refuser(p);
    Rep b = appel("POST", "/git/refs", new JSONObject().put("ref", "refs/heads/" + BRANCHE).put("sha", p.json().getJSONObject("object").getString("sha")));
    if (b.code != 201 && b.code != 422) refuser(b);
  }

  private static void refuser(Rep r) throws Erreur {
    if (r.code == 401) throw new Erreur("La clé GitHub est fausse ou expirée.");
    if (r.code == 429 || (r.code == 403 && r.corps.contains("rate limit"))) throw new Erreur("GitHub demande de patienter. Nouvel essai plus tard.");
    if (r.code == 403 || r.code == 404) throw new Erreur("La clé GitHub ne permet pas d'écrire. Il faut « Contents : Read and write ».");
    throw new Erreur("GitHub ne répond pas correctement (code " + r.code + ").");
  }

  private Rep appel(String methode, String chemin, JSONObject corps) throws Exception {
    HttpURLConnection c = (HttpURLConnection) new URL(api + "/repos/" + depot + chemin).openConnection();
    try {
      c.setRequestMethod(methode);
      c.setConnectTimeout(20000); c.setReadTimeout(40000); c.setUseCaches(false);
      c.setRequestProperty("Authorization", "Bearer " + jeton);
      c.setRequestProperty("Accept", "application/vnd.github+json");
      c.setRequestProperty("X-GitHub-Api-Version", "2022-11-28");
      c.setRequestProperty("User-Agent", "Glad-Discipline");
      if (corps != null) {
        c.setDoOutput(true);
        c.setRequestProperty("Content-Type", "application/json; charset=utf-8");
        c.getOutputStream().write(corps.toString().getBytes("UTF-8"));
      }
      Rep r = new Rep();
      r.code = c.getResponseCode();
      InputStream in = r.code < 400 ? c.getInputStream() : c.getErrorStream();
      if (in != null) {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] b = new byte[8192];
        for (int n; (n = in.read(b)) > 0; ) o.write(b, 0, n);
        r.corps = o.toString("UTF-8");
      }
      return r;
    } catch (IOException e) {
      throw new Erreur("Pas de connexion. L'envoi se fera au retour du réseau.");
    } finally { c.disconnect(); }
  }
}
