package cd.salem.discipline;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.File;
import org.json.JSONObject;

public class MainActivity extends Activity {
  private static MainActivity vive;
  private WebView web;
  private boolean pret;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    web = new WebView(this);
    web.setBackgroundColor(0xFF000000);
    web.getSettings().setJavaScriptEnabled(true);
    web.getSettings().setTextZoom(100);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.addJavascriptInterface(new Pont(), "Native");
    web.setWebViewClient(new WebViewClient() {
      @Override public void onPageFinished(WebView v, String u) { pret = true; }
      @Override public boolean shouldOverrideUrlLoading(WebView v, String u) { return true; }
    });
    setContentView(web);
    web.loadUrl("file:///android_asset/index.html");
    vive = this;
    Partage.programmer(this);
  }

  @Override protected void onResume() { super.onResume(); vive = this; js("App.revenir()"); }
  @Override protected void onDestroy() { if (vive == this) vive = null; super.onDestroy(); }
  @Override public void onConfigurationChanged(android.content.res.Configuration n) { super.onConfigurationChanged(n); js("App.theme()"); }
  @Override public void onBackPressed() {
    web.evaluateJavascript("App.retour()", new android.webkit.ValueCallback<String>() {
      public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); }
    });
  }

  private void js(final String code) {
    runOnUiThread(new Runnable() { public void run() { if (pret) web.evaluateJavascript(code, null); } });
  }
  private File rapport;
  @Override protected void onActivityResult(int q, int r, Intent d) {
    if (q != 7 || r != RESULT_OK || d == null || d.getData() == null) return;
    try {
      java.io.FileInputStream in = new java.io.FileInputStream(rapport);
      java.io.OutputStream o = getContentResolver().openOutputStream(d.getData());
      try { byte[] b = new byte[8192]; for (int n; (n = in.read(b)) > 0; ) o.write(b, 0, n); } finally { in.close(); o.close(); }
      js("toast('Fichier enregistré.')");
    } catch (Exception e) { android.util.Log.e("Discipline", "rapport", e); js("toast(\"Le fichier n'a pas pu être enregistré.\")"); }
  }

  static void change() { MainActivity m = vive; if (m != null) m.js("App.recharger()"); }

  final class Pont {
    @JavascriptInterface public String fiches() throws Exception { return Magasin.lire(MainActivity.this, "fiches.json").toString(); }
    @JavascriptInterface public String config() throws Exception { return Magasin.lire(MainActivity.this, "config.json").toString(); }

    @JavascriptInterface public boolean ajouter(String fiches) {
      try { Magasin.ajouter(MainActivity.this, new JSONObject(fiches)); return true; }
      catch (Exception e) { android.util.Log.e("Discipline", "ajouter", e); return false; }
    }
    @JavascriptInterface public boolean regler(String config) {
      try { Magasin.ecrire(MainActivity.this, "config.json", new JSONObject(config)); return true; }
      catch (Exception e) { android.util.Log.e("Discipline", "regler", e); return false; }
    }

    @JavascriptInterface public void synchroniser() {
      new Thread(new Runnable() { public void run() { js("App.synchro(" + Partage.lancer(MainActivity.this, false) + ")"); } }).start();
    }

    /** Le code d'invitation contient la clé GitHub, chiffrée avec le mot de passe du groupe. */
    @JavascriptInterface public String inviter(String role) {
      try {
        JSONObject c = Magasin.lire(MainActivity.this, "config.json");
        String o = new JSONObject().put("depot", c.getString("depot")).put("jeton", c.getString("jeton")).put("role", role).toString();
        return Coffre.fermer(Synchro.INVITE, o, c.getString("passe"), Coffre.hasard(16));
      } catch (Exception e) { android.util.Log.e("Discipline", "inviter", e); return ""; }
    }
    @JavascriptInterface public String ouvrirInvitation(String code, String passe) {
      try { return Coffre.ouvrir(Synchro.INVITE, code.replaceAll("\\s", ""), passe); }
      catch (Coffre.MauvaisPasse e) { return "passe"; } catch (Exception e) { return "code"; }
    }

    /** Écrit le rapport Excel ou l'état de compte en PDF, puis l'envoie à une application ou demande où l'enregistrer. */
    @JavascriptInterface public boolean rapport(String spec, String nom, boolean envoyer) {
      try {
        boolean pdf = nom.endsWith(".pdf"); String mime = pdf ? "application/pdf" : Fichiers.MIME;
        File d = new File(getCacheDir(), "rapports"); d.mkdirs();
        for (File v : d.listFiles()) v.delete();
        rapport = new File(d, nom);
        java.io.FileOutputStream o = new java.io.FileOutputStream(rapport);
        try { if (pdf) Etat.ecrire(MainActivity.this, new JSONObject(spec), o); else Classeur.ecrire(new JSONObject(spec), o); } finally { o.close(); }
        Uri u = new Uri.Builder().scheme("content").authority("cd.salem.discipline.fichiers").appendPath(nom).build();
        if (envoyer) {
          Intent s = new Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, u).putExtra(Intent.EXTRA_SUBJECT, nom).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
          s.setClipData(ClipData.newRawUri("", u));
          startActivity(Intent.createChooser(s, "Envoyer").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
        } else startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE, nom), 7);
        return true;
      } catch (Exception e) { android.util.Log.e("Discipline", "rapport", e); return false; }
    }

    /** Ouvre un document fourni avec l'application dans le lecteur PDF du téléphone, ou propose de l'envoyer. */
    @JavascriptInterface public boolean document(String source, String nom) {
      try {
        File d = new File(getCacheDir(), "rapports"); d.mkdirs();
        java.io.InputStream in = getAssets().open(source); java.io.FileOutputStream o = new java.io.FileOutputStream(new File(d, nom));
        try { byte[] b = new byte[8192]; for (int n; (n = in.read(b)) > 0; ) o.write(b, 0, n); } finally { in.close(); o.close(); }
        Uri u = new Uri.Builder().scheme("content").authority("cd.salem.discipline.fichiers").appendPath(nom).build();
        try { startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(u, "application/pdf").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)); }
        catch (ActivityNotFoundException e) {
          Intent s = new Intent(Intent.ACTION_SEND).setType("application/pdf").putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
          s.setClipData(ClipData.newRawUri("", u)); startActivity(Intent.createChooser(s, "Envoyer"));
        }
        return true;
      } catch (Exception e) { android.util.Log.e("Discipline", "document", e); return false; }
    }

    @JavascriptInterface public boolean sombre() { return (getResources().getConfiguration().uiMode & 0x30) == 0x20; }

    @JavascriptInterface public void notifs() {
      if (Build.VERSION.SDK_INT >= 33) runOnUiThread(new Runnable() { public void run() {
        requestPermissions(new String[] {"android.permission.POST_NOTIFICATIONS"}, 1); }});
    }

    @JavascriptInterface public void partager(String texte, boolean whatsapp) {
      Intent s = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, texte);
      if (whatsapp) for (String p : new String[] {"com.whatsapp", "com.whatsapp.w4b"})
        try { startActivity(new Intent(s).setPackage(p)); return; } catch (ActivityNotFoundException e) { }
      ouvrir(Intent.createChooser(s, "Envoyer"));
    }
    @JavascriptInterface public void copier(final String t) {
      runOnUiThread(new Runnable() { public void run() {
        ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Glad", t)); }});
    }
    @JavascriptInterface public void lien(String u) { if (u.startsWith("https://")) ouvrir(new Intent(Intent.ACTION_VIEW, Uri.parse(u))); }

    @JavascriptInterface public void barres(final String nav, final boolean clair) {
      runOnUiThread(new Runnable() { public void run() {
        getWindow().setNavigationBarColor(android.graphics.Color.parseColor(nav));
        getWindow().getDecorView().setSystemUiVisibility(clair ? 0x10 : 0); }});
    }
  }

  private void ouvrir(Intent i) { try { startActivity(i); } catch (Exception e) { android.util.Log.e("Discipline", "ouvrir", e); } }
}
