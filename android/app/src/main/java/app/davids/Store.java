package app.davids;

import android.content.Context;
import android.content.SharedPreferences;

/** The widget's copy of the GitHub settings (handed over by the app, see WidgetBridge) and the last fetched list. */
final class Store {
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("widget", Context.MODE_PRIVATE); }
    static String owner(Context c) { return prefs(c).getString("owner", ""); }
    static String repo(Context c) { return prefs(c).getString("repo", ""); }
    static String branch(Context c) { return prefs(c).getString("branch", "main"); }
    static String token(Context c) { return prefs(c).getString("token", ""); }
    /** The data key (base64url), empty when the data isn't encrypted. */
    static String key(Context c) { return prefs(c).getString("key", ""); }
    static boolean configured(Context c) { return !token(c).isEmpty() && !owner(c).isEmpty() && !repo(c).isEmpty(); }
    /** JSON array of {title, due, done, src}, as last fetched. */
    static String cache(Context c) { return prefs(c).getString("cache", "[]"); }
}
