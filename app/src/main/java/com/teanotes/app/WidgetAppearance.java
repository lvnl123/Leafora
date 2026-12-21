package com.teanotes.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.content.res.TypedArray;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.util.Base64;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.util.Locale;

final class WidgetAppearance {
    private static final String PREFS = "leafora_widget_appearance";
    private static final String[] COLOR_NAMES = {"start", "center", "end", "text", "secondary", "accent", "border"};

    private enum Palette {
        JADE("jade", "青瓷", R.array.widget_palette_jade, R.drawable.widget_gradient_jade),
        WHITE("white", "白瓷", R.array.widget_palette_white, R.drawable.widget_gradient_white),
        ROCK("rock", "岩茶", R.array.widget_palette_rock, R.drawable.widget_gradient_rock),
        DARK("dark", "墨茶", R.array.widget_palette_dark, R.drawable.widget_gradient_dark),
        MATCHA("matcha", "抹茶", R.array.widget_palette_matcha, R.drawable.widget_gradient_matcha),
        RED("red", "红玉", R.array.widget_palette_red, R.drawable.widget_gradient_red),
        BAMBOO("bamboo", "竹影", R.array.widget_palette_bamboo, R.drawable.widget_gradient_bamboo),
        AMBER("amber", "琥珀", R.array.widget_palette_amber, R.drawable.widget_gradient_amber),
        MIST("mist", "远山", R.array.widget_palette_mist, R.drawable.widget_gradient_mist),
        INK("ink", "夜蓝", R.array.widget_palette_ink, R.drawable.widget_gradient_ink);

        final String id;
        final String label;
        final int colors;
        final int background;

        Palette(String id, String label, int colors, int background) {
            this.id = id;
            this.label = label;
            this.colors = colors;
            this.background = background;
        }

        static Palette find(String id) {
            for (Palette palette : values()) if (palette.id.equals(id)) return palette;
            return JADE;
        }

        int[] colors(Context context) {
            TypedArray array = context.getResources().obtainTypedArray(colors);
            try {
                int[] result = new int[COLOR_NAMES.length];
                for (int i = 0; i < result.length; i++) result[i] = array.getColor(i, 0);
                return result;
            } finally {
                array.recycle();
            }
        }
    }

    private enum Style {
        CUP("cup", "茶席", R.drawable.widget_style_cup),
        LANDSCAPE("landscape", "山水", R.drawable.widget_style_landscape),
        BAMBOO("bamboo", "竹韵", R.drawable.widget_style_bamboo),
        MINIMAL("minimal", "简约", 0);

        final String id;
        final String label;
        final int art;

        Style(String id, String label, int art) {
            this.id = id;
            this.label = label;
            this.art = art;
        }

        static Style find(String id) {
            for (Style style : values()) if (style.id.equals(id)) return style;
            return CUP;
        }
    }

    private final String mode;
    private final Palette palette;
    private final Style style;

    private WidgetAppearance(String mode, Palette palette, Style style) {
        this.mode = mode;
        this.palette = palette;
        this.style = style;
    }

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private static String cleanMode(String mode) {
        if ("app".equals(mode) || "system".equals(mode)) return mode;
        for (Palette palette : Palette.values()) if (palette.id.equals(mode)) return mode;
        return "app";
    }

    private static Palette systemPalette(Context context) {
        int night = context.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        return night == Configuration.UI_MODE_NIGHT_YES ? Palette.DARK : Palette.JADE;
    }

    private static Palette appPalette(String id) {
        Palette palette = Palette.find(id);
        switch (palette) {
            case BAMBOO: case AMBER: case MIST: case INK: return Palette.JADE;
            default: return palette;
        }
    }

    static WidgetAppearance current(Context context) {
        SharedPreferences state = prefs(context);
        String mode = cleanMode(state.getString("mode", "app"));
        Palette palette = "app".equals(mode) ? appPalette(state.getString("appTheme", "jade"))
            : "system".equals(mode) ? systemPalette(context) : Palette.find(mode);
        return new WidgetAppearance(mode, palette, Style.find(state.getString("style", "cup")));
    }

    static boolean sync(Context context, String appTheme, String mode, String style) {
        String app = appPalette(appTheme).id;
        String selected = cleanMode(mode);
        String design = Style.find(style).id;
        SharedPreferences state = prefs(context);
        String system = systemPalette(context).id;
        if (app.equals(state.getString("appTheme", "")) && selected.equals(state.getString("mode", ""))
                && design.equals(state.getString("style", "")) && system.equals(state.getString("system", ""))) {
            return true;
        }
        if (!state.edit().putString("appTheme", app).putString("mode", selected)
                .putString("style", design).putString("system", system).commit()) return false;
        BrewWidget.refresh(context);
        return true;
    }

    int layout() {
        return style == Style.MINIMAL ? R.layout.widget_brew_minimal : R.layout.widget_brew;
    }

    boolean hasArt() {
        return style.art != 0;
    }

    void apply(Context context, RemoteViews views) {
        if ("system".equals(mode)) {
            // Resolve day/night resources in the launcher when the RemoteViews are applied.
            if (hasArt()) views.setImageViewResource(R.id.widget_brew_art, style.art);
            return;
        }
        int[] colors = palette.colors(context);
        views.setInt(R.id.widget_brew_root, "setBackgroundResource", palette.background);
        views.setTextColor(R.id.widget_brew_title, colors[3]);
        views.setTextColor(R.id.widget_brew_subtitle, colors[4]);
        views.setTextColor(R.id.widget_brew_timer, colors[5]);
        if (hasArt()) views.setImageViewBitmap(R.id.widget_brew_art, artwork(context, style, colors[5]));
    }

    private static Bitmap artwork(Context context, Style style, int color) {
        Drawable drawable = context.getDrawable(style.art).mutate();
        drawable.setTint(color);
        Bitmap bitmap = Bitmap.createBitmap(128, 128, Bitmap.Config.ARGB_8888);
        drawable.setBounds(0, 0, bitmap.getWidth(), bitmap.getHeight());
        drawable.draw(new Canvas(bitmap));
        return bitmap;
    }

    static String previewArt(Context context, String theme, String design) {
        Style style = Style.find(design);
        if (style.art == 0) return "";
        Bitmap bitmap = artwork(context, style, Palette.find(theme).colors(context)[5]);
        ByteArrayOutputStream stream = new ByteArrayOutputStream();
        try {
            bitmap.compress(Bitmap.CompressFormat.PNG, 100, stream);
            return "data:image/png;base64," + Base64.encodeToString(stream.toByteArray(), Base64.NO_WRAP);
        } finally {
            bitmap.recycle();
        }
    }

    static String catalog(Context context) {
        try {
            JSONArray palettes = new JSONArray();
            for (Palette palette : Palette.values()) {
                JSONObject item = new JSONObject().put("id", palette.id).put("name", palette.label);
                int[] colors = palette.colors(context);
                for (int i = 0; i < COLOR_NAMES.length; i++) {
                    item.put(COLOR_NAMES[i], String.format(Locale.ROOT, "#%06X", colors[i] & 0xFFFFFF));
                }
                palettes.put(item);
            }
            JSONArray styles = new JSONArray();
            for (Style style : Style.values()) {
                styles.put(new JSONObject().put("id", style.id).put("name", style.label));
            }
            WidgetAppearance appearance = current(context);
            return new JSONObject().put("palettes", palettes).put("styles", styles)
                .put("systemTheme", systemPalette(context).id).put("mode", appearance.mode)
                .put("style", appearance.style.id).put("effectiveTheme", appearance.palette.id).toString();
        } catch (JSONException error) {
            throw new IllegalStateException(error);
        }
    }
}
