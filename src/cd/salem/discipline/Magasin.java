package cd.salem.discipline;

import android.content.Context;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import org.json.JSONObject;

/** Fichiers privés de l'application : fiches.json (les données) et config.json (nom, rôle, dépôt, clé, mot de passe). */
final class Magasin {
  static final Object VERROU = new Object();

  static JSONObject lire(Context c, String nom) throws IOException {
    synchronized (VERROU) {
      File f = new File(c.getFilesDir(), nom);
      if (!f.exists()) return new JSONObject();
      FileInputStream in = new FileInputStream(f);
      try {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        for (int n; (n = in.read(buf)) > 0; ) b.write(buf, 0, n);
        return new JSONObject(b.toString("UTF-8"));
      } catch (org.json.JSONException e) { throw new IOException(e); } finally { in.close(); }
    }
  }

  /** Écrit à côté puis renomme : une coupure ne peut pas abîmer le fichier. */
  static void ecrire(Context c, String nom, JSONObject o) throws IOException {
    synchronized (VERROU) {
      File f = new File(c.getFilesDir(), nom), t = new File(c.getFilesDir(), nom + ".tmp");
      FileOutputStream s = new FileOutputStream(t);
      try { s.write(o.toString().getBytes("UTF-8")); s.getFD().sync(); } finally { s.close(); }
      if (!t.renameTo(f)) throw new IOException("renommage");
    }
  }

  /** Fusionne des fiches dans les données locales. Rend celles qui ont changé. */
  static JSONObject ajouter(Context c, JSONObject fiches) throws Exception {
    synchronized (VERROU) {
      JSONObject s = lire(c, "fiches.json"), n = Synchro.fusionner(s, fiches);
      if (n.length() > 0) ecrire(c, "fiches.json", s);
      return n;
    }
  }
}
