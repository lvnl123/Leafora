package com.teanotes.app;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.RemoteViews;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.concurrent.atomic.AtomicReference;

/** Apply the same RemoteViews layouts and theme actions used by a launcher. */
public final class WidgetRenderingInstrumentation extends Instrumentation {
    @Override public void onCreate(Bundle arguments) {
        super.onCreate(arguments);
        start();
    }

    @Override public void onStart() {
        Context context = getTargetContext();
        Bundle results = new Bundle();
        AtomicReference<Throwable> failure = new AtomicReference<>();
        runOnMainSync(() -> {
            try {
                JSONObject catalog = new JSONObject(WidgetAppearance.catalog(context));
                JSONArray palettes = catalog.getJSONArray("palettes");
                JSONArray styles = catalog.getJSONArray("styles");
                require(palettes.length() == 10 && styles.length() == 4, "Incomplete catalog");
                for (int i = 0; i < palettes.length(); i++) {
                    JSONObject palette = palettes.getJSONObject(i);
                    for (int j = 0; j < styles.length(); j++) {
                        String style = styles.getJSONObject(j).getString("id");
                        require(WidgetAppearance.sync(context, "jade", palette.getString("id"), style), "Sync failed");
                        checkLayout(context, palette, style);
                    }
                }
                require(WidgetAppearance.sync(context, "red", "app", "landscape"), "App sync");
                require(new JSONObject(WidgetAppearance.catalog(context)).getString("effectiveTheme").equals("red"), "App theme not linked");
                require(WidgetAppearance.sync(context, "dark", "app", "landscape"), "Dark app sync");
                require(new JSONObject(WidgetAppearance.catalog(context)).getString("effectiveTheme").equals("dark"), "Dark app theme not linked");
                require(WidgetAppearance.sync(context, "dark", "system", "cup"), "System sync");
                JSONObject current = new JSONObject(WidgetAppearance.catalog(context));
                String system = current.getString("systemTheme");
                require(current.getString("effectiveTheme").equals(system), "System theme not linked");
                for (int i = 0; i < palettes.length(); i++) {
                    JSONObject palette = palettes.getJSONObject(i);
                    if (palette.getString("id").equals(system)) checkLayout(context, palette, "cup");
                }
            } catch (Throwable error) {
                failure.set(error);
            } finally {
                WidgetAppearance.sync(context, "jade", "app", "cup");
            }
        });
        if (failure.get() == null) {
            results.putString("stream", "PASS widget rendering: 40 palette/style combinations, app and system theme linkage\n");
            finish(Activity.RESULT_OK, results);
        } else {
            results.putString("stream", android.util.Log.getStackTraceString(failure.get()));
            finish(Activity.RESULT_CANCELED, results);
        }
    }

    private void checkLayout(Context context, JSONObject palette, String style) throws Exception {
        WidgetAppearance appearance = WidgetAppearance.current(context);
        RemoteViews views = new RemoteViews(context.getPackageName(), appearance.layout());
        appearance.apply(context, views);
        views.setTextViewText(R.id.widget_brew_title, "西湖龙井");
        views.setViewVisibility(R.id.widget_brew_timer, View.VISIBLE);
        views.setViewVisibility(R.id.widget_brew_art, appearance.hasArt() ? View.VISIBLE : View.GONE);
        View root = views.apply(context, new FrameLayout(context));

        TextView title = root.findViewById(R.id.widget_brew_title);
        TextView subtitle = root.findViewById(R.id.widget_brew_subtitle);
        TextView timer = root.findViewById(R.id.widget_brew_timer);
        ImageView art = root.findViewById(R.id.widget_brew_art);
        require(title.getCurrentTextColor() == Color.parseColor(palette.getString("text")), "Title color " + palette);
        require(subtitle.getCurrentTextColor() == Color.parseColor(palette.getString("secondary")), "Subtitle color " + palette);
        require(timer.getCurrentTextColor() == Color.parseColor(palette.getString("accent")), "Timer color " + palette);
        require(root.getBackground() != null, "Missing background");
        require("西湖龙井".contentEquals(title.getText()), "Missing tea");
        require(style.equals("minimal") ? art.getVisibility() == View.GONE : art.getDrawable() != null, "Art style " + style);
    }

    private static void require(boolean condition, String message) {
        if (!condition) throw new AssertionError(message);
    }
}
