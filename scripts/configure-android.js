'use strict';

const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const manifestPath = path.join(rootDir, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
const gradlePath = path.join(rootDir, 'android', 'app', 'build.gradle');
const pkgPath = path.join(rootDir, 'package.json');
const resSrcDir = path.join(rootDir, 'android-resources');
const resDstDir = path.join(rootDir, 'android', 'app', 'src', 'main', 'res');

function ensureManifestEntries() {
  if (!fs.existsSync(manifestPath)) {
    throw new Error('Nie znaleziono pliku AndroidManifest.xml: ' + manifestPath);
  }

  let xml = fs.readFileSync(manifestPath, 'utf8');
  const entries = [
    {
      match: 'android.permission.INTERNET',
      line: '    <uses-permission android:name="android.permission.INTERNET" />'
    },
    {
      match: 'android.permission.CAMERA',
      line: '    <uses-permission android:name="android.permission.CAMERA" />'
    },
    {
      match: 'android.hardware.camera"',
      line: '    <uses-feature android:name="android.hardware.camera" android:required="false" />'
    },
    {
      match: 'android.hardware.camera.autofocus',
      line: '    <uses-feature android:name="android.hardware.camera.autofocus" android:required="false" />'
    },
    {
      match: 'android.hardware.camera.flash',
      line: '    <uses-feature android:name="android.hardware.camera.flash" android:required="false" />'
    },
    {
      match: 'android.permission.VIBRATE',
      line: '    <uses-permission android:name="android.permission.VIBRATE" />'
    }
  ];

  const toAdd = entries.filter((e) => !xml.includes(e.match)).map((e) => e.line);
  if (toAdd.length > 0) {
    if (!xml.includes('</manifest>')) {
      throw new Error('Brak znacznika zamykającego </manifest> w AndroidManifest.xml');
    }
    xml = xml.replace('</manifest>', toAdd.join('\n') + '\n</manifest>');
    fs.writeFileSync(manifestPath, xml, 'utf8');
    console.log('Dodano uprawnienia/cechy do AndroidManifest.xml (' + toAdd.length + ').');
  } else {
    console.log('AndroidManifest.xml ma już wszystkie wymagane wpisy.');
  }
}

function syncGradleVersion() {
  if (!fs.existsSync(gradlePath) || !fs.existsSync(pkgPath)) return;
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  const verName = String(pkg.version || '1.0.0').trim();
  const nums = verName.split('.').map((n) => parseInt(n, 10) || 0);
  // Encode up to 4 segments into a strictly increasing integer versionCode (e.g. 0.9.7.4 -> 90704)
  const verCode = Math.max(
    1,
    (nums[0] || 0) * 1000000 + (nums[1] || 0) * 10000 + (nums[2] || 0) * 100 + (nums[3] || 0)
  );

  let gradle = fs.readFileSync(gradlePath, 'utf8');
  const nextGradle = gradle
    .replace(/versionCode\s+\d+/, 'versionCode ' + verCode)
    .replace(/versionName\s+"[^"]*"/, 'versionName "' + verName + '"');
  if (nextGradle !== gradle) {
    fs.writeFileSync(gradlePath, nextGradle, 'utf8');
    console.log('Zsynchronizowano wersję Androida: versionName=' + verName + ', versionCode=' + verCode);
  }
}

function copyDirRecursive(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const dstPath = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, dstPath);
    } else {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

ensureManifestEntries();
syncGradleVersion();

if (fs.existsSync(resSrcDir)) {
  copyDirRecursive(resSrcDir, resDstDir);
  console.log('Skopiowano ikony i zasoby Płytoteki do android/app/src/main/res/.');
} else {
  console.warn('Brak katalogu android-resources — pozostawiam domyślne ikony Capacitor.');
}
