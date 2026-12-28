package io.github.qthang97.eruda;

import java.net.URLDecoder;
import java.util.ArrayList;

import static io.github.qthang97.eruda.SearchInput.Kind.*;

public class SearchInputTest {
    public static void main(String[] args) throws Exception {
        for (String term : new String[]{"điện thoại", "CSS", "a+b & c#?", "site:example.com abc", "cà phê ☕"}) {
            assert SearchInput.classify(term) == SEARCH;
            String url = SearchInput.googleUrl(term);
            assert url.startsWith("https://www.google.com/search?q=");
            assert URLDecoder.decode(url.substring(url.indexOf('=') + 1), "UTF-8").equals(term);
        }
        for (String url : new String[]{"https://example.com", "github.com/path?q=abc",
                "localhost:8080", "192.168.1.1", "vídụ.vn", "//example.com", "example.com:8443/a"}) {
            assert SearchInput.classify(url) == ADDRESS : url;
        }
        for (String text : new String[]{"http://example.com", "file:///a", "javascript:alert(1)",
                "mailto:test@example.com", "user:secret@example.com"}) {
            assert SearchInput.classify(text) == INVALID : text;
        }
        ArrayList<String> entries = new ArrayList<>();
        for (int i = 0; i < 60; i++) SearchInput.remember(entries, "query " + i);
        assert entries.size() == 50 && entries.get(49).equals("query 10");
        SearchInput.remember(entries, "QUERY 42");
        assert entries.get(0).equals("QUERY 42") && !entries.contains("query 42");
        assert entries.get(1).equals("query 59") && entries.size() == 50;
        System.out.println("PASS: URL routing, Google encoding, deduplication and history limits");
    }
}
