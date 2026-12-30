package app.davids;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(WidgetBridge.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }

    /** Leaving the app: show what was just changed on the widget. */
    @Override
    public void onStop() {
        super.onStop();
        HomeWidget.refreshAsync(getApplicationContext(), null);
    }
}
