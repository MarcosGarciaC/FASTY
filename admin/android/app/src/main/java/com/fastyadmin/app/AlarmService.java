package com.fastyadmin.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.IBinder;
import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

import com.fastyadmin.app.R;

public class AlarmService extends Service {
    private MediaPlayer mediaPlayer;
    private static final String CHANNEL_ID = "fasty_alarm_channel";
    private static final int NOTIFICATION_ID = 123;

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannel();
        mediaPlayer = MediaPlayer.create(this, R.raw.alarm);
        mediaPlayer.setLooping(true);
        startForegroundService(); // Start as foreground immediately
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "FAST禁止: FASTY Alarm Service",
                    NotificationManager.IMPORTANCE_HIGH // High importance for heads-up notifications
            );
            channel.setDescription("Servicio de notificación de nuevas órdenes");
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }

    private void startForegroundService() {
        // Intent to open the app when notification is tapped
        Intent openAppIntent = new Intent(this, MainActivity.class);
        openAppIntent.putExtra("openOrders", true); // Optional: flag to navigate to Orders screen
        PendingIntent pendingIntent = PendingIntent.getActivity(this, 0, openAppIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Notification notification = new NotificationCompat.Builder(this, CHANNEL_ID)
                .setContentTitle("FASTY")
                .setContentText("Monitoreando nuevas órdenes")
                .setSmallIcon(R.drawable.ic_notification)
                .setPriority(NotificationCompat.PRIORITY_MAX) // Max priority for prominence
                .setOngoing(true) // Prevent dismissal by user
                .setContentIntent(pendingIntent) // Open app on tap
                .setAutoCancel(false) // Keep notification until explicitly dismissed
                .build();

        startForeground(NOTIFICATION_ID, notification);
    }

    private void playAlarm() {
        if (mediaPlayer != null && !mediaPlayer.isPlaying()) {
            mediaPlayer.start();

            // Intent to open the app when notification is tapped
            Intent openAppIntent = new Intent(this, MainActivity.class);
            openAppIntent.putExtra("openOrders", true);
            PendingIntent pendingIntent = PendingIntent.getActivity(this, 0, openAppIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

            Notification notification = new NotificationCompat.Builder(this, CHANNEL_ID)
                    .setContentTitle("FASTY - ¡Nueva orden!")
                    .setContentText("Hay una nueva orden pendiente")
                    .setSmallIcon(R.drawable.ic_notification)
                    .setPriority(NotificationCompat.PRIORITY_MAX) // Max priority for heads-up
                    .setOngoing(true) // Prevent dismissal
                    .setContentIntent(pendingIntent) // Open app on tap
                    .setAutoCancel(false) // Persist until stopped
                    .build();

            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.notify(NOTIFICATION_ID, notification);
            }
        }
    }

    private void stopAlarm() {
        if (mediaPlayer != null && mediaPlayer.isPlaying()) {
            mediaPlayer.pause();
            mediaPlayer.seekTo(0);
            startForegroundService(); // Restore default notification
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && intent.getAction() != null) {
            switch (intent.getAction()) {
                case "PLAY_ALARM":
                    playAlarm();
                    break;
                case "STOP_ALARM":
                    stopAlarm();
                    break;
                default:
                    startForegroundService();
                    break;
            }
        } else {
            startForegroundService();
        }
        return START_STICKY; // Ensure service restarts if killed
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        if (mediaPlayer != null) {
            mediaPlayer.stop();
            mediaPlayer.release();
            mediaPlayer = null;
        }
        // Cancel timer if exists (assuming timer is handled elsewhere as in your original code)
        // Restart service to ensure persistence
        Intent restartService = new Intent(getApplicationContext(), AlarmService.class);
        startForegroundService(restartService);
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}