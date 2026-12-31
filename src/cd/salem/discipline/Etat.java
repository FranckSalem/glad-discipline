package cd.salem.discipline;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.graphics.pdf.PdfDocument;
import android.text.Layout;
import android.text.StaticLayout;
import android.text.TextPaint;
import java.io.OutputStream;
import org.json.JSONArray;
import org.json.JSONObject;

/** Dessine l'état de compte préparé par etat.js sur des pages A4, avec du vrai texte. */
final class Etat {
  private static final int L = 595, H = 842, M = 40, NOIR = 0xFF0D0D0D, OR = 0xFFF7B90B, ENCRE = 0xFF1A1814, DOUX = 0xFF655F55, TRAIT = 0xFFDDD9D0;
  private final PdfDocument doc = new PdfDocument();
  private final TextPaint p = new TextPaint(Paint.ANTI_ALIAS_FLAG);
  private final Paint f = new Paint(Paint.ANTI_ALIAS_FLAG);
  private final JSONObject e;
  private PdfDocument.Page page;
  private Canvas c;
  private float y;
  private int no;

  private Etat(JSONObject e) { this.e = e; }

  static void ecrire(Context x, JSONObject e, OutputStream o) throws Exception {
    Etat t = new Etat(e);
    try { t.tout(x); t.doc.writeTo(o); } finally { t.doc.close(); }
  }

  private static int coul(String s) { return "vert".equals(s) ? 0xFF2F7D3B : "rouge".equals(s) ? 0xFFB02F1C : "ambre".equals(s) ? 0xFF7A5500 : "gris".equals(s) ? 0xFF8A8478 : ENCRE; }
  private void style(float t, boolean gras, int k) { p.setTextSize(t); p.setTypeface(gras ? Typeface.DEFAULT_BOLD : Typeface.DEFAULT); p.setColor(k); }
  @SuppressWarnings("deprecation")
  private StaticLayout bloc(String s, float w, boolean droite) { return new StaticLayout(s, new TextPaint(p), Math.max(1, (int) w), droite ? Layout.Alignment.ALIGN_OPPOSITE : Layout.Alignment.ALIGN_NORMAL, 1.05f, 0, false); }
  private void poser(StaticLayout s, float x, float y) { c.save(); c.translate(x, y); s.draw(c); c.restore(); }
  private void plein(float x, float y, float w, float h, int k) { f.setStyle(Paint.Style.FILL); f.setColor(k); c.drawRect(x, y, x + w, y + h, f); }

  private void nouvelle() {
    if (page != null) finir();
    page = doc.startPage(new PdfDocument.PageInfo.Builder(L, H, ++no).create()); c = page.getCanvas(); y = M;
    if (no > 1) { style(9, true, DOUX); c.drawText(e.optString("titre") + " : " + e.optString("nom") + " (suite)", M, y + 8, p); y += 22; }
  }
  private void finir() {
    style(8, false, DOUX);
    c.drawText(e.optString("unite") + ". Préparé par " + e.optString("par") + ".", M, H - 24, p);
    String n = "Page " + no; c.drawText(n, L - M - p.measureText(n), H - 24, p);
    doc.finishPage(page); page = null;
  }
  private void place(float h) { if (y + h > H - 44) nouvelle(); }

  private void tout(Context x) throws Exception {
    nouvelle();
    plein(0, 0, L, 104, NOIR); plein(0, 104, L, 3, OR);
    java.io.InputStream in = x.getAssets().open("img/logo.webp"); Bitmap b = BitmapFactory.decodeStream(in); in.close();
    if (b != null) c.drawBitmap(b, null, new RectF(M, 12, M + 80f * b.getWidth() / b.getHeight(), 92), new Paint(Paint.FILTER_BITMAP_FLAG));
    style(22, true, OR); String t = e.optString("titre"); c.drawText(t, L - M - p.measureText(t), 52, p);
    style(11, false, 0xFFF7F4ED); t = e.optString("date"); c.drawText(t, L - M - p.measureText(t), 72, p);
    y = 126; style(20, true, ENCRE); StaticLayout n = bloc(e.optString("nom"), L - 2 * M, false); poser(n, M, y); y += n.getHeight() + 2;
    if (!e.optString("role").isEmpty()) { style(11, false, DOUX); c.drawText(e.optString("role"), M, y + 11, p); y += 18; }
    y += 8;
    JSONArray bs = e.getJSONArray("boites"); float w = (L - 2f * M - 8 * (bs.length() - 1)) / bs.length();
    for (int i = 0; i < bs.length(); i++) {
      JSONArray q = bs.getJSONArray(i); float g = M + i * (w + 8);
      f.setStyle(Paint.Style.STROKE); f.setStrokeWidth(1); f.setColor(TRAIT); c.drawRoundRect(new RectF(g, y, g + w, y + 48), 6, 6, f);
      style(8.5f, false, DOUX); c.drawText(android.text.TextUtils.ellipsize(q.getString(0), p, w - 14, android.text.TextUtils.TruncateAt.END).toString(), g + 9, y + 17, p); style(15, true, coul(q.getString(2))); c.drawText(q.getString(1) + "\u00a0FC", g + 9, y + 37, p);
    }
    y += 58; style(10.5f, false, ENCRE); n = bloc(e.optString("note"), L - 2 * M, false); poser(n, M, y); y += n.getHeight() + 6;
    JSONArray ts = e.getJSONArray("tables");
    for (int i = 0; i < ts.length(); i++) table(ts.getJSONObject(i));
    place(86); y += 30; style(10, false, ENCRE); c.drawText("Le responsable", M, y, p); c.drawText("Le membre", L / 2f + 30, y, p);
    f.setStyle(Paint.Style.STROKE); f.setStrokeWidth(.8f); f.setColor(DOUX); c.drawLine(M, y + 42, M + 180, y + 42, f); c.drawLine(L / 2f + 30, y + 42, L / 2f + 210, y + 42, f);
    finir();
  }

  private void table(JSONObject t) throws Exception {
    JSONArray cols = t.getJSONArray("cols"), l = t.getJSONArray("lignes"); int k = cols.length(); float tot = 0; float[] w = new float[k];
    for (int i = 0; i < k; i++) tot += cols.getJSONObject(i).getInt("l");
    for (int i = 0; i < k; i++) w[i] = cols.getJSONObject(i).getInt("l") * (L - 2f * M) / tot;
    place(74); y += 12; style(13, true, ENCRE); c.drawText(t.getString("titre"), M, y + 11, p); y += 19;
    if (l.length() == 0) { style(10, false, DOUX); c.drawText(t.optString("vide"), M, y + 10, p); y += 18; return; }
    tete(cols, w);
    for (int r = 0; r <= l.length(); r++) {
      boolean fin = r == l.length(); JSONArray q = fin ? t.optJSONArray("total") : l.getJSONArray(r); if (q == null) continue;
      StaticLayout[] s = new StaticLayout[k]; float h = 0;
      for (int i = 0; i < k; i++) {
        Object v = q.opt(i); String u = v instanceof JSONObject ? ((JSONObject) v).optString("v") : String.valueOf(v), z = v instanceof JSONObject ? ((JSONObject) v).optString("c") : "";
        style(9.5f, fin || !z.isEmpty(), coul(z)); s[i] = bloc(u, w[i] - 10, cols.getJSONObject(i).optInt("d") == 1); h = Math.max(h, s[i].getHeight());
      }
      if (y + h + 10 > H - 44) { nouvelle(); tete(cols, w); }
      if (fin) plein(M, y, L - 2 * M, h + 10, 0xFFF3EFE4);
      float x = M; for (int i = 0; i < k; i++) { poser(s[i], x + 5, y + 5); x += w[i]; }
      y += h + 10; f.setStyle(Paint.Style.STROKE); f.setStrokeWidth(.6f); f.setColor(TRAIT); c.drawLine(M, y, L - M, y, f);
    }
    y += 6;
  }
  private void tete(JSONArray cols, float[] w) throws Exception {
    plein(M, y, L - 2 * M, 19, NOIR); style(9, true, OR); float x = M;
    for (int i = 0; i < w.length; i++) { String s = cols.getJSONObject(i).getString("t"); c.drawText(s, cols.getJSONObject(i).optInt("d") == 1 ? x + w[i] - 5 - p.measureText(s) : x + 5, y + 13, p); x += w[i]; }
    y += 19;
  }
}
