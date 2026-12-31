package app.davids;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Lets the web app hand its GitHub settings to the home screen widget, which can't read the page's storage. */
@CapacitorPlugin(name = "WidgetBridge")
public class WidgetBridge extends Plugin {
    /** An empty token (signed out) also drops the cached list. */
    @PluginMethod
    public void set(PluginCall call) {
        android.content.Context c = getContext();
        if (call.getString("token", "").isEmpty()) Store.prefs(c).edit().clear().apply();
        else Store.prefs(c).edit().putString("owner", call.getString("owner", "")).putString("repo", call.getString("repo", ""))
                .putString("branch", call.getString("branch", "main")).putString("token", call.getString("token", ""))
                .putString("key", call.getString("key", "")).apply();
        HomeWidget.drawAll(c);
        HomeWidget.refreshAsync(c, null);
        call.resolve();
    }
}
