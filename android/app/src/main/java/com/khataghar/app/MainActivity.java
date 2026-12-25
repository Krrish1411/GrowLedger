package com.khataghar.app;

import android.os.Build;
import android.os.Bundle;
import android.view.Display;
import android.view.Window;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(GrowLedgerFilesPlugin.class);
        registerPlugin(GrowLedgerBiometricPlugin.class);
        super.onCreate(savedInstanceState);

        // Allow Android LTPO / Adaptive Refresh Rate to auto-shift up to 90Hz/120Hz/144Hz
        // during scrolling and animations instead of capping WebView at 60Hz.
        enableAdaptiveHighRefreshRate();

        // Retain notification smallIcon drawable under release shrinkResources=true
        if (R.drawable.ic_stat_growledger == 0) {
            throw new IllegalStateException("Missing notification icon resource");
        }
    }

    private void enableAdaptiveHighRefreshRate() {
        try {
            Window window = getWindow();
            if (window == null) return;

            Display display = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
                ? getDisplay()
                : getWindowManager().getDefaultDisplay();
            if (display == null) return;

            Display.Mode currentMode = display.getMode();
            Display.Mode[] supportedModes = display.getSupportedModes();
            if (currentMode == null || supportedModes == null) return;

            float maxRefreshRate = currentMode.getRefreshRate();
            for (Display.Mode mode : supportedModes) {
                if (
                    mode.getPhysicalWidth() == currentMode.getPhysicalWidth() &&
                    mode.getPhysicalHeight() == currentMode.getPhysicalHeight() &&
                    mode.getRefreshRate() > maxRefreshRate
                ) {
                    maxRefreshRate = mode.getRefreshRate();
                }
            }

            if (maxRefreshRate > 60f) {
                WindowManager.LayoutParams params = window.getAttributes();
                params.preferredRefreshRate = maxRefreshRate;
                window.setAttributes(params);
            }
        } catch (Exception ignored) {
            // Safe fallback to OS default refresh rate on restricted OEM ROMs
        }
    }
}
