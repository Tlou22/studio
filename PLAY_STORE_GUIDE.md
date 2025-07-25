
# Guide: Publishing TaxiWav to the Google Play Store

This guide outlines the process of taking this Next.js web application and packaging it for submission to the Google Play Store.

## Core Concept: Web App Wrappers

You cannot directly upload a web application's code (HTML, CSS, JavaScript) to the Google Play Store. The store accepts native application packages (AAB or APK files).

To solve this, we use a tool called **Capacitor**. Capacitor wraps our web app in a native Android "shell". This shell is essentially a dedicated, full-screen web browser (a `WebView`) that loads and displays our application, making it look and feel like a native app.

---

## Step 1: Prepare the Next.js App for Export

Our Next.js app needs to be exported as a static site, which Capacitor can then use.

1.  **Modify `next.config.js`**: Add the line `output: 'export'` to your `next.config.js` file.

    ```js
    /** @type {import('next').NextConfig} */
    const nextConfig = {
      output: 'export', // Add this line
      // ... other configurations
    };
    module.exports = nextConfig;
    ```

2.  **Build the Static App**: Run the build command in your terminal. This will create a static version of the app in a folder named `out`.

    ```bash
    npm run build
    ```

## Step 2: Add Capacitor to the Project

1.  **Install Capacitor CLI and Core**: Run the following command in your terminal.

    ```bash
    npm install @capacitor/core @capacitor/cli
    ```

2.  **Install Capacitor Android Platform**:
    ```bash
    npm install @capacitor/android
    ```

## Step 3: Initialize Capacitor

This command configures your project for Capacitor. It will ask for an "App Name" and a "Package ID".

*   **App Name**: `TaxiWav`
*   **Package ID**: `com.taxiwav.app` (This is a standard reverse-domain style name)

Run this command:
```bash
npx cap init TaxiWav com.taxiwav.app --web-dir "out"
```
The `--web-dir "out"` part is crucial—it tells Capacitor where our static Next.js app is located.

## Step 4: Add the Native Android Platform

This command creates the actual Android project in a new `android` directory.

```bash
npx cap add android
```

## Step 5: Handling Permissions

**This is a critical step.** For features like location, microphone, and vibration to work in the native app, you must declare them in the Android configuration. Capacitor helps manage this.

When your web code calls a browser API (like `navigator.geolocation` or `navigator.mediaDevices.getUserMedia`), Capacitor's webview needs to have permission from the Android OS.

The best practice is to use Capacitor's official plugins, which handle the permissions automatically.

1.  **Install Required Plugins**: For our app, we need plugins for Geolocation, Microphone (via the Voice Recorder plugin), and Haptics (vibration).

    ```bash
    # For Location
    npm install @capacitor/geolocation

    # For Microphone (This is a community plugin, as Capacitor has no official voice recorder)
    # The web implementation should still work, but for robust permissions, a native plugin is best.
    # We will rely on the webview's default permission prompt for the mic for now.

    # For Vibration/Haptics
    npm install @capacitor/haptics
    ```

2.  **Sync Your Project**: After installing plugins, you must sync your project. This command reads the plugins you've installed and automatically adds the necessary permissions (like `ACCESS_FINE_LOCATION`, `RECORD_AUDIO`, `VIBRATE`) to the `AndroidManifest.xml` file inside your `android` project.

    ```bash
    npx cap sync android
    ```

    By doing this, Capacitor ensures that when your app is installed from the Play Store, it will correctly ask the user for Location, Microphone, and other required permissions.

## Step 6: Sync Your Web App with the Android Shell

If you ever make changes to your Next.js app, you'll need to rebuild and sync it.

```bash
# 1. Rebuild the web app
npm run build

# 2. Sync the changes with the Android project
npx cap sync android
```

## Step 7: Open the Project in Android Studio

This command will automatically open the native Android project in Android Studio (if it's installed).

```bash
npx cap open android
```

## Step 8: Build the Signed App Bundle (AAB) in Android Studio

Inside Android Studio, you will perform the final steps:

1.  **Set the App Icon**: Replace the default placeholder icons in `android/app/src/main/res/mipmap-*` with your app's logo.
2.  **Generate a Signed Bundle**: This is the most critical step for publishing. You will need to create a "keystore" file, which is a secure key that proves you are the owner of the app.
    *   In the Android Studio menu, go to **Build > Generate Signed Bundle / APK...**.
    *   Select **Android App Bundle (AAB)** and click Next.
    *   If you don't have a keystore, click **Create new...** and follow the prompts to create one. **SAVE THIS FILE AND REMEMBER THE PASSWORDS! You will need it for every future update.**
    *   Once you have a keystore, select it, enter the passwords, and follow the wizard to build the signed `release` version of your app.

## Step 9: Publish to the Google Play Store

1.  **Go to the Google Play Console**: [https://play.google.com/console/](https://play.google.com/console/)
2.  **Create a New App**: Fill out the required store listing details (app name, descriptions, screenshots, privacy policy, etc.).
3.  **Upload Your App Bundle**: In the "Production" or "Testing" track, upload the `.aab` file you generated from Android Studio.
4.  **Submit**: Follow the final steps to roll out your app to the Play Store.

This process turns your web project into a store-ready application.
