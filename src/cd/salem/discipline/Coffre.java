package cd.salem.discipline;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Base64;
import java.util.zip.GZIPInputStream;
import java.util.zip.GZIPOutputStream;
import javax.crypto.Cipher;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;

/** Chiffrement : PBKDF2-SHA256 (210 000 tours) puis AES-256-GCM. Format : entête.sel.données, en base64. */
final class Coffre {
  static final int TOURS = 210000;
  private static String cachePasse;
  private static byte[] cacheSel;
  private static SecretKeySpec cacheCle;

  static final class MauvaisPasse extends Exception { }

  static byte[] hasard(int n) { byte[] b = new byte[n]; new SecureRandom().nextBytes(b); return b; }

  private static synchronized SecretKeySpec cle(String passe, byte[] sel) throws Exception {
    if (passe.equals(cachePasse) && Arrays.equals(sel, cacheSel)) return cacheCle;
    byte[] k = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(new PBEKeySpec(passe.toCharArray(), sel, TOURS, 256)).getEncoded();
    cachePasse = passe; cacheSel = sel; cacheCle = new SecretKeySpec(k, "AES");
    return cacheCle;
  }

  static String fermer(String entete, String clair, String passe, byte[] sel) throws Exception {
    ByteArrayOutputStream z = new ByteArrayOutputStream();
    GZIPOutputStream g = new GZIPOutputStream(z);
    g.write(clair.getBytes("UTF-8")); g.close();
    byte[] iv = hasard(12);
    Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
    c.init(Cipher.ENCRYPT_MODE, cle(passe, sel), new GCMParameterSpec(128, iv));
    c.updateAAD(entete.getBytes("UTF-8"));
    byte[] d = c.doFinal(z.toByteArray()), tout = Arrays.copyOf(iv, 12 + d.length);
    System.arraycopy(d, 0, tout, 12, d.length);
    Base64.Encoder b = Base64.getUrlEncoder().withoutPadding();
    return entete + "." + b.encodeToString(sel) + "." + b.encodeToString(tout);
  }

  static byte[] sel(String texte) { return Base64.getUrlDecoder().decode(texte.trim().split("\\.")[1]); }

  static String ouvrir(String entete, String texte, String passe) throws Exception {
    String[] p = texte.trim().split("\\.");
    if (p.length != 3 || !p[0].equals(entete)) throw new IllegalArgumentException("format");
    byte[] t = Base64.getUrlDecoder().decode(p[2]);
    Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
    c.init(Cipher.DECRYPT_MODE, cle(passe, sel(texte)), new GCMParameterSpec(128, t, 0, 12));
    c.updateAAD(entete.getBytes("UTF-8"));
    byte[] z;
    try { z = c.doFinal(t, 12, t.length - 12); } catch (javax.crypto.BadPaddingException e) { throw new MauvaisPasse(); }
    GZIPInputStream g = new GZIPInputStream(new ByteArrayInputStream(z));
    ByteArrayOutputStream o = new ByteArrayOutputStream();
    byte[] buf = new byte[8192];
    for (int n; (n = g.read(buf)) > 0; ) o.write(buf, 0, n);
    return o.toString("UTF-8");
  }
}
