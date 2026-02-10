@echo off
setlocal EnableExtensions EnableDelayedExpansion
cd /d "%~dp0"

echo ==========================================
echo Weight Control App - Android Build
echo ==========================================

set "CUSTOM_JAVA_HOME="
set "CUSTOM_ANDROID_SDK="

if defined CUSTOM_JAVA_HOME (
    if exist "%CUSTOM_JAVA_HOME%\bin\java.exe" (
        set "JAVA_HOME=%CUSTOM_JAVA_HOME%"
        set "PATH=%JAVA_HOME%\bin;%PATH%"
    ) else (
        echo [Error] CUSTOM_JAVA_HOME is invalid: %CUSTOM_JAVA_HOME%
        exit /b 1
    )
)

if defined JAVA_HOME (
    if not exist "%JAVA_HOME%\bin\java.exe" (
        echo [Warning] Ignoring invalid JAVA_HOME: %JAVA_HOME%
        set "JAVA_HOME="
    )
)

if not defined JAVA_HOME (
    where java >nul 2>nul
    if errorlevel 1 (
        echo [Error] Java not found. Install JDK 17+ and set JAVA_HOME or PATH.
        exit /b 1
    )
)

if defined CUSTOM_ANDROID_SDK (
    set "ANDROID_SDK=%CUSTOM_ANDROID_SDK%"
) else if defined ANDROID_SDK_ROOT (
    set "ANDROID_SDK=%ANDROID_SDK_ROOT%"
) else if defined ANDROID_HOME (
    set "ANDROID_SDK=%ANDROID_HOME%"
) else (
    set "DEFAULT_SDK=%LOCALAPPDATA%\Android\Sdk"
    if exist "!DEFAULT_SDK!" set "ANDROID_SDK=!DEFAULT_SDK!"
)

if not defined ANDROID_SDK (
    echo [Error] Android SDK not found.
    echo Set ANDROID_SDK_ROOT/ANDROID_HOME, or edit CUSTOM_ANDROID_SDK in this script.
    exit /b 1
)

if not exist "%ANDROID_SDK%" (
    echo [Error] Android SDK path does not exist: %ANDROID_SDK%
    exit /b 1
)

set "ANDROID_HOME=%ANDROID_SDK%"
set "ANDROID_SDK_ROOT=%ANDROID_SDK%"
set "SDK_PATH_ESCAPED=%ANDROID_SDK:\=\\%"
> android\local.properties echo sdk.dir=!SDK_PATH_ESCAPED!

set "GRADLE_PROP=android\gradle.properties"
if exist "%GRADLE_PROP%" (
    findstr /C:"android.overridePathCheck=true" "%GRADLE_PROP%" >nul
    if errorlevel 1 (
        echo.>>"%GRADLE_PROP%"
        echo android.overridePathCheck=true>>"%GRADLE_PROP%"
    )
)

echo [1/4] Installing dependencies if needed...
if not exist "node_modules" (
    call npm install
    if errorlevel 1 exit /b %errorlevel%
)

echo [2/4] Building web assets...
call npm run build
if errorlevel 1 exit /b %errorlevel%

echo [3/4] Syncing Capacitor...
call npx cap sync android
if errorlevel 1 exit /b %errorlevel%

echo [4/4] Building debug APK...
pushd android
if not exist "gradlew.bat" (
    echo [Error] gradlew.bat not found in android directory.
    popd
    exit /b 1
)

call gradlew.bat assembleDebug
if errorlevel 1 (
    popd
    exit /b %errorlevel%
)
popd

if exist "android\app\build\outputs\apk\debug\app-debug.apk" (
    if not exist "dist_apk" mkdir "dist_apk"
    copy /Y "android\app\build\outputs\apk\debug\app-debug.apk" "dist_apk\weight-control-app_v0.9.3.apk" >nul
    echo APK: android\app\build\outputs\apk\debug\app-debug.apk
    echo Copy: dist_apk\weight-control-app_v0.9.3.apk
) else (
    echo [Warning] APK not found in expected path.
)

echo Build completed.
exit /b 0
