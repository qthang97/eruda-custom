package io.github.qthang97.eruda;

public class ViewportFitTest {
    public static void main(String[] args) {
        int count = 0;
        for (int[] size : new int[][]{{1920, 1080}, {1080, 1920}, {320, 568}, {2560, 240},
                {240, 2560}, {390, 844}, {412, 915}, {768, 1024}, {1366, 768}, {360, 800}}) {
            for (float density : new float[]{1, 1.25f, 2, 2.625f, 2.75f, 3, 3.5f, 4}) {
                for (int height : new int[]{240, 648, 900, 1800, 2040, 2400}) {
                    ViewportFit fit = new ViewportFit(size[0], size[1], 1152, height, density);
                    assert fit.pixelsWide > 0 && fit.pixelsWide <= 1152;
                    assert fit.pixelsHigh > 0 && fit.pixelsHigh <= height;
                    assert fit.scale > 0 && fit.scale <= 1;
                    float zoom = fit.scale;
                    assert ViewportFit.nextZoom(fit.scale, zoom, -1) == zoom;
                    for (int i = 0; i < 18 && zoom < 5; i++) {
                        float next = ViewportFit.nextZoom(fit.scale, zoom, 1);
                        assert next > zoom && next <= 5;
                        assert ViewportFit.nextZoom(fit.scale, next, 0) == fit.scale;
                        zoom = next;
                    }
                    assert zoom == 5;
                    for (int i = 0; i < 18 && zoom > fit.scale; i++) {
                        float next = ViewportFit.nextZoom(fit.scale, zoom, -1);
                        assert next < zoom && next >= fit.scale;
                        zoom = next;
                    }
                    assert zoom == fit.scale;
                    count++;
                }
            }
        }
        ViewportFit landscape = new ViewportFit(1920, 1080, 1152, 2040, 3);
        assert landscape.scale == .2f && landscape.pixelsWide == 1152 && landscape.pixelsHigh == 648;
        assert ViewportFit.nextZoom(.2f, .20001f, 1) == .25f;
        assert ViewportFit.nextZoom(.2f, .816f, -1) == .8f;
        assert ViewportFit.nextZoom(.2f, .816f, 0) == .2f;
        assert ViewportFit.nextZoom(.2f, 5f, 1) == 5f;
        System.out.println(count + " page bounds and zoom sequences passed");
    }
}
