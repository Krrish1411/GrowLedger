package com.khataghar.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "GrowLedgerFiles")
public class GrowLedgerFilesPlugin extends Plugin {

    private final ExecutorService ioExecutor = Executors.newSingleThreadExecutor();

    @Override
    protected void handleOnDestroy() {
        ioExecutor.shutdownNow();
        super.handleOnDestroy();
    }

    @PluginMethod
    public void saveFile(PluginCall call) {
        final String rawData = call.getString("data");
        if (rawData == null) {
            call.reject("Missing file data");
            return;
        }

        final String rawFilename = call.getString("filename", "GrowLedger_Backup.khataghar");
        final String safeFilename = sanitizeFilename(rawFilename);
        final String safeSubfolder = sanitizeSubfolder(call.getString("subfolder", "GrowLedger"));
        final String rawMime = call.getString("mimeType", "application/octet-stream");
        final String safeMime = (rawMime == null || rawMime.trim().isEmpty())
            ? "application/octet-stream"
            : rawMime.trim();
        final String encoding = call.getString("encoding", "utf8");
        final boolean replaceExisting = Boolean.TRUE.equals(call.getBoolean("replaceExisting", false));

        final byte[] bytes;
        try {
            bytes = "base64".equalsIgnoreCase(encoding)
                ? Base64.decode(rawData, Base64.DEFAULT)
                : rawData.getBytes(StandardCharsets.UTF_8);
        } catch (IllegalArgumentException ex) {
            call.reject("Invalid file encoding", ex);
            return;
        }

        final Context context = getContext();
        if (context == null) {
            call.reject("Android context unavailable");
            return;
        }

        ioExecutor.execute(() -> {
            try {
                JSObject result;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    result = saveViaMediaStoreQ(context, safeFilename, safeSubfolder, safeMime, bytes, replaceExisting);
                } else {
                    result = saveViaLegacyAppDownloads(context, safeFilename, safeSubfolder, bytes, replaceExisting);
                }
                call.resolve(result);
            } catch (Exception ex) {
                call.reject("Failed to save file: " + ex.getMessage(), ex);
            }
        });
    }

    @PluginMethod
    public void shareFile(PluginCall call) {
        final String uriStr = call.getString("uri");
        if (uriStr == null || uriStr.trim().isEmpty()) {
            call.reject("Missing file URI");
            return;
        }

        final Uri uri;
        try {
            uri = Uri.parse(uriStr.trim());
        } catch (Exception ex) {
            call.reject("Invalid file URI", ex);
            return;
        }

        if (!"content".equalsIgnoreCase(uri.getScheme())) {
            call.reject("Only content URIs can be shared");
            return;
        }

        final String filename = sanitizeFilename(call.getString("filename", "GrowLedger_Backup.khataghar"));
        final String rawMime = call.getString("mimeType", "application/octet-stream");
        final String safeMime = (rawMime == null || rawMime.trim().isEmpty())
            ? "application/octet-stream"
            : rawMime.trim();
        final String title = call.getString("title", filename);

        final Activity activity = getActivity();
        if (activity == null) {
            call.reject("Android activity unavailable");
            return;
        }

        activity.runOnUiThread(() -> {
            try {
                Intent sendIntent = new Intent(Intent.ACTION_SEND);
                sendIntent.setType(safeMime);
                sendIntent.putExtra(Intent.EXTRA_STREAM, uri);
                sendIntent.putExtra(Intent.EXTRA_SUBJECT, title);
                sendIntent.putExtra(Intent.EXTRA_TITLE, title);
                sendIntent.setClipData(ClipData.newRawUri(filename, uri));
                sendIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

                Intent chooser = Intent.createChooser(sendIntent, title);
                chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                activity.startActivity(chooser);

                JSObject res = new JSObject();
                res.put("shared", true);
                call.resolve(res);
            } catch (ActivityNotFoundException ex) {
                call.reject("No app available on this device to share this file", ex);
            } catch (Exception ex) {
                call.reject("Could not open Android share sheet: " + ex.getMessage(), ex);
            }
        });
    }

    private JSObject saveViaMediaStoreQ(
        Context context,
        String filename,
        String subfolder,
        String mimeType,
        byte[] bytes,
        boolean replaceExisting
    ) throws IOException {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            throw new IOException("MediaStore Downloads requires Android 10+");
        }

        ContentResolver resolver = context.getContentResolver();
        String relPath = Environment.DIRECTORY_DOWNLOADS + "/" + subfolder;
        String relPathWithSlash = relPath + "/";
        Uri collection = MediaStore.Downloads.EXTERNAL_CONTENT_URI;

        Uri targetUri = null;
        if (replaceExisting) {
            Uri existingUri = findExistingMediaStoreDownload(resolver, collection, filename, relPath, relPathWithSlash);
            if (existingUri != null) {
                try {
                    ContentValues pendingStart = new ContentValues();
                    pendingStart.put(MediaStore.Downloads.IS_PENDING, 1);
                    resolver.update(existingUri, pendingStart, null, null);

                    try (OutputStream out = resolver.openOutputStream(existingUri, "wt")) {
                        if (out == null) {
                            throw new IOException("Unable to open existing output stream");
                        }
                        out.write(bytes);
                        out.flush();
                    }

                    ContentValues pendingDone = new ContentValues();
                    pendingDone.put(MediaStore.Downloads.IS_PENDING, 0);
                    resolver.update(existingUri, pendingDone, null, null);
                    targetUri = existingUri;
                } catch (Exception ignored) {
                    targetUri = null;
                }
            }
        }

        if (targetUri == null) {
            ContentValues values = new ContentValues();
            values.put(MediaStore.Downloads.DISPLAY_NAME, filename);
            values.put(MediaStore.Downloads.MIME_TYPE, mimeType);
            values.put(MediaStore.Downloads.RELATIVE_PATH, relPathWithSlash);
            values.put(MediaStore.Downloads.IS_PENDING, 1);

            Uri insertedUri = resolver.insert(collection, values);
            if (insertedUri == null) {
                throw new IOException("Unable to create file in Downloads/" + subfolder);
            }

            try {
                try (OutputStream out = resolver.openOutputStream(insertedUri, "w")) {
                    if (out == null) {
                        throw new IOException("Unable to open output stream for Downloads/" + subfolder);
                    }
                    out.write(bytes);
                    out.flush();
                }

                ContentValues publishValues = new ContentValues();
                publishValues.put(MediaStore.Downloads.IS_PENDING, 0);
                resolver.update(insertedUri, publishValues, null, null);
                targetUri = insertedUri;
            } catch (Exception writeErr) {
                try {
                    resolver.delete(insertedUri, null, null);
                } catch (Exception ignored) {
                }
                if (writeErr instanceof IOException) {
                    throw (IOException) writeErr;
                }
                throw new IOException(writeErr.getMessage(), writeErr);
            }
        }

        String actualName = queryDisplayName(resolver, targetUri, filename);
        String folderLabel = "Downloads/" + subfolder;

        JSObject result = new JSObject();
        result.put("uri", targetUri.toString());
        result.put("filename", actualName);
        result.put("folderLabel", folderLabel);
        result.put("displayPath", folderLabel + "/" + actualName);
        result.put("isAppScoped", false);
        return result;
    }

    private Uri findExistingMediaStoreDownload(
        ContentResolver resolver,
        Uri collection,
        String filename,
        String relPath,
        String relPathWithSlash
    ) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            return null;
        }
        String[] projection = new String[] { MediaStore.Downloads._ID };
        String selection = MediaStore.Downloads.DISPLAY_NAME + " = ? AND ("
            + MediaStore.Downloads.RELATIVE_PATH + " = ? OR "
            + MediaStore.Downloads.RELATIVE_PATH + " = ?)";
        String[] selectionArgs = new String[] { filename, relPathWithSlash, relPath };
        try (Cursor cursor = resolver.query(collection, projection, selection, selectionArgs, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                long id = cursor.getLong(0);
                return ContentUris.withAppendedId(collection, id);
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    private String queryDisplayName(ContentResolver resolver, Uri uri, String fallback) {
        String[] projection = new String[] { MediaStore.MediaColumns.DISPLAY_NAME };
        try (Cursor cursor = resolver.query(uri, projection, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                String name = cursor.getString(0);
                if (name != null && !name.trim().isEmpty()) {
                    return name;
                }
            }
        } catch (Exception ignored) {
        }
        return fallback;
    }

    private JSObject saveViaLegacyAppDownloads(
        Context context,
        String filename,
        String subfolder,
        byte[] bytes,
        boolean replaceExisting
    ) throws IOException {
        File baseDownloads = context.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
        if (baseDownloads == null) {
            baseDownloads = new File(context.getFilesDir(), "Downloads");
        }
        File targetDir = new File(baseDownloads, subfolder);
        if (!targetDir.exists() && !targetDir.mkdirs() && !targetDir.isDirectory()) {
            throw new IOException("Could not create GrowLedger export folder");
        }

        String finalName = replaceExisting ? filename : resolveUniqueFileName(targetDir, filename);
        File outFile = new File(targetDir, finalName);

        String canonicalDir = targetDir.getCanonicalPath();
        String canonicalOut = outFile.getCanonicalPath();
        if (!canonicalOut.startsWith(canonicalDir + File.separator)) {
            throw new IOException("Invalid export file path");
        }

        try (FileOutputStream fos = new FileOutputStream(outFile, false)) {
            fos.write(bytes);
            fos.flush();
        }

        Uri shareUri = FileProvider.getUriForFile(
            context,
            context.getPackageName() + ".fileprovider",
            outFile
        );

        JSObject result = new JSObject();
        result.put("uri", shareUri.toString());
        result.put("filename", finalName);
        result.put("folderLabel", subfolder);
        result.put("displayPath", subfolder + "/" + finalName);
        result.put("isAppScoped", true);
        return result;
    }

    private String resolveUniqueFileName(File dir, String filename) {
        File candidate = new File(dir, filename);
        if (!candidate.exists()) {
            return filename;
        }
        int dotIdx = filename.lastIndexOf('.');
        String stem = dotIdx > 0 ? filename.substring(0, dotIdx) : filename;
        String ext = dotIdx > 0 ? filename.substring(dotIdx) : "";
        for (int i = 1; i <= 500; i++) {
            String nextName = stem + " (" + i + ")" + ext;
            if (!new File(dir, nextName).exists()) {
                return nextName;
            }
        }
        return stem + "_" + System.currentTimeMillis() + ext;
    }

    private static String sanitizeFilename(String raw) {
        String name = raw == null ? "" : raw.trim();
        int slash = Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\'));
        if (slash >= 0) {
            name = name.substring(slash + 1);
        }
        name = name.replaceAll("\\.{2,}", "_").replaceAll("[^a-zA-Z0-9._() -]", "_");
        while (name.startsWith(".")) {
            name = name.substring(1);
        }
        name = name.trim();
        return name.isEmpty() ? "GrowLedger_Backup.khataghar" : name;
    }

    private static String sanitizeSubfolder(String raw) {
        String folder = raw == null ? "" : raw.trim();
        folder = folder.replaceAll("[/\\\\]", "").replaceAll("\\.{2,}", "").replaceAll("[^a-zA-Z0-9._ -]", "");
        folder = folder.trim();
        return folder.isEmpty() ? "GrowLedger" : folder;
    }
}
