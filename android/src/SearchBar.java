package io.github.qthang97.eruda;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.SharedPreferences;
import android.view.View;
import android.view.inputmethod.InputMethodManager;
import android.widget.EditText;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONException;

import java.util.ArrayList;
import java.util.function.Consumer;

final class SearchBar {
    private final Activity activity;
    private final EditText address;
    private final SharedPreferences preferences;
    private final Consumer<String> navigate;
    private final Runnable cancel;
    private final ArrayList<String> history = new ArrayList<>();
    private AlertDialog dialog;

    SearchBar(Activity activity, EditText address, Consumer<String> navigate, Runnable cancel) {
        this.activity = activity;
        this.address = address;
        this.navigate = navigate;
        this.cancel = cancel;
        preferences = activity.getSharedPreferences("search", Activity.MODE_PRIVATE);
        try {
            JSONArray saved = new JSONArray(preferences.getString("queries", "[]"));
            for (int i = 0; i < saved.length(); i++) history.add(saved.getString(i));
        } catch (JSONException invalid) {
            history.clear();
        }
        activity.findViewById(R.id.history).setOnClickListener(v -> showHistory());
        activity.findViewById(R.id.cancel_search).setOnClickListener(v -> cancel.run());
        address.setOnFocusChangeListener((v, focused) -> {
            for (int id : new int[]{R.id.simulate, R.id.mouse, R.id.tools}) {
                activity.findViewById(id).setVisibility(focused ? View.GONE : View.VISIBLE);
            }
            for (int id : new int[]{R.id.history, R.id.cancel_search}) {
                activity.findViewById(id).setVisibility(focused ? View.VISIBLE : View.GONE);
            }
            address.setHint(focused ? "Google hoặc địa chỉ" : "Tìm kiếm");
        });
    }

    void search(String query) {
        SearchInput.remember(history, query);
        save();
        navigate.accept(SearchInput.googleUrl(query));
    }

    private void save() {
        preferences.edit().putString("queries", new JSONArray(history).toString()).apply();
    }

    private void showHistory() {
        activity.getSystemService(InputMethodManager.class).hideSoftInputFromWindow(address.getWindowToken(), 0);
        if (history.isEmpty()) {
            Toast.makeText(activity, "Chưa có tìm kiếm nào", Toast.LENGTH_SHORT).show();
            return;
        }
        String[] entries = history.toArray(new String[0]);
        dialog = new AlertDialog.Builder(activity)
                .setTitle("Lịch sử tìm kiếm")
                .setItems(entries, (d, i) -> search(entries[i]))
                .setNeutralButton("Xóa tất cả", (d, i) -> confirmDelete(null))
                .setNegativeButton("Đóng", null).show();
        dialog.getListView().setOnItemLongClickListener((parent, v, index, id) -> {
            dialog.dismiss();
            confirmDelete(entries[index]);
            return true;
        });
    }

    private void confirmDelete(String entry) {
        dialog = new AlertDialog.Builder(activity)
                .setTitle(entry == null ? "Xóa toàn bộ lịch sử tìm kiếm?" : "Xóa từ khóa này?")
                .setMessage(entry == null ? "Chỉ xóa danh sách tìm kiếm trong Eruda trên máy này." : entry)
                .setNegativeButton("Hủy", (d, i) -> showHistory())
                .setPositiveButton("Xóa", (d, i) -> {
                    if (entry == null) history.clear();
                    else history.remove(entry);
                    save();
                    if (history.isEmpty()) cancel.run();
                    else showHistory();
                }).show();
    }

    void dismiss() {
        if (dialog != null) dialog.dismiss();
    }
}
