package io.github.qthang97.eruda;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.webkit.GeolocationPermissions;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.ProgressBar;
import android.window.OnBackInvokedDispatcher;

import java.io.IOException;
import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String ASSETS = "https://appassets.androidplatform.net/";
    private static final String HOME = ASSETS + "index.html";
    private static final int REQUEST_LOCATION = 1;
    private WebView web;
    private EditText address;
    private ResolutionController resolution;
    private InspectorDock dock;
    private SearchBar searchBar;
    private GeolocationPermissions.Callback locationCallback;
    private String locationOrigin;
    private AlertDialog locationDialog;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        setContentView(R.layout.main);
        web = findViewById(R.id.web);
        address = findViewById(R.id.address);
        searchBar = new SearchBar(this, address, web::getUrl, this::navigate, this::cancelSearch);
        ProgressBar progress = findViewById(R.id.progress);

        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setUseWideViewPort(false);
        settings.setLoadWithOverviewMode(false);
        settings.setDisplayZoomControls(false);
        dock = new InspectorDock(this, web);
        web.setBackgroundColor(0xffffffff);
        resolution = new ResolutionController(this, web, state);
        MousePad mouse = findViewById(R.id.pointer);
        mouse.bind(web, findViewById(R.id.mouse));
        web.setWebViewClient(new WebViewClient() {
            // Main-frame commits, including links, history navigation and pushState.
            @Override public void doUpdateVisitedHistory(WebView view, String url, boolean reload) {
                searchBar.visited(url);
                if (!address.hasFocus()) address.setText(HOME.equals(url) ? "" : url);
            }

            @Override public void onScaleChanged(WebView view, float oldScale, float newScale) {
                resolution.updateZoom(newScale);
            }

            @Override public void onPageCommitVisible(WebView view, String url) {
                resolution.syncDocument();
            }

            @Override public void onPageFinished(WebView view, String url) {
                resolution.syncDocument();
                if (HOME.equals(url) && HOME.equals(view.getUrl())) {
                    view.evaluateJavascript("if(window.eruda && eruda._isInit) eruda.get().enableDock()", null);
                }
            }

            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !"https".equalsIgnoreCase(request.getUrl().getScheme());
            }

            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!"appassets.androidplatform.net".equals(uri.getHost())) return null;
                // Only the bundled files are served. Never resolve user-supplied paths.
                String path = uri.getPath();
                try {
                    if ("/index.html".equals(path)) return asset("index.html", "text/html");
                    if ("/eruda.full.js".equals(path)) return asset("eruda.full.js", "text/javascript");
                    if ("/licenses.txt".equals(path)) return asset("licenses.txt", "text/plain");
                } catch (IOException ignored) {
                    // Return a local error instead of attempting a network fallback.
                }
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                        Collections.emptyMap(), null);
            }

            @Override public void onPageStarted(WebView view, String url, android.graphics.Bitmap icon) {
                dock.reset();
                // Ordinary links keep their original single-window behavior.
                view.getSettings().setSupportMultipleWindows(HOME.equals(url));
                finishLocation(false);
                if (!address.hasFocus()) address.setText(HOME.equals(url) ? "" : url);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onCreateWindow(WebView view, boolean dialog, boolean gesture,
                    android.os.Message result) {
                return view == web && dock.create(result, gesture && HOME.equals(view.getUrl()));
            }

            @Override public void onProgressChanged(WebView view, int value) {
                progress.setVisibility(value < 100 ? View.VISIBLE : View.INVISIBLE);
                progress.setProgress(value);
            }

            @Override public void onGeolocationPermissionsShowPrompt(String origin,
                    GeolocationPermissions.Callback callback) {
                askLocation(origin, callback);
            }

            @Override public void onGeolocationPermissionsHidePrompt() {
                finishLocation(false);
            }
        });

        findViewById(R.id.home).setOnClickListener(v -> navigate(HOME));
        findViewById(R.id.go).setOnClickListener(v -> openAddress());
        findViewById(R.id.tools).setOnClickListener(v -> openTools());
        address.setOnEditorActionListener((v, action, event) -> {
            if (action == EditorInfo.IME_ACTION_GO || (event != null
                    && event.getKeyCode() == KeyEvent.KEYCODE_ENTER && event.getAction() == KeyEvent.ACTION_UP)) {
                openAddress();
                return true;
            }
            return false;
        });
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
        if (state == null || web.restoreState(state) == null) web.loadUrl(HOME);
    }

    private WebResourceResponse asset(String name, String type) throws IOException {
        return new WebResourceResponse(type, "UTF-8", getAssets().open(name));
    }

    private void openAddress() {
        String input = address.getText().toString().trim();
        if (input.isEmpty()) {
            navigate(HOME);
            return;
        }
        SearchInput.Kind kind = SearchInput.classify(input);
        if (kind == SearchInput.Kind.INVALID) {
            address.setError("Hãy nhập từ khóa hoặc địa chỉ HTTPS hợp lệ");
            return;
        }
        if (kind == SearchInput.Kind.SEARCH) {
            searchBar.search(input);
            return;
        }
        if (input.startsWith("//")) input = "https:" + input;
        else if (!input.contains("://")) input = "https://" + input;
        Uri uri = Uri.parse(input);
        if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null
                || uri.getHost().isEmpty() || uri.getUserInfo() != null || input.contains(" ")) {
            address.setError("Hãy nhập địa chỉ HTTPS hợp lệ");
            return;
        }
        navigate(uri.normalizeScheme().toString());
    }

    private void cancelSearch() {
        getSystemService(InputMethodManager.class).hideSoftInputFromWindow(address.getWindowToken(), 0);
        address.setError(null);
        address.setText(HOME.equals(web.getUrl()) ? "" : web.getUrl());
        web.requestFocus();
    }

    private void navigate(String url) {
        getSystemService(InputMethodManager.class).hideSoftInputFromWindow(address.getWindowToken(), 0);
        web.requestFocus();
        if (url.equals(web.getUrl())) web.reload();
        else web.loadUrl(url);
    }

    private void openTools() {
        if (web.getUrl() == null || !web.getUrl().startsWith("https://")) return;
        if (dock.isOpen()) {
            dock.close();
            return;
        }
        web.requestFocus();
        dock.request();
        // A normal script element respects the site's Content Security Policy.
        web.evaluateJavascript("(function(){"
                + "function open(){if(window.eruda){eruda.init({autoScale:false});"
                + "var t=eruda.get();if(t && t.enableDock){t.enableDock();eruda.get('entryBtn').hide()}"
                + "eruda.show()}}"
                + "if(window.eruda){open();return}"
                + "if(document.getElementById('eruda-full-loader'))return;"
                + "var s=document.createElement('script');s.id='eruda-full-loader';"
                + "s.src='" + ASSETS + "eruda.full.js';s.onload=open;"
                + "s.onerror=function(){s.remove();alert('Trang này không cho phép tải Eruda.')};"
                + "document.head.appendChild(s)})()", null);
    }

    private void askLocation(String origin, GeolocationPermissions.Callback callback) {
        if (locationCallback != null || !origin.startsWith("https://")) {
            callback.invoke(origin, false, false);
            return;
        }
        locationOrigin = origin;
        locationCallback = callback;
        locationDialog = new AlertDialog.Builder(this)
            .setTitle("Chia sẻ vị trí gần đúng?")
            .setMessage(origin + "\nChỉ cho phép khi bạn tin tưởng trang này.")
            .setNegativeButton("Từ chối", (dialog, which) -> finishLocation(false))
            .setPositiveButton("Cho phép một lần", (dialog, which) -> {
                if (checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)
                        == PackageManager.PERMISSION_GRANTED) finishLocation(true);
                else requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION}, REQUEST_LOCATION);
            })
            .setOnCancelListener(dialog -> finishLocation(false))
            .show();
    }

    private void finishLocation(boolean allow) {
        GeolocationPermissions.Callback callback = locationCallback;
        locationCallback = null;
        if (locationDialog != null) locationDialog.dismiss();
        locationDialog = null;
        if (callback != null) callback.invoke(locationOrigin, allow, false);
    }

    @Override public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(request, permissions, results);
        if (request == REQUEST_LOCATION) finishLocation(results.length > 0
                && results[0] == PackageManager.PERMISSION_GRANTED);
    }

    // Android 8–12 still use the legacy Activity callback.
    @Override public void onBackPressed() {
        handleBack();
    }

    private void handleBack() {
        if (address.hasFocus()) {
            cancelSearch();
            return;
        }
        if (dock.isOpen()) {
            dock.close();
            return;
        }
        web.evaluateJavascript("!!(window.eruda && eruda._isInit && eruda.get()._isShow)", visible -> {
            if ("true".equals(visible)) web.evaluateJavascript("eruda.hide()", null);
            else if (web.canGoBack()) web.goBack();
            else finish();
        });
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        resolution.save(state);
        web.saveState(state);
    }

    @Override protected void onDestroy() {
        searchBar.dismiss();
        resolution.dismiss();
        finishLocation(false);
        dock.reset();
        web.destroy();
        super.onDestroy();
    }
}
