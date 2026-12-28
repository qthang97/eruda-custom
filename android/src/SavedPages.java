package io.github.qthang97.eruda;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.List;

final class SavedPages {
    static final int MAX_VISITS = 200;

    static boolean allowed(String url) {
        if (url == null) return false;
        try {
            URI uri = new URI(url);
            String host = uri.getHost();
            return "https".equalsIgnoreCase(uri.getScheme()) && host != null
                    && !"appassets.androidplatform.net".equalsIgnoreCase(host)
                    && uri.getRawUserInfo() == null;
        } catch (URISyntaxException invalid) {
            return false;
        }
    }

    static boolean visit(List<String> visits, String url) {
        if (!allowed(url) || (!visits.isEmpty() && url.equals(visits.get(0)))) return false;
        visits.remove(url);
        visits.add(0, url);
        while (visits.size() > MAX_VISITS) visits.remove(visits.size() - 1);
        return true;
    }

    static void toggle(List<String> favorites, String url) {
        if (allowed(url) && !favorites.remove(url)) favorites.add(0, url);
    }
}
