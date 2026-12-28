package io.github.qthang97.eruda;

import java.util.ArrayList;
import java.util.List;

public class SavedPagesTest {
    public static void main(String[] args) {
        List<String> visits = new ArrayList<>();
        List<String> favorites = new ArrayList<>();
        String first = "https://example.org/Shop?q=%C4%91%E1%BB%8F&size=1#rings";
        String second = "https://example.org/shop?q=blue";
        for (String url : new String[]{null, "", "about:blank", "https://", "http://example.org",
                "https://appassets.androidplatform.net/index.html", "https://user:pass@example.org/",
                "file:///tmp/example", "javascript:alert(0)", "data:text/html,hello"}) {
            assert !SavedPages.visit(visits, url);
            SavedPages.toggle(favorites, url);
        }
        assert visits.isEmpty() && favorites.isEmpty();
        assert SavedPages.visit(visits, first);
        assert !SavedPages.visit(visits, first);
        assert SavedPages.visit(visits, second);
        assert SavedPages.visit(visits, first);
        assert visits.size() == 2 && first.equals(visits.get(0));
        SavedPages.toggle(favorites, first);
        for (int i = 0; i < 250; i++) assert SavedPages.visit(visits, "https://example.org/" + i);
        assert visits.size() == 200 && visits.get(0).endsWith("/249") && visits.get(199).endsWith("/50");
        assert !visits.contains(first) && favorites.contains(first);
        visits.clear();
        assert favorites.size() == 1 && favorites.get(0).equals(first);
        SavedPages.visit(visits, first);
        SavedPages.toggle(favorites, first);
        assert favorites.isEmpty() && visits.get(0).equals(first);
        System.out.println("PASS: URL filtering, recency, deduplication, retention, independent bookmarks");
    }
}
