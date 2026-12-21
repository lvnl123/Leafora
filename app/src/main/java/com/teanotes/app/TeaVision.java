package com.teanotes.app;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.ImageDecoder;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.net.Uri;
import android.os.Build;
import com.google.android.gms.tasks.Tasks;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.label.ImageLabel;
import com.google.mlkit.vision.label.ImageLabeler;
import com.google.mlkit.vision.label.ImageLabeling;
import com.google.mlkit.vision.label.defaults.ImageLabelerOptions;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.chinese.ChineseTextRecognizerOptions;
import org.json.JSONArray;
import org.json.JSONObject;

import java.io.IOException;
import java.io.InputStream;
import java.util.concurrent.TimeUnit;

final class TeaVision {
    private static final int LONG_EDGE = 1800;
    private TeaVision() {}

    static JSONObject scan(Context context, Uri uri) throws Exception {
        Bitmap bitmap = decode(context, uri);
        // A timed-out detector can still own the bitmap until its worker stops.
        InputImage image = InputImage.fromBitmap(bitmap, 0);
        String text = "";
        JSONArray labels = new JSONArray();
        boolean readText = false;
        boolean readLabels = false;
        try (TextRecognizer reader = TextRecognition.getClient(new ChineseTextRecognizerOptions.Builder().build())) {
            text = Tasks.await(reader.process(image), 25, TimeUnit.SECONDS).getText();
            readText = true;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw e;
        } catch (Exception ignored) { }
        try (ImageLabeler labeler = ImageLabeling.getClient(
                new ImageLabelerOptions.Builder().setConfidenceThreshold(.6f).build())) {
            for (ImageLabel label : Tasks.await(labeler.process(image), 15, TimeUnit.SECONDS)) {
                if (labels.length() == 5) break;
                labels.put(label.getText());
            }
            readLabels = true;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw e;
        } catch (Exception ignored) { }
        if (!readText && !readLabels) throw new IOException("Image recognition failed");
        return new JSONObject().put("text", text.substring(0, Math.min(text.length(), 2400)))
                .put("labels", labels).put("partial", !readText || !readLabels);
    }

    private static Bitmap decode(Context context, Uri uri) throws IOException {
        if (Build.VERSION.SDK_INT >= 28) {
            return ImageDecoder.decodeBitmap(ImageDecoder.createSource(context.getContentResolver(), uri),
                    (decoder, info, source) -> {
                        decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                        int width = info.getSize().getWidth(), height = info.getSize().getHeight();
                        double scale = Math.min(1, (double) LONG_EDGE / Math.max(width, height));
                        decoder.setTargetSize(Math.max(1, (int) (width * scale)), Math.max(1, (int) (height * scale)));
                    });
        }
        BitmapFactory.Options opts = new BitmapFactory.Options();
        opts.inJustDecodeBounds = true;
        try (InputStream input = context.getContentResolver().openInputStream(uri)) {
            BitmapFactory.decodeStream(input, null, opts);
        }
        if (opts.outWidth < 1 || opts.outHeight < 1) throw new IOException("Invalid image");
        opts.inSampleSize = 1;
        while (Math.max(opts.outWidth, opts.outHeight) / opts.inSampleSize > LONG_EDGE * 1.5) opts.inSampleSize *= 2;
        opts.inJustDecodeBounds = false;
        Bitmap bitmap;
        try (InputStream input = context.getContentResolver().openInputStream(uri)) {
            bitmap = BitmapFactory.decodeStream(input, null, opts);
        }
        if (bitmap == null) throw new IOException("Invalid image");
        try (InputStream input = context.getContentResolver().openInputStream(uri)) {
            int orientation = new ExifInterface(input).getAttributeInt(ExifInterface.TAG_ORIENTATION, 1);
            Matrix matrix = new Matrix();
            if (orientation == 2 || orientation == 5 || orientation == 4 || orientation == 7) matrix.setScale(-1, 1);
            if (orientation == 3 || orientation == 4) matrix.postRotate(180);
            if (orientation == 6 || orientation == 7) matrix.postRotate(90);
            if (orientation == 5 || orientation == 8) matrix.postRotate(270);
            if (!matrix.isIdentity()) {
                Bitmap rotated = Bitmap.createBitmap(bitmap, 0, 0, bitmap.getWidth(), bitmap.getHeight(), matrix, true);
                if (rotated != bitmap) bitmap.recycle();
                bitmap = rotated;
            }
        } catch (IOException ignored) { }
        return bitmap;
    }
}
