#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:?Set ANDROID_HOME to the Android SDK}}"
tools="$sdk/build-tools/35.0.0"
platform="$sdk/platforms/android-35/android.jar"
version="$(node -p 'require("../package.json").version')"
code="$(node -p 'require("../package.json").version.split(".").reduce((n, part) => n*100+Number(part), 0)')"
out="$PWD/out"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir -p "$out" "$work"/{classes,assets}
cp ../dist/eruda.full.js assets/index.html "$work/assets/"
(cat ../LICENSE; printf '\n\n'; cat ../dist/PLUGIN-LICENSES.txt) > "$work/assets/licenses.txt"
"$tools/aapt2" compile --dir res -o "$work/resources.zip"
"$tools/aapt2" link -I "$platform" --manifest AndroidManifest.xml --java "$work/src" \
  -A "$work/assets" --version-code "$code" --version-name "$version" \
  -o "$work/app.apk" "$work/resources.zip"

java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -encoding UTF-8 \
  -bootclasspath "$platform:$tools/core-lambda-stubs.jar" -d "$work/classes" src/*.java "$work"/src/io/github/qthang97/eruda/R.java
"$tools/d8" --release --lib "$platform" --min-api 26 --output "$work" \
  "$work"/classes/io/github/qthang97/eruda/*.class
zip -qj "$work/app.apk" "$work/classes.dex"
"$tools/zipalign" -f 4 "$work/app.apk" "$work/aligned.apk"

# Use a local test certificate. Keep the private key outside both artifacts.
umask 077
mkdir -p .signing
if [[ ! -f .signing/test.p12 ]]; then
  openssl rand -hex 24 > .signing/password
  keytool -genkeypair -noprompt -keystore .signing/test.p12 -storetype PKCS12 \
    -storepass:file .signing/password -alias eruda -keyalg RSA -keysize 3072 \
    -validity 10000 -dname "CN=Eruda Full Test"
fi
apk="$out/Eruda-Full-$version.apk"
"$tools/apksigner" sign --ks .signing/test.p12 --ks-pass file:.signing/password \
  --v4-signing-enabled false --out "$apk" "$work/aligned.apk"
"$tools/zipalign" -c 4 "$apk"
"$tools/apksigner" verify --verbose --print-certs "$apk"
"$tools/aapt" dump badging "$apk" | grep -E '^(package:|sdkVersion:|targetSdkVersion:|launchable-activity:)'
unzip -p "$apk" assets/eruda.full.js | cmp - ../dist/eruda.full.js
(cd "$out" && sha256sum "$(basename "$apk")" > "$(basename "$apk").sha256")
