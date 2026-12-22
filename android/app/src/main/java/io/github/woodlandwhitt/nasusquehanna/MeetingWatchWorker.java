package io.github.woodlandwhitt.nasusquehanna;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.util.Base64;
import android.util.Log;
import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import androidx.work.Constraints;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import androidx.work.Worker;
import androidx.work.WorkerParameters;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Checks the area meeting list a few times a day, even when the app is closed,
 * and posts an alert when a meeting is added or a saved one moves or goes away.
 * It also saves the day's two readings.
 *
 * It shares its data with the web side through Capacitor Preferences and
 * follows the same rules as mergeKnown() in src/lib/bmlt.ts.
 */
public class MeetingWatchWorker extends Worker {

    private static final String TAG = "MeetingWatch";
    private static final String CHANNEL = "new-meetings";
    private static final int SUMMARY_ID = 5000;
    private static final int CHANGE_ID = 5100;
    private static final Pattern PRINTED_DATE = Pattern.compile(
        "(January|February|March|April|May|June|July|August|September|October|November|December) \\d{1,2}, \\d{4}"
    );
    private static final String[] DAYS = { "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday" };

    public MeetingWatchWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    static void schedule(Context context) {
        PeriodicWorkRequest request = new PeriodicWorkRequest.Builder(MeetingWatchWorker.class, 6, TimeUnit.HOURS)
            .setConstraints(new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
            .build();
        WorkManager.getInstance(context).enqueueUniquePeriodicWork("meeting-watch", ExistingPeriodicWorkPolicy.KEEP, request);
    }

    @NonNull
    @Override
    public Result doWork() {
        SharedPreferences prefs = getApplicationContext().getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
        savePage(prefs, "jft", BuildConfig.JFT_URL);
        savePage(prefs, "spad", BuildConfig.SPAD_URL);
        try {
            JSONObject settings = new JSONObject(prefs.getString("settings", "{}"));
            JSONObject known = new JSONObject(prefs.getString("known", "{}"));
            // Nothing to compare with until the app has loaded the list once.
            if (!settings.optBoolean("newMeetings") || known.length() == 0) return Result.success();

            JSONObject saved = new JSONObject(prefs.getString("saved", "{}"));
            JSONArray meetings = new JSONObject(new String(download(BuildConfig.FEED_URL).body, StandardCharsets.UTF_8)).getJSONArray("meetings");
            if (meetings.length() == 0) return Result.retry();
            check(prefs, known, saved, meetings);
            return Result.success();
        } catch (IOException e) {
            Log.w(TAG, "Meeting list could not be reached", e);
            return getRunAttemptCount() < 3 ? Result.retry() : Result.success();
        } catch (JSONException e) {
            Log.w(TAG, "Meeting list could not be read", e);
            return Result.success();
        }
    }

    /**
     * Keeps the day's reading for the app, filed under the date printed on it. na.org moves on to
     * the next day in the afternoon, Eastern time, so fetching only when the app opens can be too late.
     */
    private void savePage(SharedPreferences prefs, String key, String address) {
        try {
            Page page = download(address);
            Matcher found = PRINTED_DATE.matcher(new String(page.body, StandardCharsets.ISO_8859_1));
            if (!found.find()) return;
            Date date = new SimpleDateFormat("MMMM d, yyyy", Locale.US).parse(found.group());
            String day = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(date);
            JSONObject saved = new JSONObject().put("type", page.type).put("body", Base64.encodeToString(page.body, Base64.NO_WRAP));
            prefs.edit().putString("page." + key + "." + day, saved.toString()).apply();
        } catch (IOException | ParseException | JSONException e) {
            Log.w(TAG, "Reading could not be saved: " + key, e);
        }
    }

    private void check(SharedPreferences prefs, JSONObject known, JSONObject saved, JSONArray meetings) throws JSONException {
        int before = known.length();
        List<String> added = new ArrayList<>();
        List<String> changes = new ArrayList<>();
        Set<String> listed = new HashSet<>();

        for (int i = 0; i < meetings.length(); i++) {
            JSONObject m = meetings.getJSONObject(i);
            String id = m.getString("id_bigint");
            listed.add(id);
            int day = Math.min(6, Math.max(0, m.optInt("weekday_tinyint", 1) - 1));
            int start = minutes(m.optString("start_time"));
            String name = m.optString("meeting_name").replaceAll("\\s+", " ").trim();
            if (name.isEmpty()) name = "NA meeting";
            String signature = day + "|" + start + "|" + name;
            String when = DAYS[day] + " at " + clock(start);

            JSONObject seen = known.optJSONObject(id);
            if (seen == null) {
                known.put(id, new JSONObject().put("sig", signature).put("first", System.currentTimeMillis()));
                String town = m.optString("location_municipality").trim();
                added.add(name + ", " + when + (town.isEmpty() ? "" : ", " + town));
            } else {
                if (saved.has(id) && !signature.equals(seen.optString("sig"))) {
                    changes.add(name + " is now " + when + ". Open the app to update your reminder.");
                }
                seen.put("sig", signature);
                seen.remove("gone");
            }
        }

        // A much shorter list than usual points to a server problem, not to cancelled meetings.
        if (listed.size() * 2 > before) {
            for (Iterator<String> it = saved.keys(); it.hasNext(); ) {
                String id = it.next();
                JSONObject seen = known.optJSONObject(id);
                if (seen == null || listed.contains(id) || seen.optBoolean("gone")) continue;
                seen.put("gone", true);
                String[] parts = seen.optString("sig").split("\\|", 3);
                changes.add((parts.length == 3 ? parts[2] : "A saved meeting") + " is no longer on the area list.");
            }
        }

        prefs.edit().putString("known", known.toString()).apply();

        if (!added.isEmpty()) {
            String title = added.size() == 1 ? "New meeting" : added.size() + " new meetings";
            post(SUMMARY_ID, title, String.join("\n", added));
        }
        for (int i = 0; i < changes.size() && i < 100; i++) post(CHANGE_ID + i, "Saved meeting changed", changes.get(i));
    }

    private void post(int id, String title, String text) {
        Context context = getApplicationContext();
        if (
            Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            return;
        }
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        NotificationChannel channel = new NotificationChannel(CHANNEL, "New and changed meetings", NotificationManager.IMPORTANCE_DEFAULT);
        channel.setLockscreenVisibility(NotificationCompat.VISIBILITY_PRIVATE);
        manager.createNotificationChannel(channel);

        Intent open = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent tap = PendingIntent.getActivity(context, id, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        manager.notify(
            id,
            new NotificationCompat.Builder(context, CHANNEL)
                .setSmallIcon(R.drawable.ic_stat_river)
                .setColor(0xFF0B4F60)
                .setContentTitle(title)
                .setContentText(text)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(text))
                .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
                .setContentIntent(tap)
                .setAutoCancel(true)
                .build()
        );
    }

    private static int minutes(String hms) {
        String[] p = hms.split(":");
        try {
            return p.length < 2 ? 0 : Integer.parseInt(p[0]) * 60 + Integer.parseInt(p[1]);
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    private static String clock(int mins) {
        int h = (mins / 60) % 24;
        return String.format(Locale.US, "%d:%02d %s", h % 12 == 0 ? 12 : h % 12, mins % 60, h < 12 ? "AM" : "PM");
    }

    private static class Page {

        final String type;
        final byte[] body;

        Page(String type, byte[] body) {
            this.type = type == null ? "" : type;
            this.body = body;
        }
    }

    private static Page download(String address) throws IOException {
        HttpURLConnection connection = (HttpURLConnection) new URL(address).openConnection();
        connection.setConnectTimeout(20_000);
        connection.setReadTimeout(30_000);
        try {
            if (connection.getResponseCode() != 200) throw new IOException("HTTP " + connection.getResponseCode());
            try (InputStream in = connection.getInputStream(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                byte[] buffer = new byte[8192];
                int n;
                while ((n = in.read(buffer)) != -1) out.write(buffer, 0, n);
                return new Page(connection.getContentType(), out.toByteArray());
            }
        } finally {
            connection.disconnect();
        }
    }
}
