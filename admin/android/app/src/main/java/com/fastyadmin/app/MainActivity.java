package com.fastyadmin.app;

import android.os.Bundle;
import android.content.Intent;  // Necesario para startService
import com.getcapacitor.BridgeActivity;

import android.os.PowerManager;
import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;


public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // 🔔 Opcional: si quieres que el servicio se inicie automáticamente
        startService(new Intent(this, AlarmService.class));
            disableBatteryOptimization();
    }
    

    private void disableBatteryOptimization() {
    PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
    boolean ignoringBatteryOptimizations = pm.isIgnoringBatteryOptimizations(getPackageName());

    if (!ignoringBatteryOptimizations) {
        Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
        intent.setData(Uri.parse("package:" + getPackageName()));
        startActivity(intent);
    }
}
}


