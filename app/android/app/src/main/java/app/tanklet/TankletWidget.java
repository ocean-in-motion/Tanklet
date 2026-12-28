package app.tanklet;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.widget.RemoteViews;
import androidx.core.content.res.ResourcesCompat;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import org.json.JSONObject;

/**
 * Tanklet Home Screen widgets. Each size is its own receiver (Small, Medium, Large below)
 * so all three show up in the widget picker. Each update draws one picture of the
 * player's room, tank, name and needs. Android refreshes them every 30 minutes;
 * the tank moves to a new spot each time and Gas and Rest drain like in the game.
 */
public abstract class TankletWidget extends AppWidgetProvider {

    static final int SMALL = 0, MEDIUM = 1, LARGE = 2;
    abstract int size();

    public static class Small extends TankletWidget { int size() { return SMALL; } }
    public static class Medium extends TankletWidget { int size() { return MEDIUM; } }
    public static class Large extends TankletWidget { int size() { return LARGE; } }

    /** Redraws every Tanklet widget on the Home Screen (called after the game saves). */
    public static void updateAll(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        Class<?>[] kinds = { Small.class, Medium.class, Large.class };
        for (int i = 0; i < kinds.length; i++) {
            int[] ids = m.getAppWidgetIds(new ComponentName(ctx, kinds[i]));
            for (int id : ids) draw(ctx, m, id, i);
        }
    }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager m, int[] ids) {
        for (int id : ids) draw(ctx, m, id, size());
    }

    // ---------- data ----------

    static class Data {
        String tag = "Tanklet", accent = "#ff2d95";
        double gas = 85, rest = 60, cond = 30, t = System.currentTimeMillis();
        boolean sleep = false;
    }

    static Data load(Context ctx) {
        Data d = new Data();
        try {
            File f = new File(ctx.getFilesDir(), "widget.json");
            if (!f.exists()) return d;
            JSONObject o = new JSONObject(new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8));
            d.tag = o.optString("tag", d.tag);
            d.accent = o.optString("accent", d.accent);
            d.gas = o.optDouble("gas", d.gas);
            d.rest = o.optDouble("rest", d.rest);
            d.cond = o.optDouble("cond", d.cond);
            d.sleep = o.optBoolean("sleep", false);
            d.t = o.optDouble("t", d.t);
        } catch (Exception ignored) { }
        // The game's own drain: Gas -2%/h, Rest -4%/h (or +240%/h while asleep)
        double h = Math.max(0, (System.currentTimeMillis() - d.t) / 3_600_000.0);
        d.gas = Math.max(0, d.gas - h * 2);
        d.rest = d.sleep ? Math.min(100, d.rest + h * 240) : Math.max(0, d.rest - h * 4);
        return d;
    }

    static Bitmap image(Context ctx, String name) {
        File f = new File(ctx.getFilesDir(), name);
        return f.exists() ? BitmapFactory.decodeFile(f.getPath()) : null;
    }

    // ---------- drawing ----------

    static final int INK = Color.parseColor("#081114");
    // room spots in room pixels (the room fills 92 x 43 units, the tank 16 x 14): x, y, turn
    static final float[][] SPOTS = { { 38, 25, 0 }, { 8, 28, 0 }, { 68, 23, 180 }, { 40, 17, -90 } };

    static void draw(Context ctx, AppWidgetManager m, int id, int size) {
        Data d = load(ctx);
        int w = 728, h = size == SMALL ? 340 : size == MEDIUM ? 340 : 764;
        if (size == SMALL) w = 340;
        Bitmap bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(bmp);
        c.drawColor(INK);
        Typeface font = ResourcesCompat.getFont(ctx, R.font.press_start_2p);
        int accent = parse(d.accent);
        Bitmap tank = image(ctx, "tank.png");

        if (size == SMALL) {
            Paint grid = new Paint();
            grid.setColor(Color.argb(20, 255, 45, 149));
            for (int x = 0; x < w; x += 20) c.drawRect(x, 0, x + 1, h, grid);
            for (int y = 0; y < h; y += 20) c.drawRect(0, y, w, y + 1, grid);
            Paint name = text(font, Color.WHITE, 22);
            fitText(name, d.tag, w - 56);
            name.setTextAlign(Paint.Align.CENTER);
            c.drawText(d.tag, w / 2f, 92, name);
            drawTank(c, tank, accent, w / 2f - 104, 112, 13f, 0);
            Paint logo = text(font, accent, 12);
            logo.setTextAlign(Paint.Align.CENTER);
            logo.setLetterSpacing(0.15f);
            c.drawText("TANKLET", w / 2f, 312, logo);
        } else {
            float s = w / 92f, roomH = 43 * s;
            Bitmap room = image(ctx, "room.png");
            Paint px = new Paint();
            px.setFilterBitmap(false);
            if (room != null) c.drawBitmap(room, null, new RectF(0, 0, w, roomH), px);
            else {
                px.setColor(Color.parseColor("#5b6266")); c.drawRect(0, 0, w, roomH, px);
                px.setColor(Color.parseColor("#7a3b2e")); c.drawRect(0, 0, w, roomH / 3, px);
            }
            float[] sp = d.sleep ? SPOTS[0] : SPOTS[(int) ((System.currentTimeMillis() / 1_200_000L) % SPOTS.length)];
            drawTank(c, tank, accent, sp[0] * s, sp[1] * s, s, sp[2]);
            if (d.sleep) c.drawText("z z", (sp[0] + 15) * s, (sp[1] - 3) * s, text(font, Color.WHITE, 14));
            drawBadge(c, font, d.tag, accent, 30, 22);
            if (size == LARGE) {
                Paint line = new Paint();
                line.setColor(Color.parseColor("#2b4750"));
                c.drawRect(0, roomH, w, roomH + 4, line);
                String[] labels = { "Gas", "Rest", "Condition" };
                double[] vals = { d.gas, d.rest, d.cond };
                float top = roomH + 4, area = h - top, step = area / 3f;
                for (int i = 0; i < 3; i++) drawBar(c, font, labels[i], vals[i], accent, 44, top + step * i + step / 2f - 30, w - 88);
            }
        }

        RemoteViews views = new RemoteViews(ctx.getPackageName(), R.layout.widget_tanklet);
        views.setImageViewBitmap(R.id.widget_image, bmp);
        Intent open = new Intent(ctx, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        views.setOnClickPendingIntent(R.id.widget_root,
                PendingIntent.getActivity(ctx, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        views.setContentDescription(R.id.widget_image, "Tanklet: " + d.tag + ". Gas " + Math.round(d.gas)
                + "%, Rest " + Math.round(d.rest) + "%, Condition " + Math.round(d.cond) + "%");
        m.updateAppWidget(id, views);
    }

    static void drawTank(Canvas c, Bitmap tank, int accent, float x, float y, float s, float turn) {
        float tw = 16 * s, th = 14 * s;
        c.save();
        c.rotate(turn, x + tw / 2, y + th / 2);
        Paint p = new Paint();
        p.setFilterBitmap(false);
        if (tank != null) c.drawBitmap(tank, null, new RectF(x, y, x + tw, y + th), p);
        else {
            p.setColor(Color.parseColor("#2a2a30")); c.drawRect(x, y, x + tw, y + th, p);
            p.setColor(accent); c.drawRect(x + s, y + 2 * s, x + tw - s, y + th - 2 * s, p);
        }
        c.restore();
    }

    static void drawBadge(Canvas c, Typeface font, String tag, int accent, float x, float y) {
        Paint logo = text(font, accent, 12);
        logo.setLetterSpacing(0.15f);
        Paint name = text(font, Color.WHITE, 18);
        float tw = Math.max(logo.measureText("TANKLET"), name.measureText(tag));
        float bw = tw + 38, bh = 74;
        RectF box = new RectF(x, y, x + bw, y + bh);
        Paint bg = new Paint(Paint.ANTI_ALIAS_FLAG);
        bg.setColor(Color.argb(200, 8, 17, 20));
        c.drawRoundRect(box, 16, 16, bg);
        bg.setStyle(Paint.Style.STROKE);
        bg.setStrokeWidth(3);
        bg.setColor(Color.BLACK);
        c.drawRoundRect(box, 16, 16, bg);
        logo.setTextAlign(Paint.Align.CENTER);
        name.setTextAlign(Paint.Align.CENTER);
        c.drawText("TANKLET", box.centerX(), y + 28, logo);
        c.drawText(tag, box.centerX(), y + 58, name);
    }

    /** Minecraft-style XP bar: black outline, ten notches, light top edge, dark bottom edge. */
    static void drawBar(Canvas c, Typeface font, String label, double v, int accent, float x, float y, float w) {
        Paint t = text(font, Color.parseColor("#c9d4d8"), 15);
        c.drawText(label, x, y + 16, t);
        Paint pct = text(font, accent, 15);
        pct.setTextAlign(Paint.Align.RIGHT);
        c.drawText(Math.round(v) + "%", x + w, y + 16, pct);
        float u = w / 182f, by = y + 30;
        Paint p = new Paint();
        p.setColor(Color.BLACK); c.drawRect(x, by, x + w, by + 6 * u, p);
        p.setColor(Color.parseColor("#2d2d2d")); c.drawRect(x + u, by + u, x + 181 * u, by + 5 * u, p);
        float fill = (float) (180 * u * Math.max(0, Math.min(100, v)) / 100);
        p.setColor(accent); c.drawRect(x + u, by + u, x + u + fill, by + 5 * u, p);
        p.setColor(mix(accent, Color.WHITE, 0.45f)); c.drawRect(x + u, by + u, x + u + fill, by + 2 * u, p);
        p.setColor(mix(accent, Color.BLACK, 0.35f)); c.drawRect(x + u, by + 4 * u, x + u + fill, by + 5 * u, p);
        p.setColor(Color.argb(115, 0, 0, 0));
        for (int k = 1; k < 10; k++) c.drawRect(x + (1 + 18 * k) * u, by + u, x + (2 + 18 * k) * u, by + 5 * u, p);
    }

    static Paint text(Typeface font, int color, float size) {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        if (font != null) p.setTypeface(font);
        p.setColor(color);
        p.setTextSize(size);
        return p;
    }

    static void fitText(Paint p, String s, float max) {
        while (p.getTextSize() > 10 && p.measureText(s) > max) p.setTextSize(p.getTextSize() - 1);
    }

    static int parse(String hex) {
        try { return Color.parseColor(hex); } catch (Exception e) { return Color.parseColor("#ff2d95"); }
    }

    static int mix(int a, int b, float t) {
        return Color.rgb(
                (int) (Color.red(a) + (Color.red(b) - Color.red(a)) * t),
                (int) (Color.green(a) + (Color.green(b) - Color.green(a)) * t),
                (int) (Color.blue(a) + (Color.blue(b) - Color.blue(a)) * t));
    }
}
