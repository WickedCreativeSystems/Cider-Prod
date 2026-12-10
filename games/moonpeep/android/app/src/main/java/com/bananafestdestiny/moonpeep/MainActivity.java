package com.bananafestdestiny.moonpeep;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.webkit.WebViewAssetLoader;
import com.google.android.gms.games.PlayGames;

/** Moonpeep: the game's one HTML file, bundled in the app and shown full screen. */
public class MainActivity extends Activity {
    private static final int RC_LEADERBOARD = 9004;
    private static final String PRIVACY_URL = "https://games.bananafest-destiny.com/moonpeep/privacy";
    private WebView web;
    private boolean board;

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        board = MoonpeepApp.leaderboardOn(getApplication());
        // Served from an https address inside the app, so the game's saved best score and sound setting persist.
        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web = new WebView(this);
        web.setBackgroundColor(0xff0b0f24);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return loader.shouldInterceptRequest(r.getUrl());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; } // no leaving the game
        });
        web.addJavascriptInterface(new Host(), "MoonpeepHost");
        setContentView(web);
        web.loadUrl("https://appassets.androidplatform.net/assets/index.html");
    }

    /** What the game can call: window.MoonpeepHost.hasLeaderboard(), submitScore(n), showLeaderboard(), openPrivacy(). */
    private class Host {
        @JavascriptInterface public boolean hasLeaderboard() { return board; }
        @JavascriptInterface public void openPrivacy() {
            runOnUiThread(() -> {
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(PRIVACY_URL))); }
                catch (android.content.ActivityNotFoundException e) { /* no browser on the device */ }
            });
        }
        @JavascriptInterface public void submitScore(final int score) {
            if (!board || score <= 0) return;
            runOnUiThread(() -> PlayGames.getLeaderboardsClient(MainActivity.this)
                    .submitScore(getString(R.string.leaderboard_id), score));
        }
        @JavascriptInterface public void showLeaderboard() {
            if (!board) return;
            runOnUiThread(() -> {
                // Signs in first if the player is not signed in yet (v2 signs in automatically at start when it can).
                PlayGames.getGamesSignInClient(MainActivity.this).isAuthenticated().addOnCompleteListener(t -> {
                    boolean in = t.isSuccessful() && t.getResult().isAuthenticated();
                    if (in) open();
                    else PlayGames.getGamesSignInClient(MainActivity.this).signIn().addOnCompleteListener(t2 -> {
                        if (t2.isSuccessful() && t2.getResult().isAuthenticated()) open();
                    });
                });
            });
        }
        private void open() {
            PlayGames.getLeaderboardsClient(MainActivity.this).getLeaderboardIntent(getString(R.string.leaderboard_id))
                    .addOnSuccessListener(i -> startActivityForResult(i, RC_LEADERBOARD));
        }
    }

    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) {
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                WindowInsetsController c = getWindow().getInsetsController();
                if (c != null) {
                    c.hide(WindowInsets.Type.systemBars());
                    c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                }
            } else {
                getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
            }
        }
    }

    // The game pauses and goes quiet on its own when the page is hidden; these tell the page.
    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
