package io.github.qthang97.eruda;

/** Physical bounds for the compositor and a separate CSS viewport for the document. */
final class ViewportFit {
    final int pixelsWide, pixelsHigh;
    final float scale;

    ViewportFit(int w, int h, int availableW, int availableH, float density) {
        float limit = Math.min(1f, Math.min(availableW / density / w, availableH / density / h));
        // Prefer integral dp bounds with exactly the requested aspect ratio (e.g. 9:16).
        int a = w, b = h;
        while (b != 0) {
            int remainder = a % b;
            a = b;
            b = remainder;
        }
        float exact = (float) Math.floor(limit * a) / a;
        scale = exact >= limit * 0.975f ? exact : limit;
        pixelsWide = Math.min(availableW, Math.max(1, Math.round(w * scale * density)));
        pixelsHigh = Math.min(availableH, Math.max(1, Math.round(h * scale * density)));
    }

    private static final float[] STOPS = {
        .1f, .125f, .15f, .2f, .25f, 1f/3, .5f, 2f/3, .8f, 1f, 1.25f, 1.5f, 2f, 3f, 4f, 5f
    };

    // Allow a small rounding error after a pinch or a compositor zoom animation.
    static float nextZoom(float fit, float current, int direction) {
        if (direction > 0) {
            for (float step : STOPS) if (step > current * 1.01f && step > fit) return step;
            return 5f;
        }
        if (direction < 0) {
            for (int i = STOPS.length - 1; i >= 0; i--) {
                if (STOPS[i] < current * .99f) return Math.max(fit, STOPS[i]);
            }
        }
        return fit;
    }

    static String script(int w, int h, float scale) {
        return script(w, h, scale, scale);
    }

    static String script(int w, int h, float scale, float initial) {
        String value = w == 0 ? "" : "width=" + w + ",height=" + h + ",initial-scale=" + initial
                + ",minimum-scale=" + scale + ",maximum-scale=5,user-scalable=yes";
        // Leave the site's own viewport intact. Removing a meta alone does not
        // reset Chromium's current zoom, so explicitly restore the previous value.
        return "(function(value){var head=document.head;if(!head)return;"
                + "var m=head.querySelector('meta[data-eruda-viewport]');"
                + "if(!value){if(!m)return;"
                + "var prev=head.querySelectorAll('meta[name=viewport i]:not([data-eruda-viewport])');"
                + "m.content=prev.length?prev[prev.length-1].content:'width=device-width,initial-scale=1';"
                + "m.remove();return;}"
                + "if(!m){m=document.createElement('meta');m.name='viewport';"
                + "m.setAttribute('data-eruda-viewport','');m.content=value;head.appendChild(m)}"
                + "else if(m.content!==value)m.content=value;"
                + "})('" + value + "')";
    }
}
