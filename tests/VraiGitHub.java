package cd.salem.discipline;

import org.json.JSONObject;

/** Deux téléphones sur le vrai GitHub, dans une branche d'essai effacée ensuite. Usage : dépôt, clé, branche. */
public class VraiGitHub {
  public static void main(String[] a) throws Exception {
    Synchro.BRANCHE = a[2];
    Synchro x = new Synchro("https://api.github.com", a[0], a[1], "essai-essai-essai"), y = new Synchro("https://api.github.com", a[0], a[1], "essai-essai-essai");
    JSONObject l = new JSONObject().put("s1", new JSONObject().put("k", "s").put("u", 5).put("motif", "é"));
    if (!x.lancer(l).envoye) throw new Exception("envoi");
    JSONObject m = new JSONObject().put("s2", new JSONObject().put("k", "s").put("u", 6));
    Synchro.fusionner(m, y.lancer(m).distant);
    if (m.length() != 2) throw new Exception("réception");
    if (x.lancer(l).distant.length() != 2) throw new Exception("retour");
    System.out.println("OK : création de la branche, envoi, réception");
  }
}
