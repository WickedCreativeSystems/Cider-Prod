import java.util.Properties

plugins { id("com.android.application") }

// Signing: keystore.properties (not in git) points at the upload key. Without it, release builds are unsigned.
val ks = Properties().apply { rootProject.file("keystore.properties").takeIf { it.exists() }?.inputStream()?.use { load(it) } }

android {
    namespace = "com.bananafestdestiny.moonpeep"
    compileSdk = 36
    defaultConfig {
        applicationId = "com.bananafestdestiny.moonpeep"
        minSdk = 24
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"
    }
    signingConfigs {
        if (ks.isNotEmpty()) create("upload") {
            storeFile = rootProject.file(ks.getProperty("storeFile"))
            storePassword = ks.getProperty("storePassword")
            keyAlias = ks.getProperty("keyAlias")
            keyPassword = ks.getProperty("keyPassword")
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = false
            if (ks.isNotEmpty()) signingConfig = signingConfigs.getByName("upload")
        }
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
}

// The game itself is the one shared file, copied in at build time.
val copyGame by tasks.registering(Copy::class) {
    from(rootProject.file("../index.html")); into(layout.projectDirectory.dir("src/main/assets"))
}
tasks.named("preBuild") { dependsOn(copyGame) }

dependencies {
    implementation("androidx.webkit:webkit:1.18.0")
    implementation("com.google.android.gms:play-services-games-v2:22.1.0")
}
