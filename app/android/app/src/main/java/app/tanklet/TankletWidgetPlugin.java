package app.tanklet;

import android.util.Base64;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;

/** The game calls TankletWidget.save(...) to hand the Home Screen widgets its latest data and pixel art. */
@CapacitorPlugin(name = "TankletWidget")
public class TankletWidgetPlugin extends Plugin {

    @PluginMethod
    public void save(PluginCall call) {
        try {
            File dir = getContext().getFilesDir();
            String json = call.getString("json", "{}");
            write(new File(dir, "widget.json"), json.getBytes(StandardCharsets.UTF_8));
            for (String key : new String[] { "room", "tank" }) {
                String url = call.getString(key);
                if (url == null) continue;
                int comma = url.indexOf(',');
                byte[] png = Base64.decode(comma >= 0 ? url.substring(comma + 1) : url, Base64.DEFAULT);
                write(new File(dir, key + ".png"), png);
            }
            TankletWidget.updateAll(getContext());
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not save widget data: " + e.getMessage());
        }
    }

    private static void write(File f, byte[] bytes) throws Exception {
        File tmp = new File(f.getPath() + ".tmp");
        try (FileOutputStream out = new FileOutputStream(tmp)) { out.write(bytes); }
        if (!tmp.renameTo(f)) throw new Exception("rename failed for " + f.getName());
    }
}
