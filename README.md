# MAUSAM – Weather Forecast App

A small Android weather app made with React Native and Expo. It shows current weather,
lets you search any city, shows humidity, wind and feels-like temperature, and gives a
3-day forecast. Data comes from Open-Meteo, so there's no API key and no backend.

## Get the APK, option 1: GitHub (browser only)

1. Create a new public repository on GitHub.
2. Upload everything inside this folder to the `main` branch. Don't upload `node_modules`.
3. Make sure `.github/workflows/build-apk.yml` is there. Hidden folders are easy to miss;
   if it is, use "Add file > Create new file", type that path and paste the contents.
4. Open the Actions tab and wait for "Build MAUSAM APK" to turn green.
5. Open Releases and download `MAUSAM.apk`.

## Get the APK, option 2: Expo EAS (your computer, Node 22.13 or newer)

    npm install
    npx expo-doctor
    npm install -g eas-cli
    eas login
    eas init
    eas build -p android --profile preview

When it finishes, EAS prints a link to the APK. Download it and rename it to `MAUSAM.apk`.

## Install on your phone

1. Download `MAUSAM.apk` on the phone.
2. Tap it. If Android blocks it, allow "Install unknown apps" for your browser or file manager.
3. Tap Install, then open MAUSAM. Internet is needed.

The GitHub build is signed with the standard debug key. That's fine for a college demo,
but not for the Play Store.

## Run while developing

    npm install
    npx expo start
