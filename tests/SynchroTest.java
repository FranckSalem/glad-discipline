package cd.salem.discipline;

import com.sun.net.httpserver.HttpServer;
import com.sun.net.httpserver.HttpExchange;
import java.net.InetSocketAddress;
import java.util.Base64;
import org.json.JSONObject;

/** Deux téléphones et un faux GitHub local. */
public class SynchroTest {
  static String contenu; static int sha = 0, conflits = 0, mauvaisCode = 0; static boolean branche = false, vide = false;
  static void ok(String n, boolean c) { System.out.println((c ? "OK    " : "ECHEC ") + n); if (!c) System.exit(1); }
  static JSONObject f(long u, String t) throws Exception { return new JSONObject().put("k", "s").put("u", u).put("t", t); }
  static void rep(HttpExchange x, int c, String s) throws Exception { byte[] b = s.getBytes("UTF-8"); x.sendResponseHeaders(c, b.length); x.getResponseBody().write(b); x.close(); }

  static synchronized void traiter(HttpExchange x) throws Exception {
    String p = x.getRequestURI().getPath(), m = x.getRequestMethod();
    String corps = new String(x.getRequestBody().readAllBytes(), "UTF-8");
    if (mauvaisCode > 0) { rep(x, mauvaisCode, "{}"); return; }
    if (!"Bearer cle".equals(x.getRequestHeaders().getFirst("Authorization"))) { rep(x, 401, "{}"); return; }
    if (p.equals("/repos/moi/depot")) rep(x, 200, "{\"default_branch\":\"main\"}");
    else if (p.endsWith("/heads/main")) rep(x, vide ? 409 : 200, "{\"object\":{\"sha\":\"abc\"}}");
    else if (p.endsWith("/heads/donnees")) rep(x, branche ? 200 : 404, "{}");
    else if (p.endsWith("/git/refs")) { branche = true; rep(x, 201, "{}"); }
    else if (p.endsWith("/contents/donnees.glad") && m.equals("GET")) {
      if (contenu == null) rep(x, 404, "{}");
      else rep(x, 200, new JSONObject().put("sha", "" + sha).put("content", contenu.replaceAll("(.{60})", "$1\n")).toString());
    } else if (m.equals("PUT")) {
      JSONObject j = new JSONObject(corps);
      if (!branche) { rep(x, 404, "{}"); return; }
      if (conflits > 0) { conflits--; rep(x, 409, "{}"); return; }
      if (contenu != null && !j.optString("sha").equals("" + sha)) { conflitsVus++; rep(x, contenu != null && !j.has("sha") ? 422 : 409, "{}"); return; }
      contenu = j.getString("content"); sha++; rep(x, 200, "{}");
    } else rep(x, 404, "{}");
  }
  static int conflitsVus = 0;

  static String erreur(Synchro s, JSONObject l) throws Exception { try { s.lancer(l); return ""; } catch (Synchro.Erreur e) { return e.getMessage(); } }

  public static void main(String[] z) throws Exception {
    HttpServer h = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
    h.setExecutor(java.util.concurrent.Executors.newFixedThreadPool(4));
    h.createContext("/", x -> { try { traiter(x); } catch (Exception e) { e.printStackTrace(); x.close(); } });
    h.start();
    final String api = "http://127.0.0.1:" + h.getAddress().getPort();
    final Synchro A = new Synchro(api, "moi/depot", "cle", "mot de passe long"), B = new Synchro(api, "moi/depot", "cle", "mot de passe long");
    A.pause = B.pause = 5;
    final JSONObject a = new JSONObject().put("s1", f(10, "A").put("motif", "Néhémie en retard")), b = new JSONObject();
    vide = true; ok("dépôt vide expliqué", erreur(A, a).contains("vide")); vide = false;
    ok("premier envoi, branche créée", A.lancer(a).envoye && branche);
    String clair = new String(Base64.getDecoder().decode(contenu), "UTF-8");
    ok("fichier public illisible", !clair.contains("motif") && !clair.contains("mie") && clair.startsWith("GLAD1."));
    ok("le deuxième téléphone reçoit", Synchro.fusionner(b, B.lancer(b).distant).length() == 1 && b.getJSONObject("s1").getString("motif").equals("Néhémie en retard"));
    ok("rien à envoyer : pas d'écriture", !B.lancer(b).envoye);
    // hors ligne, chacun ajoute de son côté
    a.put("v1", f(20, "A")); b.put("v2", f(21, "B")); b.put("s1", f(30, "B").put("motif", "corrigé"));
    Synchro.fusionner(a, A.lancer(a).distant); Synchro.fusionner(b, B.lancer(b).distant); Synchro.fusionner(a, A.lancer(a).distant);
    ok("rien n'est perdu", a.length() == 3 && b.length() == 3); ok("la correction gagne", a.getJSONObject("s1").getString("motif").equals("corrigé"));
    conflits = 2; a.put("v3", f(40, "A")); ok("conflit : relit et recommence", A.lancer(a).envoye);
    // écritures vraiment simultanées
    Thread[] t = new Thread[2];
    for (int i = 0; i < 2; i++) { final int n = i; t[i] = new Thread(() -> { try {
      JSONObject l = n == 0 ? a : b; Synchro s = n == 0 ? A : B;
      for (int k = 0; k < 12; k++) { l.put("x" + n + "-" + k, f(100 + k, "" + n)); Synchro.fusionner(l, s.lancer(l).distant); } } catch (Exception e) { e.printStackTrace(); System.exit(1); } }); t[i].start(); }
    for (Thread q : t) q.join();
    JSONObject fin = new Synchro(api, "moi/depot", "cle", "mot de passe long").lancer(new JSONObject()).distant;
    ok("24 écritures croisées conservées (" + conflitsVus + " conflits)", fin.length() == 4 + 24);
    int av = sha;
    ok("mauvais mot de passe refusé, rien écrasé", erreur(new Synchro(api, "moi/depot", "cle", "autre"), a).contains("mot de passe") && sha == av);
    ok("mauvaise clé expliquée", erreur(new Synchro(api, "moi/depot", "non", "x"), a).contains("clé"));
    mauvaisCode = 403; ok("clé en lecture seule expliquée", erreur(A, a).contains("Read and write")); mauvaisCode = 0;
    h.stop(0); ok("hors ligne expliqué", erreur(A, a).contains("connexion"));
    String i = Coffre.fermer(Synchro.INVITE, "{\"jeton\":\"github_pat_1\"}", "secret", Coffre.hasard(16));
    ok("invitation", Coffre.ouvrir(Synchro.INVITE, i, "secret").contains("github_pat_1") && !i.contains("github_pat"));
    ok("égalité : même gagnant des deux côtés", Synchro.plusRecent(f(5, "B"), f(5, "A")) && !Synchro.plusRecent(f(5, "A"), f(5, "B")));
    System.exit(0);
  }
}
