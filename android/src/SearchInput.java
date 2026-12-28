package io.github.qthang97.eruda;

import java.io.UnsupportedEncodingException;
import java.net.URLEncoder;
import java.util.List;
import java.util.regex.Pattern;

final class SearchInput {
    private static final Pattern SCHEME = Pattern.compile("^[a-zA-Z][a-zA-Z0-9+.-]*:");
    private static final Pattern HOST = Pattern.compile(
            "(?i)^(?:localhost|\\[[0-9a-f:]+\\]|(?:[\\p{L}\\p{N}_-]+\\.)+[\\p{L}\\p{N}-]+)(?::[0-9]+)?(?:[/?#].*)?$");

    enum Kind { ADDRESS, SEARCH, INVALID }

    static Kind classify(String text) {
        if (text.regionMatches(true, 0, "https://", 0, 8) || text.startsWith("//")
                || HOST.matcher(text).matches()) return Kind.ADDRESS;
        // Keep malformed URLs and unsupported schemes out of Google and local history.
        if (text.contains("://") || (text.contains("@") && !text.contains(" "))) return Kind.INVALID;
        if (SCHEME.matcher(text).find() && !text.matches("(?i)^(site|filetype|inurl|intitle|related):.*")) {
            return Kind.INVALID;
        }
        return Kind.SEARCH;
    }

    static String googleUrl(String query) {
        try {
            return "https://www.google.com/search?q=" + URLEncoder.encode(query, "UTF-8");
        } catch (UnsupportedEncodingException impossible) {
            throw new AssertionError(impossible);
        }
    }

    static void remember(List<String> entries, String query) {
        entries.removeIf(query::equalsIgnoreCase);
        entries.add(0, query);
        while (entries.size() > 50) entries.remove(entries.size() - 1);
    }
}
