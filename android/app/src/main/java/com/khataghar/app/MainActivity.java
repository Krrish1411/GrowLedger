package com.khataghar.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(GrowLedgerFilesPlugin.class);
        registerPlugin(GrowLedgerBiometricPlugin.class);
        super.onCreate(savedInstanceState);

        // Retain notification smallIcon drawable under release shrinkResources=true
        if (R.drawable.ic_stat_growledger == 0) {
            throw new IllegalStateException("Missing notification icon resource");
        }
    }
}
