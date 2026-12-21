package com.teanotes.app;

import android.app.AlarmManager;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.text.format.DateFormat;
import android.view.View;
import android.widget.RemoteViews;

import java.util.Date;

public final class BrewWidget extends AppWidgetProvider {
    private static ComponentName component(Context context) {
        return new ComponentName(context, BrewWidget.class);
    }

    static boolean canPin(Context context) {
        return AppWidgetManager.getInstance(context).isRequestPinAppWidgetSupported();
    }

    static boolean pin(Context context) {
        return AppWidgetManager.getInstance(context).requestPinAppWidget(component(context), null, null);
    }

    static void refresh(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(component(context));
        if (ids.length == 0) return;
        try {
            update(context, manager, ids);
        } catch (RuntimeException error) {
            android.util.Log.w("Leafora", "Brew widget refresh failed", error);
        }
    }

    @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        update(context, manager, ids);
    }

    @Override public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) {
        update(context, manager, new int[]{id});
    }

    private static void update(Context context, AppWidgetManager manager, int[] ids) {
        AlarmStore.WidgetTimer timer = AlarmStore.nextWidgetTimer(context);
        WidgetAppearance appearance = WidgetAppearance.current(context);
        RemoteViews views = new RemoteViews(context.getPackageName(), appearance.layout());
        appearance.apply(context, views);
        if (timer == null) {
            views.setTextViewText(R.id.widget_brew_title, context.getString(R.string.widget_brew_idle));
            views.setTextViewText(R.id.widget_brew_subtitle, context.getString(R.string.widget_brew_open));
            views.setChronometer(R.id.widget_brew_timer, SystemClock.elapsedRealtime(), null, false);
            views.setViewVisibility(R.id.widget_brew_timer, View.GONE);
            views.setOnClickPendingIntent(R.id.widget_brew_root, LiveBrew.open(context, 0, 0, "widget"));
        } else {
            long remaining = Math.max(0, timer.end - System.currentTimeMillis());
            String end = DateFormat.getTimeFormat(context).format(new Date(timer.end));
            views.setTextViewText(R.id.widget_brew_title, timer.name);
            views.setTextViewText(R.id.widget_brew_subtitle, context.getString(R.string.widget_brew_eta, end));
            boolean exact = Build.VERSION.SDK_INT < 31
                || context.getSystemService(AlarmManager.class).canScheduleExactAlarms();
            views.setChronometerCountDown(R.id.widget_brew_timer, true);
            views.setChronometer(R.id.widget_brew_timer, SystemClock.elapsedRealtime() + remaining, null, exact);
            views.setViewVisibility(R.id.widget_brew_timer, exact ? View.VISIBLE : View.GONE);
            views.setOnClickPendingIntent(R.id.widget_brew_root, LiveBrew.open(context, timer.id, timer.end, "widget"));
        }
        for (int id : ids) {
            // Compact launchers can report much less space than the requested grid size.
            // Preserve the countdown and tea name when the artwork would crowd them.
            int width = manager.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH);
            views.setViewVisibility(R.id.widget_brew_art, appearance.hasArt() && (timer == null ? width == 0 || width >= 150 : width >= 184) ? View.VISIBLE : View.GONE);
            manager.updateAppWidget(id, views);
        }
    }
}
