plugins {
    id("com.android.application")
}

val buildNumber = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()

android {
    namespace = "io.gangfight.game"
    compileSdk = 35

    defaultConfig {
        applicationId = "io.gangfight.game"
        minSdk = 26
        targetSdk = 35
        versionCode = buildNumber
        versionName = "1.$buildNumber"
    }

    // Fixed hobby key so each new build installs over the last one.
    signingConfigs {
        create("hobby") {
            storeFile = file("hobby.keystore")
            storePassword = "android"
            keyAlias = "gangfight"
            keyPassword = "android"
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("hobby")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}
