package com.liuren.apk;

import android.app.Activity;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {
    private WebView web;
    private SharedPreferences pref;
    private final ExecutorService pool = Executors.newFixedThreadPool(2);

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        pref = getSharedPreferences("liuren", MODE_PRIVATE);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE); // 禁用缓存，确保每次加载最新 assets
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setTextZoom(100);
        web.setBackgroundColor(0x12151c);
        web.addJavascriptInterface(new JsBridge(), "LiurenBridge");
        web.loadUrl("file:///android_asset/index.html");
        setContentView(web);
    }

    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }

    public class JsBridge {
        @JavascriptInterface
        public String getPref(String key) { return pref.getString(key, ""); }

        @JavascriptInterface
        public void setPref(String key, String val) { pref.edit().putString(key, val).commit(); }

        @JavascriptInterface
        public void request(String payloadJson, final String cbName) {
            pool.execute(() -> {
                String result = "";
                boolean ok = false;
                try {
                    JSONObject p = new JSONObject(payloadJson);
                    String urlStr = p.getString("url");
                    String key = p.getString("key");
                    JSONObject body = p.getJSONObject("body");
                    HttpURLConnection conn = (HttpURLConnection) new URL(urlStr).openConnection();
                    conn.setRequestMethod("POST");
                    conn.setConnectTimeout(20000);
                    conn.setReadTimeout(180000);
                    conn.setDoOutput(true);
                    conn.setRequestProperty("Content-Type", "application/json");
                    conn.setRequestProperty("Authorization", "Bearer " + key);
                    conn.setRequestProperty("Accept", "application/json");
                    byte[] out = body.toString().getBytes(StandardCharsets.UTF_8);
                    try (OutputStream os = conn.getOutputStream()) { os.write(out); }
                    int code = conn.getResponseCode();
                    java.io.InputStream is = code >= 200 && code < 300 ? conn.getInputStream() : conn.getErrorStream();
                    StringBuilder sb = new StringBuilder();
                    try (BufferedReader br = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8))) {
                        String line; while ((line = br.readLine()) != null) sb.append(line);
                    }
                    String resp = sb.toString();
                    if (code >= 200 && code < 300) {
                        JSONObject j = new JSONObject(resp);
                        if (j.has("error")) {
                            result = j.getJSONObject("error").optString("message", resp);
                        } else {
                            JSONObject msg = j.getJSONArray("choices").getJSONObject(0).getJSONObject("message");
                            result = msg.optString("content", "");
                            if (result.isEmpty() && msg.has("reasoning_content")) {
                                result = "[思考]\n" + msg.optString("reasoning_content") + "\n\n[结论]\n" + msg.optString("content", "");
                            }
                        }
                        ok = true;
                    } else {
                        try {
                            JSONObject j = new JSONObject(resp);
                            result = "HTTP " + code + ": " + j.getJSONObject("error").optString("message", resp);
                        } catch (Exception e2) { result = "HTTP " + code + ": " + resp; }
                    }
                    conn.disconnect();
                } catch (Exception e) {
                    result = "请求异常: " + e.getMessage();
                }
                final String r = result.replace("\\", "\\\\").replace("'", "\\'").replace("\n", "\\n").replace("\r", "");
                final String okv = ok ? "true" : "false";
                web.post(() -> web.evaluateJavascript("javascript:" + cbName + "(" + okv + ",'" + r + "')", null));
            });
        }
    }
}
