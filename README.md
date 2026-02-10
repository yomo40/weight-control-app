# Weight Control App

Clean upload workspace for GitHub.

## Structure
- `src/`: React source code
- `android/`: Capacitor Android project
- `src-tauri/`: Tauri desktop project
- `build_android.bat`: Android build entry
- `build_windows.bat`: Windows build entry

## Build

### Android APK
```bat
build_android.bat
```

Requirements:
- JDK 17+
- Android SDK
- Node.js + npm

### Windows installer
```bat
build_windows.bat
```

Requirements:
- Rust toolchain (`rustup`)
- Node.js + npm

## Notes
- Build outputs and caches are excluded by `.gitignore`.
- `android/local.properties` is generated automatically by `build_android.bat`.
