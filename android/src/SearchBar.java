package io.github.qthang97.eruda;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.SharedPreferences;
import android.view.View;
import android.view.inputmethod.InputMethodManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONException;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.function.Consumer;
import java.util.function.Supplier;

final class SearchBar {
    private enum Section {
        QUERIES("queries", "Lịch sử tìm kiếm", "Chưa có tìm kiếm nào"),
        VISITS("visits", "Trang đã xem", "Chưa có trang nào trong lịch sử"),
        FAVORITES("favorites", "Trang yêu thích", "Chạm ☆ khi mở trang web để lưu vào Yêu thích");

        final String key, title, empty;

        Section(String key, String title, String empty) {
            this.key = key;
            this.title = title;
            this.empty = empty;
        }
    }

    private final Activity activity;
    private final SharedPreferences preferences;
    private final Consumer<String> navigate;
    private final Supplier<String> currentUrl;
    private final Button star;
    private final EnumMap<Section, List<String>> lists = new EnumMap<>(Section.class);
    private AlertDialog dialog;

    SearchBar(Activity activity, EditText address, Supplier<String> currentUrl,
              Consumer<String> navigate, Runnable cancel) {
        this.activity = activity;
        this.currentUrl = currentUrl;
        this.navigate = navigate;
        // Preserve the r6 preference file and the original queries key.
        preferences = activity.getSharedPreferences("search", Activity.MODE_PRIVATE);
        for (Section section : Section.values()) lists.put(section, read(section));

        star = activity.findViewById(R.id.star);
        star.setOnClickListener(v -> toggleFavorite());
        activity.findViewById(R.id.history).setOnClickListener(v -> show(Section.QUERIES));
        activity.findViewById(R.id.visits).setOnClickListener(v -> show(Section.VISITS));
        activity.findViewById(R.id.favorites).setOnClickListener(v -> show(Section.FAVORITES));
        activity.findViewById(R.id.cancel_search).setOnClickListener(v -> cancel.run());
        address.setOnFocusChangeListener((v, focused) -> {
            for (int id : new int[]{R.id.simulate, R.id.mouse, R.id.tools}) {
                activity.findViewById(id).setVisibility(focused ? View.GONE : View.VISIBLE);
            }
            for (int id : new int[]{R.id.library, R.id.cancel_search, R.id.star}) {
                activity.findViewById(id).setVisibility(focused ? View.VISIBLE : View.GONE);
            }
            if (focused) updateStar(currentUrl.get());
            address.setHint(focused ? "Google hoặc địa chỉ" : "Tìm kiếm");
        });
    }

    private List<String> read(Section section) {
        List<String> entries = new ArrayList<>();
        try {
            JSONArray saved = new JSONArray(preferences.getString(section.key, "[]"));
            for (int i = 0; i < saved.length(); i++) {
                String text = saved.getString(i);
                if (section == Section.QUERIES || SavedPages.allowed(text)) entries.add(text);
            }
        } catch (JSONException invalid) {
            entries.clear();
        }
        return entries;
    }

    private void save(Section section) {
        preferences.edit().putString(section.key, new JSONArray(lists.get(section)).toString()).apply();
    }

    void search(String query) {
        SearchInput.remember(lists.get(Section.QUERIES), query);
        save(Section.QUERIES);
        navigate.accept(SearchInput.googleUrl(query));
    }

    void visited(String url) {
        if (SavedPages.visit(lists.get(Section.VISITS), url)) save(Section.VISITS);
        updateStar(url);
    }

    private void updateStar(String url) {
        boolean marked = lists.get(Section.FAVORITES).contains(url);
        star.setEnabled(SavedPages.allowed(url));
        star.setAlpha(star.isEnabled() ? 1f : 0.35f);
        star.setText(marked ? "★" : "☆");
        String action = marked ? "Bỏ đánh dấu trang đang mở" : "Đánh dấu trang đang mở";
        star.setContentDescription(action);
        star.setTooltipText(action);
    }

    private void toggleFavorite() {
        // Use the displayed document, never the unsubmitted text in the address field.
        String url = currentUrl.get();
        if (!SavedPages.allowed(url)) return;
        List<String> favorites = lists.get(Section.FAVORITES);
        SavedPages.toggle(favorites, url);
        save(Section.FAVORITES);
        updateStar(url);
        Toast.makeText(activity, favorites.contains(url) ? "Đã lưu vào Yêu thích" : "Đã bỏ đánh dấu",
                Toast.LENGTH_SHORT).show();
    }

    private void show(Section section) {
        activity.getSystemService(InputMethodManager.class).hideSoftInputFromWindow(star.getWindowToken(), 0);
        List<String> list = lists.get(section);
        if (list.isEmpty()) {
            Toast.makeText(activity, section.empty, Toast.LENGTH_SHORT).show();
            return;
        }
        // A page may finish navigating while the dialog is open.
        String[] entries = list.toArray(new String[0]);
        dialog = new AlertDialog.Builder(activity)
                .setTitle(section.title + " (" + entries.length + ")")
                .setItems(entries, (d, i) -> {
                    if (section == Section.QUERIES) search(entries[i]);
                    else navigate.accept(entries[i]);
                })
                .setNeutralButton("Xóa tất cả", (d, i) -> confirmDelete(section, null))
                .setNegativeButton("Đóng", null).show();
        dialog.getListView().setOnItemLongClickListener((parent, v, index, id) -> {
            dialog.dismiss();
            confirmDelete(section, entries[index]);
            return true;
        });
    }

    private void confirmDelete(Section section, String entry) {
        dialog = new AlertDialog.Builder(activity)
                .setTitle(entry == null ? "Xóa tất cả trong “" + section.title + "”?" : "Xóa mục này?")
                .setMessage(entry == null ? "Các danh sách khác vẫn được giữ lại." : entry)
                .setNegativeButton("Hủy", (d, i) -> show(section))
                .setPositiveButton("Xóa", (d, i) -> {
                    List<String> list = lists.get(section);
                    if (entry == null) list.clear();
                    else list.remove(entry);
                    save(section);
                    if (section == Section.FAVORITES) updateStar(currentUrl.get());
                    if (!list.isEmpty()) show(section);
                }).show();
    }

    void dismiss() {
        if (dialog != null) dialog.dismiss();
    }
}
