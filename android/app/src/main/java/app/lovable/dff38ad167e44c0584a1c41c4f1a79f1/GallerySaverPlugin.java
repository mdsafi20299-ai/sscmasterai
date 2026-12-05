package app.lovable.dff38ad167e44c0584a1c41c4f1a79f1;

import android.Manifest;
import android.content.ContentValues;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

@CapacitorPlugin(name = "GallerySaver", permissions = { @Permission(alias = "legacyStorage", strings = { Manifest.permission.WRITE_EXTERNAL_STORAGE }) })
public class GallerySaverPlugin extends Plugin {
    @PluginMethod
    public void saveImage(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q && getPermissionState("legacyStorage") != PermissionState.GRANTED) {
            requestPermissionForAlias("legacyStorage", call, "storageResult");
            return;
        }
        writeImage(call);
    }
    @PermissionCallback
    private void storageResult(PluginCall call) {
        if (getPermissionState("legacyStorage") != PermissionState.GRANTED) {
            call.reject("ছবি সংরক্ষণের অনুমতি দেওয়া হয়নি।", "PERMISSION_DENIED"); return;
        }
        writeImage(call);
    }
    private void writeImage(PluginCall call) {
        execute(() -> {
            Uri pendingUri = null;
            File legacyFile = null;
            try {
                String name = call.getString("filename", "");
                String encoded = call.getString("base64", "");
                if (!name.matches("ssc-ai-[a-zA-Z0-9-]+\\.png") || encoded.length() > 29_360_128) throw new Exception("ছবির ফাইলটি সঠিক নয়।");
                byte[] bytes = Base64.decode(encoded, Base64.DEFAULT);
                int[] png = {137, 80, 78, 71, 13, 10, 26, 10};
                if (bytes.length < 8 || bytes.length > 20 * 1024 * 1024) throw new Exception("ছবির ফাইলটি সঠিক নয়।");
                for (int i = 0; i < png.length; i++) if ((bytes[i] & 255) != png[i]) throw new Exception("ছবির ফাইলটি সঠিক নয়।");
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Images.Media.DISPLAY_NAME, name);
                    values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                    values.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/SSC Master AI");
                    values.put(MediaStore.Images.Media.IS_PENDING, 1);
                    pendingUri = getContext().getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
                    if (pendingUri == null) throw new Exception("ফোনে ছবি সংরক্ষণ করা যায়নি।");
                    try (OutputStream stream = getContext().getContentResolver().openOutputStream(pendingUri)) {
                        if (stream == null) throw new Exception("ফাইল খোলা যায়নি।");
                        stream.write(bytes);
                    }
                    values.clear(); values.put(MediaStore.Images.Media.IS_PENDING, 0);
                    if (getContext().getContentResolver().update(pendingUri, values, null, null) != 1) throw new Exception("Gallery-তে ছবি যোগ হয়নি।");
                    JSObject result = new JSObject(); result.put("uri", pendingUri.toString()); call.resolve(result);
                } else {
                    File folder = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES), "SSC Master AI");
                    if (!folder.exists() && !folder.mkdirs()) throw new Exception("ফোল্ডার তৈরি করা যায়নি।");
                    legacyFile = new File(folder, name.replace(".png", "-" + System.currentTimeMillis() + ".png"));
                    try (OutputStream stream = new FileOutputStream(legacyFile)) { stream.write(bytes); }
                    final File savedFile = legacyFile;
                    MediaScannerConnection.scanFile(getContext(), new String[]{savedFile.getAbsolutePath()}, new String[]{"image/png"}, (path, uri) -> {
                        if (uri == null) { savedFile.delete(); call.reject("Gallery-তে ছবি যোগ হয়নি।"); }
                        else { JSObject result = new JSObject(); result.put("uri", uri.toString()); call.resolve(result); }
                    });
                }
            } catch (Exception e) {
                if (pendingUri != null) getContext().getContentResolver().delete(pendingUri, null, null);
                if (legacyFile != null) legacyFile.delete();
                call.reject("ছবি সংরক্ষণ হয়নি; অনুমতি ও ফোনের খালি জায়গা পরীক্ষা করো।", "SAVE_FAILED");
            }
        });
    }
}