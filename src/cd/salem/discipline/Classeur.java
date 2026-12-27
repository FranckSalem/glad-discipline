package cd.salem.discipline;

import java.io.OutputStream;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import org.json.JSONArray;
import org.json.JSONObject;

/** Écrit un vrai fichier Excel (.xlsx) à partir de la description préparée par rapport.js. Aucun appel Android ici. */
final class Classeur {
  private static final String X = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>\n", M = "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
      O = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", R = "http://schemas.openxmlformats.org/package/2006/relationships", T = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
  private static final String[] STYLES = {"", "tete", "date", "nombre", "titre", "gras", "vert", "rouge", "ambre", "gris"};

  static String x(String s) {
    StringBuilder b = new StringBuilder();
    for (int i = 0; i < s.length(); i++) {
      char c = s.charAt(i);
      if (c == '&') b.append("&amp;"); else if (c == '<') b.append("&lt;"); else if (c == '>') b.append("&gt;"); else if (c == '"') b.append("&quot;");
      else if (c >= 32 || c == '\n') b.append(c);
    }
    return b.toString();
  }
  static String col(int n) { return n < 26 ? "" + (char) ('A' + n) : col(n / 26 - 1) + (char) ('A' + n % 26); }
  private static int style(String s) { for (int i = 0; i < STYLES.length; i++) if (STYLES[i].equals(s)) return i; return 0; }
  static long serie(String iso) { return java.time.LocalDate.parse(iso).toEpochDay() + 25569; }

  private static void cellule(StringBuilder b, String ref, Object v, int st) {
    if (v == null || v == JSONObject.NULL || "".equals(v)) return;
    String f = "";
    if (v instanceof JSONObject) {
      JSONObject o = (JSONObject) v;
      if (o.has("d")) { b.append("<c r=\"" + ref + "\" s=\"2\"><v>" + serie(o.optString("d")) + "</v></c>"); return; }
      if (o.has("s")) st = style(o.optString("s"));
      if (o.has("f")) f = "<f>" + x(o.optString("f")) + "</f>";
      v = o.opt("v");
    }
    if (v instanceof Number) b.append("<c r=\"" + ref + "\" s=\"" + (st == 0 ? 3 : st) + "\">" + f + "<v>" + ((Number) v).longValue() + "</v></c>");
    else b.append("<c r=\"" + ref + "\" s=\"" + st + "\" t=\"inlineStr\"><is><t xml:space=\"preserve\">" + x(String.valueOf(v)) + "</t></is></c>");
  }

  private static String feuille(JSONObject f, int no) throws Exception {
    JSONArray larg = f.getJSONArray("larg"), l = f.getJSONArray("lignes"), tete = f.optJSONArray("tete");
    StringBuilder b = new StringBuilder(X + "<worksheet xmlns=\"" + M + "\"><sheetPr><pageSetUpPr fitToPage=\"1\"/></sheetPr><sheetViews><sheetView workbookViewId=\"0\"" + (no == 0 ? " showGridLines=\"0\" tabSelected=\"1\"" : "") + ">");
    if (tete != null) b.append("<pane ySplit=\"1\" topLeftCell=\"A2\" activePane=\"bottomLeft\" state=\"frozen\"/>");
    b.append("</sheetView></sheetViews><cols>");
    for (int i = 0; i < larg.length(); i++) b.append("<col min=\"" + (i + 1) + "\" max=\"" + (i + 1) + "\" width=\"" + larg.getInt(i) + "\" customWidth=\"1\"/>");
    b.append("</cols><sheetData>");
    int r = 1;
    if (tete != null) {
      b.append("<row r=\"1\" ht=\"24\" customHeight=\"1\">");
      for (int i = 0; i < tete.length(); i++) cellule(b, col(i) + 1, tete.get(i), 1);
      b.append("</row>"); r = 2;
    }
    for (int i = 0; i < l.length(); i++, r++) {
      JSONArray c = l.getJSONArray(i);
      b.append("<row r=\"" + r + "\">");
      for (int j = 0; j < c.length(); j++) cellule(b, col(j) + r, c.opt(j), 0);
      b.append("</row>");
    }
    b.append("</sheetData>");
    if (tete != null) b.append("<autoFilter ref=\"A1:" + col(tete.length() - 1) + Math.max(2, l.length() + 1) + "\"/>");
    return b.append("<pageMargins left=\"0.4\" right=\"0.4\" top=\"0.5\" bottom=\"0.5\" header=\"0.3\" footer=\"0.3\"/><pageSetup paperSize=\"9\" orientation=\"" + (larg.length() > 5 ? "landscape" : "portrait") + "\" fitToWidth=\"1\" fitToHeight=\"0\"/></worksheet>").toString();
  }

  private static void mettre(ZipOutputStream z, String nom, String s) throws Exception { z.putNextEntry(new ZipEntry(nom)); z.write(s.getBytes("UTF-8")); z.closeEntry(); }

  static void ecrire(JSONObject spec, OutputStream sortie) throws Exception {
    JSONArray f = spec.getJSONArray("feuilles");
    ZipOutputStream z = new ZipOutputStream(sortie);
    StringBuilder ct = new StringBuilder(), wb = new StringBuilder(), rel = new StringBuilder(), noms = new StringBuilder();
    for (int i = 0; i < f.length(); i++) {
      JSONObject q = f.getJSONObject(i); String n = x(q.getString("nom"));
      ct.append("<Override PartName=\"/xl/worksheets/sheet" + (i + 1) + ".xml\" ContentType=\"" + T + "worksheet+xml\"/>");
      wb.append("<sheet name=\"" + n + "\" sheetId=\"" + (i + 1) + "\" r:id=\"rId" + (i + 1) + "\"/>");
      rel.append("<Relationship Id=\"rId" + (i + 1) + "\" Type=\"" + O + "/worksheet\" Target=\"worksheets/sheet" + (i + 1) + ".xml\"/>");
      if (q.has("tete")) {
        noms.append("<definedName name=\"_xlnm._FilterDatabase\" localSheetId=\"" + i + "\" hidden=\"1\">'" + n + "'!$A$1:$" + col(q.getJSONArray("tete").length() - 1) + "$" + Math.max(2, q.getJSONArray("lignes").length() + 1) + "</definedName>");
        noms.append("<definedName name=\"_xlnm.Print_Titles\" localSheetId=\"" + i + "\">'" + n + "'!$1:$1</definedName>");
      }
      mettre(z, "xl/worksheets/sheet" + (i + 1) + ".xml", feuille(q, i));
    }
    mettre(z, "[Content_Types].xml", X + "<Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\"><Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/><Default Extension=\"xml\" ContentType=\"application/xml\"/><Override PartName=\"/xl/workbook.xml\" ContentType=\"" + T + "sheet.main+xml\"/><Override PartName=\"/xl/styles.xml\" ContentType=\"" + T + "styles+xml\"/>" + ct + "</Types>");
    mettre(z, "_rels/.rels", X + "<Relationships xmlns=\"" + R + "\"><Relationship Id=\"rId1\" Type=\"" + O + "/officeDocument\" Target=\"xl/workbook.xml\"/></Relationships>");
    mettre(z, "xl/workbook.xml", X + "<workbook xmlns=\"" + M + "\" xmlns:r=\"" + O + "\"><sheets>" + wb + "</sheets><definedNames>" + noms + "</definedNames><calcPr calcId=\"191029\" fullCalcOnLoad=\"1\"/></workbook>");
    mettre(z, "xl/_rels/workbook.xml.rels", X + "<Relationships xmlns=\"" + R + "\">" + rel + "<Relationship Id=\"rId99\" Type=\"" + O + "/styles\" Target=\"styles.xml\"/></Relationships>");
    String p = "<font><sz val=\"11\"/><name val=\"Calibri\"/></font>", g = "<font><b/><sz val=\"11\"/><color rgb=\"FF%s\"/><name val=\"Calibri\"/></font>", xf = "<xf numFmtId=\"%d\" fontId=\"%d\" fillId=\"%d\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\"%s/>";
    int[][] s = {{0, 0, 0}, {0, 1, 2}, {164, 0, 0}, {3, 0, 0}, {0, 2, 0}, {0, 3, 0}, {0, 4, 0}, {0, 5, 0}, {0, 6, 0}, {0, 7, 0}};
    StringBuilder xs = new StringBuilder();
    for (int i = 0; i < s.length; i++) {
      String c = String.format(xf, s[i][0], s[i][1], s[i][2], " applyAlignment=\"1\"");
      xs.append(i == 3 ? c : c.replace("/>", "><alignment " + (i == 1 ? "vertical=\"center\" " : "") + "horizontal=\"left\" indent=\"" + (i == 4 ? 0 : 1) + "\"/></xf>"));
    }
    mettre(z, "xl/styles.xml", X + "<styleSheet xmlns=\"" + M + "\"><numFmts count=\"1\"><numFmt numFmtId=\"164\" formatCode=\"dd/mm/yyyy\"/></numFmts><fonts count=\"8\">" + p + String.format(g, "F7B90B")
        + String.format(g, "000000").replace("\"11\"", "\"16\"") + String.format(g, "000000") + String.format(g, "2F7D3B") + String.format(g, "B02F1C") + String.format(g, "7A5500") + String.format(g, "777777")
        + "</fonts><fills count=\"3\"><fill><patternFill patternType=\"none\"/></fill><fill><patternFill patternType=\"gray125\"/></fill><fill><patternFill patternType=\"solid\"><fgColor rgb=\"FF0D0D0D\"/><bgColor indexed=\"64\"/></patternFill></fill></fills>"
        + "<borders count=\"1\"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count=\"1\"><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\"/></cellStyleXfs><cellXfs count=\"" + s.length + "\">" + xs + "</cellXfs><cellStyles count=\"1\"><cellStyle name=\"Normal\" xfId=\"0\" builtinId=\"0\"/></cellStyles></styleSheet>");
    z.finish();
  }
}
