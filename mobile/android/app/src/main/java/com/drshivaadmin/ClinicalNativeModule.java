package com.drshivaadmin;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.net.Uri;
import android.os.Build;
import android.util.Base64;
import android.widget.Toast;

import androidx.annotation.NonNull;

import com.facebook.react.bridge.ActivityEventListener;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.BaseActivityEventListener;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableMap;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.concurrent.Executors;

/**
 * Native Android Java Module for Dr. Shiva Clinical Practice
 * Provides native hardware info, direct dial intent, toast alerts, and device image picker
 */
public class ClinicalNativeModule extends ReactContextBaseJavaModule {
    private static final int REQUEST_IMAGE_PICK = 9412;
    private static final int MAX_IMAGE_DIM = 800;

    private final ReactApplicationContext reactContext;
    private Promise pendingImagePromise;

    private final ActivityEventListener activityEventListener = new BaseActivityEventListener() {
        @Override
        public void onActivityResult(Activity activity, int requestCode, int resultCode, Intent data) {
            if (requestCode != REQUEST_IMAGE_PICK) return;
            Promise promise = pendingImagePromise;
            pendingImagePromise = null;
            if (promise == null) return;

            if (resultCode != Activity.RESULT_OK || data == null || data.getData() == null) {
                WritableMap cancelledMap = Arguments.createMap();
                cancelledMap.putBoolean("cancelled", true);
                promise.resolve(cancelledMap);
                return;
            }

            final Uri imageUri = data.getData();
            Executors.newSingleThreadExecutor().execute(() -> processPickedImage(imageUri, promise));
        }
    };

    public ClinicalNativeModule(ReactApplicationContext reactContext) {
        super(reactContext);
        this.reactContext = reactContext;
        reactContext.addActivityEventListener(activityEventListener);
    }

    @NonNull
    @Override
    public String getName() {
        return "ClinicalNativeModule";
    }

    /**
     * Open Android device gallery / file picker to select a profile image
     */
    @ReactMethod
    public void pickImage(Promise promise) {
        Activity currentActivity = getCurrentActivity();
        if (currentActivity == null) {
            promise.reject("NO_ACTIVITY", "Unable to open gallery right now.");
            return;
        }

        if (pendingImagePromise != null) {
            pendingImagePromise.reject("CANCELLED", "Replaced by a new image pick request.");
            pendingImagePromise = null;
        }

        pendingImagePromise = promise;
        try {
            Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
            intent.setType("image/*");
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            Intent chooser = Intent.createChooser(intent, "Select Doctor Profile Picture");
            currentActivity.startActivityForResult(chooser, REQUEST_IMAGE_PICK);
        } catch (Exception e) {
            pendingImagePromise = null;
            promise.reject("PICKER_ERROR", e.getMessage());
        }
    }

    private void processPickedImage(Uri uri, Promise promise) {
        Bitmap decoded = null;
        Bitmap oriented = null;
        Bitmap scaled = null;
        try {
            // 1. Read bounds first to avoid allocating multi-megapixel bitmaps in memory
            BitmapFactory.Options bounds = new BitmapFactory.Options();
            bounds.inJustDecodeBounds = true;
            try (InputStream is = reactContext.getContentResolver().openInputStream(uri)) {
                BitmapFactory.decodeStream(is, null, bounds);
            }
            if (bounds.outWidth <= 0 || bounds.outHeight <= 0) {
                promise.reject("DECODE_ERROR", "Selected file is not a valid image.");
                return;
            }

            int sampleSize = 1;
            int largest = Math.max(bounds.outWidth, bounds.outHeight);
            while ((largest / sampleSize) > (MAX_IMAGE_DIM * 2)) {
                sampleSize *= 2;
            }

            BitmapFactory.Options decodeOpts = new BitmapFactory.Options();
            decodeOpts.inSampleSize = sampleSize;
            try (InputStream is = reactContext.getContentResolver().openInputStream(uri)) {
                decoded = BitmapFactory.decodeStream(is, null, decodeOpts);
            }
            if (decoded == null) {
                promise.reject("DECODE_ERROR", "Could not decode the selected image.");
                return;
            }

            // 2. Apply EXIF rotation when available so portrait photos stay upright
            oriented = applyExifOrientation(decoded, uri);

            // 3. Resize proportionally down to MAX_IMAGE_DIM (800px)
            int w = oriented.getWidth();
            int h = oriented.getHeight();
            if (w > MAX_IMAGE_DIM || h > MAX_IMAGE_DIM) {
                if (w >= h) {
                    h = Math.max(1, Math.round((float) h * MAX_IMAGE_DIM / w));
                    w = MAX_IMAGE_DIM;
                } else {
                    w = Math.max(1, Math.round((float) w * MAX_IMAGE_DIM / h));
                    h = MAX_IMAGE_DIM;
                }
                scaled = Bitmap.createScaledBitmap(oriented, w, h, true);
            } else {
                scaled = oriented;
            }

            // 4. Compress as JPEG and keep under Firestore-friendly payload bounds
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            scaled.compress(Bitmap.CompressFormat.JPEG, 82, baos);
            if (baos.size() > 450 * 1024) {
                baos.reset();
                scaled.compress(Bitmap.CompressFormat.JPEG, 65, baos);
            }

            String base64 = Base64.encodeToString(baos.toByteArray(), Base64.NO_WRAP);
            WritableMap result = Arguments.createMap();
            result.putBoolean("cancelled", false);
            result.putString("dataUri", "data:image/jpeg;base64," + base64);
            promise.resolve(result);
        } catch (Exception e) {
            promise.reject("IMAGE_PROCESS_ERROR", e.getMessage());
        } finally {
            if (scaled != null && scaled != oriented && !scaled.isRecycled()) scaled.recycle();
            if (oriented != null && oriented != decoded && !oriented.isRecycled()) oriented.recycle();
            if (decoded != null && !decoded.isRecycled()) decoded.recycle();
        }
    }

    private Bitmap applyExifOrientation(Bitmap src, Uri uri) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.N) return src;
        try (InputStream exifStream = reactContext.getContentResolver().openInputStream(uri)) {
            if (exifStream == null) return src;
            ExifInterface exif = new ExifInterface(exifStream);
            int orientation = exif.getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL);
            int degrees = 0;
            if (orientation == ExifInterface.ORIENTATION_ROTATE_90) degrees = 90;
            else if (orientation == ExifInterface.ORIENTATION_ROTATE_180) degrees = 180;
            else if (orientation == ExifInterface.ORIENTATION_ROTATE_270) degrees = 270;
            if (degrees == 0) return src;

            Matrix matrix = new Matrix();
            matrix.postRotate(degrees);
            return Bitmap.createBitmap(src, 0, 0, src.getWidth(), src.getHeight(), matrix, true);
        } catch (Exception ignored) {
            return src;
        }
    }

    /**
     * Retrieve Android device diagnostic information
     */
    @ReactMethod
    public void getDeviceInfo(Promise promise) {
        try {
            WritableMap map = Arguments.createMap();
            map.putString("brand", Build.BRAND);
            map.putString("manufacturer", Build.MANUFACTURER);
            map.putString("model", Build.MODEL);
            map.putString("device", Build.DEVICE);
            map.putString("osVersion", Build.VERSION.RELEASE);
            map.putInt("sdkInt", Build.VERSION.SDK_INT);
            map.putString("appEdition", "Dr. Shiva Clinical Care Admin Native");
            promise.resolve(map);
        } catch (Exception e) {
            promise.reject("DEVICE_INFO_ERROR", e.getMessage());
        }
    }

    /**
     * Display a native Android toast notification
     */
    @ReactMethod
    public void showToast(String message) {
        if (getCurrentActivity() != null) {
            getCurrentActivity().runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    Toast.makeText(reactContext, message, Toast.LENGTH_SHORT).show();
                }
            });
        }
    }

    /**
     * Trigger native telephone dialer intent for patient consultation
     */
    @ReactMethod
    public void directDial(String phoneNumber) {
        try {
            Intent intent = new Intent(Intent.ACTION_DIAL);
            intent.setData(Uri.parse("tel:" + phoneNumber));
            intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            reactContext.startActivity(intent);
        } catch (Exception e) {
            Toast.makeText(reactContext, "Could not open dialer: " + e.getMessage(), Toast.LENGTH_SHORT).show();
        }
    }
}
