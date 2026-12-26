plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "it.numerone"
    compileSdk = 37

    defaultConfig {
        applicationId = "it.numerone"
        minSdk = 26
        targetSdk = 37
        versionCode = 3
        versionName = "1.1.1"
    }

    // The key and its password live outside the repo, in ~/.gradle/gradle.properties; without them the release APK is unsigned.
    providers.gradleProperty("NUMERONE_KEYSTORE").orNull?.let { keystore ->
        val release = signingConfigs.create("release") {
            storeFile = file(keystore)
            storePassword = providers.gradleProperty("NUMERONE_KEYSTORE_PASSWORD").get()
            keyAlias = "numerone"
            keyPassword = storePassword
        }
        buildTypes.getByName("release") { signingConfig = release }
    }

    buildFeatures { compose = true }
}

dependencies {
    implementation(platform("androidx.compose:compose-bom:2026.09.00"))
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended:1.7.8")
    implementation("androidx.activity:activity-compose:1.13.0")
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303") // android.jar only has stubs of it in unit tests
}
