package io.github.qthang97.eruda;

import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.webkit.WebView;
import android.widget.EditText;
import android.widget.TextView;

import static android.view.ViewGroup.LayoutParams.MATCH_PARENT;

/** Changes the layout viewport without reloading the current document. */
final class ResolutionController {
    private static final int[][] PRESETS = {
        {320, 568}, {360, 800}, {390, 844}, {412, 915},
        {768, 1024}, {1280, 720}, {1366, 768}, {1920, 1080}
    };
    private static final String STATE = "viewportSize";
    private final Activity activity;
    private final WebView web;
    private final View viewport, page;
    private float scale = 1f;
    private float zoom = 1f;
    private final View zoomIn, zoomOut;
    private final View mode;
    private final TextView dimensions;
    private final float density;
    private int width, height;
    private AlertDialog dialog;

    ResolutionController(Activity activity, WebView web, Bundle state) {
        this.activity = activity;
        this.web = web;
        density = activity.getResources().getDisplayMetrics().density;
        viewport = activity.findViewById(R.id.viewport);
        page = activity.findViewById(R.id.page);
        mode = activity.findViewById(R.id.mode);
        dimensions = activity.findViewById(R.id.dimensions);
        web.getSettings().setSupportZoom(true);
        web.getSettings().setBuiltInZoomControls(true);
        zoomIn = activity.findViewById(R.id.zoom_in);
        zoomOut = activity.findViewById(R.id.zoom_out);
        zoomIn.setOnClickListener(v -> changeZoom(1));
        zoomOut.setOnClickListener(v -> changeZoom(-1));
        dimensions.setOnClickListener(v -> changeZoom(0));
        activity.findViewById(R.id.simulate).setOnClickListener(v -> chooseSize());
        activity.findViewById(R.id.rotate).setOnClickListener(v -> apply(height, width));
        activity.findViewById(R.id.disable).setOnClickListener(v -> apply(0, 0));
        viewport.addOnLayoutChangeListener((v, l, t, r, b, oldL, oldT, oldR, oldB) -> fit(false));
        int[] size = state == null ? null : state.getIntArray(STATE);
        if (size != null) apply(size[0], size[1]);
    }

    void save(Bundle state) {
        if (width != 0) state.putIntArray(STATE, new int[] {width, height});
    }

    void dismiss() {
        if (dialog != null) dialog.dismiss();
        dialog = null;
    }

    private static String label(int w, int h) {
        return w + " × " + h;
    }

    private void chooseSize() {
        activity.getSystemService(InputMethodManager.class)
                .hideSoftInputFromWindow(web.getWindowToken(), 0);
        web.requestFocus();
        String[] options = new String[PRESETS.length + 1];
        options[0] = "Theo thiết bị";
        int selected = width == 0 ? 0 : -1;
        for (int i = 0; i < PRESETS.length; i++) {
            int[] size = PRESETS[i];
            options[i + 1] = label(size[0], size[1]);
            if (width == size[0] && height == size[1]) selected = i + 1;
        }
        dialog = new AlertDialog.Builder(activity)
                .setTitle("Giả lập độ phân giải")
                .setSingleChoiceItems(options, selected, (d, which) -> {
                    if (which == 0) apply(0, 0);
                    else apply(PRESETS[which - 1][0], PRESETS[which - 1][1]);
                    d.dismiss();
                })
                .setNeutralButton("Tùy chỉnh", (d, which) -> customSize())
                .setNegativeButton("Đóng", null)
                .show();
    }

    private void customSize() {
        View form = activity.getLayoutInflater().inflate(R.layout.custom_size, null);
        EditText w = form.findViewById(R.id.width);
        EditText h = form.findViewById(R.id.height);
        w.setText(String.valueOf(width == 0 ? 390 : width));
        h.setText(String.valueOf(height == 0 ? 844 : height));
        dialog = new AlertDialog.Builder(activity)
                .setTitle("Kích thước tùy chỉnh")
                .setView(form)
                .setNegativeButton("Hủy", null)
                .setPositiveButton("Áp dụng", null)
                .show();
        // Keep the form open when either value needs correcting.
        View submit = dialog.getButton(AlertDialog.BUTTON_POSITIVE);
        submit.setOnClickListener(v -> {
            int x = readDimension(w);
            if (x == 0) return;
            int y = readDimension(h);
            if (y == 0) return;
            apply(x, y);
            dismiss();
        });
        h.setOnEditorActionListener((v, action, event) ->
                action == EditorInfo.IME_ACTION_DONE && submit.performClick());
    }

    private static int readDimension(EditText field) {
        try {
            int value = Integer.parseInt(field.getText().toString());
            if (value >= 240 && value <= 2560) return value;
        } catch (NumberFormatException ignored) {
            // Empty or too large for an integer.
        }
        field.requestFocus();
        field.setError("Nhập số từ 240 đến 2560");
        return 0;
    }

    private void apply(int w, int h) {
        width = w;
        height = h;
        mode.setVisibility(w == 0 ? View.GONE : View.VISIBLE);
        web.getSettings().setUseWideViewPort(w != 0);
        fit(true);
        if (w == 0) web.evaluateJavascript(ViewportFit.script(0, 0, 1), null);
    }

    private void fit(boolean reset) {
        int pw = MATCH_PARENT, ph = MATCH_PARENT;
        if (width != 0) {
            if (viewport.getWidth() == 0 || viewport.getHeight() == 0) return;
            ViewportFit fit = new ViewportFit(width, height, viewport.getWidth(), viewport.getHeight(), density);
            pw = fit.pixelsWide;
            ph = fit.pixelsHigh;
            if (!reset && pw == page.getLayoutParams().width && ph == page.getLayoutParams().height) return;
            // Resizing the inspector must not discard a user's magnification.
            zoom = reset || zoom <= scale * 1.01f ? fit.scale : Math.max(fit.scale, zoom);
            scale = fit.scale;
            showPercentage(zoom);
        }
        ViewGroup.LayoutParams layout = page.getLayoutParams();
        if (layout.width != pw || layout.height != ph) {
            layout.width = pw;
            layout.height = ph;
            page.setLayoutParams(layout);
        }
        if (width != 0) web.evaluateJavascript(ViewportFit.script(width, height, scale, zoom), null);
    }

    private void changeZoom(int direction) {
        if (width == 0) return;
        float target = ViewportFit.nextZoom(scale, zoom, direction);
        // Use the WebView compositor to keep the center point and CSS layout.
        // zoomBy takes a relative factor, not a density-dependent absolute scale.
        float factor = Math.max(.01f, Math.min(100f, target / zoom));
        web.zoomBy(factor);
    }

    void updateZoom(float newScale) {
        if (width == 0) return;
        // onScaleChanged includes the physical pixel density of the display.
        zoom = Math.max(scale, Math.min(5f, newScale / density));
        showPercentage(zoom);
    }

    private void showPercentage(float zoom) {
        zoomIn.setEnabled(zoom < 4.999f);
        zoomOut.setEnabled(zoom > scale * 1.001f);
        zoomIn.setAlpha(zoomIn.isEnabled() ? 1f : .4f);
        zoomOut.setAlpha(zoomOut.isEnabled() ? 1f : .4f);
        String size = label(width, height);
        String percent = Math.round(zoom * 100) + "%";
        dimensions.setText(size + "\n" + percent);
        dimensions.setContentDescription(size + ", " + percent + ". Chạm để vừa khung");
    }

    void syncDocument() {
        if (width != 0) web.evaluateJavascript(ViewportFit.script(width, height, scale), null);
    }
}
