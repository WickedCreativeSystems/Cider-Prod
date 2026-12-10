package com.bananafestdestiny.moonpeep;

import android.app.Application;
import com.google.android.gms.games.PlayGamesSdk;

public class MoonpeepApp extends Application {
    /** True when the Play Games project ID and the leaderboard ID are both filled in strings.xml. */
    public static boolean leaderboardOn(Application a) {
        return !a.getString(R.string.game_services_project_id).isEmpty() && !a.getString(R.string.leaderboard_id).isEmpty();
    }

    @Override public void onCreate() {
        super.onCreate();
        if (leaderboardOn(this)) PlayGamesSdk.initialize(this);
    }
}
