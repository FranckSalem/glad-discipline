package cd.salem.discipline;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import java.io.File;
import java.io.FileNotFoundException;

/** Prête le dernier rapport, en lecture seule, à l'application choisie pour l'envoi (WhatsApp, Gmail…). */
public class Fichiers extends ContentProvider {
  static final String MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  private File f(Uri u) { return new File(new File(getContext().getCacheDir(), "rapports"), new File(String.valueOf(u.getLastPathSegment())).getName()); }
  @Override public boolean onCreate() { return true; }
  @Override public String getType(Uri u) { return String.valueOf(u.getLastPathSegment()).endsWith(".pdf") ? "application/pdf" : MIME; }
  @Override public ParcelFileDescriptor openFile(Uri u, String m) throws FileNotFoundException { return ParcelFileDescriptor.open(f(u), ParcelFileDescriptor.MODE_READ_ONLY); }
  @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) {
    if (p == null) p = new String[] {"_display_name", "_size"};
    Object[] v = new Object[p.length];
    for (int i = 0; i < p.length; i++) v[i] = "_display_name".equals(p[i]) ? f(u).getName() : "_size".equals(p[i]) ? (Object) f(u).length() : null;
    MatrixCursor c = new MatrixCursor(p); c.addRow(v); return c;
  }
  @Override public Uri insert(Uri u, ContentValues v) { return null; }
  @Override public int delete(Uri u, String s, String[] a) { return 0; }
  @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
