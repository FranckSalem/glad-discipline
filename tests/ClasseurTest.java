package cd.salem.discipline;
/** Écrit un .xlsx depuis une description JSON. Usage : entrée.json sortie.xlsx */
public class ClasseurTest {
  public static void main(String[] a) throws Exception {
    java.io.FileOutputStream o = new java.io.FileOutputStream(a[1]);
    Classeur.ecrire(new org.json.JSONObject(new String(java.nio.file.Files.readAllBytes(java.nio.file.Paths.get(a[0])), "UTF-8")), o); o.close();
  }
}
