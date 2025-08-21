package com.fastyadmin.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import android.content.Context;
import android.content.Intent;

@CapacitorPlugin(name = "Alarm")
public class AlarmPlugin extends Plugin {

    @PluginMethod
    public void startAlarmService(PluginCall call) {
        try {
            Context context = getContext();
            Intent serviceIntent = new Intent(context, AlarmService.class);
            context.startService(serviceIntent);
            JSObject ret = new JSObject();
            ret.put("success", true);
            call.resolve(ret);
        } catch (Exception e) {
            JSObject ret = new JSObject();
            ret.put("success", false);
            ret.put("error", e.getMessage());
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void stopAlarmService(PluginCall call) {
        try {
            Context context = getContext();
            Intent serviceIntent = new Intent(context, AlarmService.class);
            context.stopService(serviceIntent);
            JSObject ret = new JSObject();
            ret.put("success", true);
            call.resolve(ret);
        } catch (Exception e) {
            JSObject ret = new JSObject();
            ret.put("success", false);
            ret.put("error", e.getMessage());
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void playAlarm(PluginCall call) {
        try {
            Context context = getContext();
            Intent serviceIntent = new Intent(context, AlarmService.class);
            serviceIntent.setAction("PLAY_ALARM");
            context.startService(serviceIntent);
            JSObject ret = new JSObject();
            ret.put("success", true);
            call.resolve(ret);
        } catch (Exception e) {
            JSObject ret = new JSObject();
            ret.put("success", false);
            ret.put("error", e.getMessage());
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void stopAlarm(PluginCall call) {
        try {
            Context context = getContext();
            Intent serviceIntent = new Intent(context, AlarmService.class);
            serviceIntent.setAction("STOP_ALARM");
            context.startService(serviceIntent);
            JSObject ret = new JSObject();
            ret.put("success", true);
            call.resolve(ret);
        } catch (Exception e) {
            JSObject ret = new JSObject();
            ret.put("success", false);
            ret.put("error", e.getMessage());
            call.resolve(ret);
        }
    }
}