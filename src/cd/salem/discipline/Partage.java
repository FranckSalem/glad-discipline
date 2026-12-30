package cd.salem.discipline;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import java.util.Iterator;
import org.json.JSONObject;

/** Synchronisation en arrière-plan (environ toutes les heures) et notification des nouveautés des autres téléphones. */
public class Partage extends JobService {
  static final Object UN_SEUL = new Object();

  /** Rend {ok, err, neuf} ; neuf = nombre de fiches reçues. */
  static JSONObject lancer(Context c, boolean avertir) {
    JSONObject r = new JSONObject();
    try {
      synchronized (UN_SEUL) {
        JSONObject cf = Magasin.lire(c, "config.json");
        if (cf.optString("jeton").isEmpty()) return r.put("ok", false).put("err", "");
        Synchro s = new Synchro("https://api.github.com", cf.getString("depot"), cf.getString("jeton"), cf.getString("passe"));
        Synchro.Resultat x = s.lancer(Magasin.lire(c, "fiches.json"));
        JSONObject neuf = Magasin.ajouter(c, x.distant);
        r.put("ok", true).put("neuf", neuf.length());
        if (avertir && neuf.length() > 0) annoncer(c, neuf, cf.optString("t"));
      }
    } catch (Synchro.Erreur e) { mettre(r, e.getMessage());
    } catch (Exception e) { android.util.Log.e("Discipline", "synchro", e); mettre(r, "La synchronisation a échoué. Vos données restent sur ce téléphone."); }
    return r;
  }

  private static void mettre(JSONObject r, String m) { try { r.put("ok", false).put("err", m); } catch (Exception e) { } }

  private static void annoncer(Context c, JSONObject neuf, String moi) {
    int s = 0, v = 0;
    for (Iterator<String> i = neuf.keys(); i.hasNext(); ) {
      JSONObject f = neuf.optJSONObject(i.next());
      if (f == null || f.optInt("x") == 1 || moi.equals(f.optString("t"))) continue;
      if (f.optString("k").equals("s") && !f.has("annule")) s++;
      if (f.optString("k").equals("v") || f.optString("k").equals("cv")) v++;
    }
    if (s + v == 0) return;
    String t = (s > 0 ? s + (s > 1 ? " sanctions" : " sanction") : "") + (s > 0 && v > 0 ? " et " : "") + (v > 0 ? v + (v > 1 ? " paiements" : " paiement") : "");
    NotificationManager n = (NotificationManager) c.getSystemService(NOTIFICATION_SERVICE);
    // Les canaux (Android 8+) passent par réflexion : le SDK de compilation est plus ancien.
    Notification.Builder b;
    try {
      Class<?> k = Class.forName("android.app.NotificationChannel");
      NotificationManager.class.getMethod("createNotificationChannel", k).invoke(n, k.getConstructor(String.class, CharSequence.class, int.class).newInstance("neuf", "Nouveautés du groupe", 3));
      b = Notification.Builder.class.getConstructor(Context.class, String.class).newInstance(c, "neuf");
    } catch (Exception e) { return; }
    n.notify(1, b.setSmallIcon(R.drawable.ic_pile).setContentTitle("Glad Discipline")
        .setContentText("Du nouveau : " + t + ".").setAutoCancel(true).setColor(0xFFB98500)
        .setContentIntent(PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE)).build());
  }

  static void programmer(Context c) {
    JobScheduler j = (JobScheduler) c.getSystemService(JOB_SCHEDULER_SERVICE);
    for (JobInfo i : j.getAllPendingJobs()) if (i.getId() == 1) return;
    j.schedule(new JobInfo.Builder(1, new ComponentName(c, Partage.class)).setPeriodic(3600000L)
        .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).build());
  }

  @Override public boolean onStartJob(final JobParameters p) {
    new Thread(new Runnable() { public void run() {
      lancer(Partage.this, true);
      MainActivity.change();
      jobFinished(p, false);
    }}).start();
    return true;
  }
  @Override public boolean onStopJob(JobParameters p) { return true; }
}
