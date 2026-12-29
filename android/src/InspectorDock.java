package io.github.qthang97.eruda;

import android.app.Activity;
import android.content.SharedPreferences;
import android.os.Message;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;

import static android.view.ViewGroup.LayoutParams.MATCH_PARENT;

/** A separate, unprivileged surface for the inspector. Only the page is scaled. */
final class InspectorDock {
    private static final String HEIGHT = "inspectorHeight";
    private final Activity activity;
    private final SharedPreferences preferences;
    private final WebView page;
    private final LinearLayout panel;
    private final View workspace, viewport, frame;
    private final Runnable cancelRequest = this::disarm;
    private WebView child;
    private boolean requested;
    private float startY, startWeight;
    private boolean dragging;

    InspectorDock(Activity activity, WebView page) {
        this.activity = activity;
        this.page = page;
        preferences = activity.getPreferences(Activity.MODE_PRIVATE);
        workspace = activity.findViewById(R.id.workspace);
        viewport = activity.findViewById(R.id.viewport);
        frame = activity.findViewById(R.id.page);
        panel = activity.findViewById(R.id.dock);
        View grip = activity.findViewById(R.id.grip);
        grip.setOnClickListener(v -> {
            preferences.edit().remove(HEIGHT).apply();
            resize(defaultHeight());
        });
        grip.setOnTouchListener(this::drag);
        activity.findViewById(R.id.close_tools).setOnClickListener(v -> close());
    }

    boolean isOpen() {
        return child != null;
    }

    // The toolbar may initiate a script load asynchronously. Allow one window
    // during that request, then immediately restore the WebView default.
    void request() {
        requested = true;
        page.getSettings().setSupportMultipleWindows(true);
        page.getSettings().setJavaScriptCanOpenWindowsAutomatically(true);
        page.removeCallbacks(cancelRequest);
        page.postDelayed(cancelRequest, 5000);
    }

    private void disarm() {
        requested = false;
        page.removeCallbacks(cancelRequest);
        page.getSettings().setJavaScriptCanOpenWindowsAutomatically(false);
    }

    boolean create(Message result, boolean homeGesture) {
        if (child != null || (!requested && !homeGesture)) return false;
        disarm();
        WebView view = new WebView(activity);
        child = view;
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setSupportMultipleWindows(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setUseWideViewPort(false);
        view.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                return !"about:blank".equals(request.getUrl().toString());
            }
        });
        view.setWebChromeClient(new WebChromeClient() {
            @Override public void onCloseWindow(WebView v) {
                panel.post(() -> remove(v));
            }
        });
        resize(preferences.getFloat(HEIGHT, defaultHeight()));
        panel.addView(view, new LinearLayout.LayoutParams(MATCH_PARENT, 0, 1f));
        panel.setVisibility(View.VISIBLE);
        ((WebView.WebViewTransport) result.obj).setWebView(view);
        result.sendToTarget();
        // A blocked or isolated popup must never leave a blank panel open.
        panel.postDelayed(() -> {
            if (child != view) return;
            page.evaluateJavascript("(function(){var t=window.eruda&&eruda._isInit&&eruda.get();"
                    + "if(t&&t.isDocked&&t.isDocked())return true;"
                    + "if(t&&t.detachDock)t.detachDock();return false})()", ok -> {
                if (!"true".equals(ok)) remove(view);
            });
        }, 800);
        return true;
    }

    private float defaultHeight() {
        // Give the inspector the space below a wide, short simulated screen.
        if (frame.getLayoutParams().height == MATCH_PARENT) return .5f;
        return Math.max(.5f, Math.min(.7f, 1f - (float) frame.getHeight() / Math.max(1, workspace.getHeight())));
    }

    private void resize(float weight) {
        float min = Math.min(.8f, 190f * activity.getResources().getDisplayMetrics().density
                / Math.max(1, workspace.getHeight()));
        weight = Math.max(.25f, Math.min(.9f, Math.max(min, weight)));
        ((LinearLayout.LayoutParams) panel.getLayoutParams()).weight = weight;
        ((LinearLayout.LayoutParams) viewport.getLayoutParams()).weight = 1f - weight;
        workspace.requestLayout();
    }

    private boolean drag(View bar, MotionEvent event) {
        switch (event.getActionMasked()) {
            case MotionEvent.ACTION_DOWN:
                dragging = false;
                startY = event.getRawY();
                startWeight = ((LinearLayout.LayoutParams) panel.getLayoutParams()).weight;
                break;
            case MotionEvent.ACTION_MOVE:
                float movement = startY - event.getRawY();
                if (!dragging && Math.abs(movement) <= ViewConfiguration.get(activity).getScaledTouchSlop()) break;
                dragging = true;
                resize(startWeight + movement / Math.max(1, workspace.getHeight()));
                break;
            case MotionEvent.ACTION_UP:
                if (dragging) preferences.edit().putFloat(HEIGHT,
                        ((LinearLayout.LayoutParams) panel.getLayoutParams()).weight).apply();
                else bar.performClick();
                break;
            case MotionEvent.ACTION_CANCEL:
                resize(startWeight);
                break;
        }
        return true;
    }

    void close() {
        WebView current = child;
        if (current == null) return;
        page.evaluateJavascript("if(window.eruda && eruda._isInit) eruda.hide()", value -> remove(current));
    }

    void reset() {
        disarm();
        remove(child);
    }

    private void remove(WebView view) {
        if (view == null || view != child) return;
        child = null;
        panel.setVisibility(View.GONE);
        panel.removeView(view);
        view.destroy();
    }
}
