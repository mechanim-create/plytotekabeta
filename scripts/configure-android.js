'use strict';

const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const manifestPath = path.join(rootDir, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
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

if (fs.existsSync(resSrcDir)) {
  copyDirRecursive(resSrcDir, resDstDir);
  console.log('Skopiowano ikony i zasoby Płytoteki do android/app/src/main/res/.');
} else {
  console.warn('Brak katalogu android-resources — pozostawiam domyślne ikony Capacitor.');
}
