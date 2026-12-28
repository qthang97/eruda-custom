package io.github.qthang97.eruda;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.os.SystemClock;
import android.util.AttributeSet;
import android.view.InputDevice;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.webkit.WebView;
import android.widget.ImageButton;
import android.widget.Toast;

/** A relative trackpad in the same physical coordinate space as the WebView. */
public final class MousePad extends View {
    private final Drawable cursor;
    private final int slop;
    private final float wheelUnit;
    private WebView web;
    private float x, y, lastX, lastY;
    private boolean moving, scrolling;

    public MousePad(Context context, AttributeSet attrs) {
        super(context, attrs);
        cursor = context.getDrawable(R.drawable.ic_cursor);
        cursor.setBounds(0, 0, cursor.getIntrinsicWidth(), cursor.getIntrinsicHeight());
        ViewConfiguration config = ViewConfiguration.get(context);
        slop = config.getScaledTouchSlop();
        wheelUnit = Math.max(1, config.getScaledVerticalScrollFactor());
        setClickable(true);
    }

    void bind(WebView target, ImageButton toggle) {
        web = target;
        toggle.setOnClickListener(v -> {
            boolean enable = getVisibility() != VISIBLE;
            if (!enable) mouse(MotionEvent.ACTION_HOVER_EXIT, 0);
            setVisibility(enable ? VISIBLE : GONE);
            toggle.setSelected(enable);
            toggle.setBackgroundColor(enable ? 0xff11695f : 0x00000000);
            toggle.setColorFilter(enable ? 0xffffffff : 0xff11695f);
            toggle.setContentDescription(enable ? "Tắt giả lập chuột" : "Bật giả lập chuột");
            if (enable) {
                Toast.makeText(getContext(), "Vuốt để di chuột · Chạm để nhấp · Cuộn bằng hai ngón",
                        Toast.LENGTH_LONG).show();
                post(() -> {
                    if (isShown()) mouse(MotionEvent.ACTION_HOVER_MOVE, 0);
                });
            }
        });
    }

    @Override protected void onSizeChanged(int w, int h, int oldW, int oldH) {
        x = oldW > 0 ? x * w / oldW : w / 2f;
        y = oldH > 0 ? y * h / oldH : h / 2f;
    }

    @Override protected void onDraw(Canvas canvas) {
        float inset = 2 * getResources().getDisplayMetrics().density;
        canvas.save();
        canvas.translate(x - inset, y - inset);
        cursor.draw(canvas);
        canvas.restore();
    }

    private static float centerY(MotionEvent e) {
        return (e.getY(0) + e.getY(1)) / 2;
    }

    @Override public boolean onTouchEvent(MotionEvent e) {
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_DOWN:
                lastX = e.getX();
                lastY = e.getY();
                moving = scrolling = false;
                break;
            case MotionEvent.ACTION_POINTER_DOWN:
                scrolling = true;
                lastY = centerY(e);
                break;
            case MotionEvent.ACTION_MOVE:
                if (scrolling) {
                    if (e.getPointerCount() >= 2) {
                        float nextY = centerY(e);
                        mouse(MotionEvent.ACTION_SCROLL, (nextY - lastY) / wheelUnit);
                        lastY = nextY;
                    }
                    break;
                }
                float dx = e.getX() - lastX, dy = e.getY() - lastY;
                if (!moving && dx * dx + dy * dy < slop * slop) break;
                moving = true;
                x = Math.max(0, Math.min(getWidth() - 1, x + dx));
                y = Math.max(0, Math.min(getHeight() - 1, y + dy));
                lastX = e.getX();
                lastY = e.getY();
                invalidate();
                mouse(MotionEvent.ACTION_HOVER_MOVE, 0);
                break;
            case MotionEvent.ACTION_UP:
                if (!moving && !scrolling) performClick();
                break;
            case MotionEvent.ACTION_CANCEL:
                moving = scrolling = false;
                break;
        }
        return true;
    }

    @Override public boolean performClick() {
        super.performClick();
        web.requestFocus();
        // A local tap at the hotspot also activates links, form controls and frames
        // on WebView versions that ignore mouse DOWN/UP without a hardware button.
        long time = SystemClock.uptimeMillis();
        tap(time, MotionEvent.ACTION_DOWN);
        tap(time, MotionEvent.ACTION_UP);
        return true;
    }

    private void tap(long time, int action) {
        MotionEvent event = MotionEvent.obtain(time, SystemClock.uptimeMillis(), action, x, y, 0);
        event.setSource(InputDevice.SOURCE_TOUCHSCREEN);
        try {
            web.dispatchTouchEvent(event);
        } finally {
            event.recycle();
        }
    }

    private void mouse(int action, float scroll) {
        MotionEvent.PointerProperties pointer = new MotionEvent.PointerProperties();
        pointer.id = 0;
        pointer.toolType = MotionEvent.TOOL_TYPE_MOUSE;
        MotionEvent.PointerCoords coords = new MotionEvent.PointerCoords();
        coords.x = x;
        coords.y = y;
        coords.setAxisValue(MotionEvent.AXIS_VSCROLL, scroll);
        long now = SystemClock.uptimeMillis();
        MotionEvent event = MotionEvent.obtain(now, now, action, 1,
                new MotionEvent.PointerProperties[]{pointer}, new MotionEvent.PointerCoords[]{coords},
                0, 0, 1, 1, 0, 0, InputDevice.SOURCE_MOUSE, 0);
        try {
            web.dispatchGenericMotionEvent(event);
        } finally {
            event.recycle();
        }
    }
}
