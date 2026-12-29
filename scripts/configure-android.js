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

function ensureSafBridge() {
  const mainActivityPath = path.join(rootDir, 'android', 'app', 'src', 'main', 'java');
  if (!fs.existsSync(mainActivityPath)) return;
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (entry.name === 'MainActivity.java') {
        let src = fs.readFileSync(p, 'utf8');
        if (src.includes('PlytotekaSAF')) return;
        const bridgeCode = `
  private static final int SAF_CREATE_REQ = 4701;
  private static final int SAF_OPEN_REQ = 4702;
  private String pendingSafContent = "";

  @Override
  public void onStart() {
    super.onStart();
    if (getBridge() != null && getBridge().getWebView() != null) {
      android.webkit.WebView wv = getBridge().getWebView();
      wv.getSettings().setJavaScriptEnabled(true);
      wv.addJavascriptInterface(new Object() {
        @android.webkit.JavascriptInterface
        public void saveFile(String filename, String mimeType, String content) {
          pendingSafContent = content != null ? content : "";
          android.content.Intent intent = new android.content.Intent(android.content.Intent.ACTION_CREATE_DOCUMENT);
          intent.addCategory(android.content.Intent.CATEGORY_OPENABLE);
          intent.setType(mimeType != null ? mimeType : "application/json");
          intent.putExtra(android.content.Intent.EXTRA_TITLE, filename != null ? filename : "plytoteka-backup.json");
          startActivityForResult(intent, SAF_CREATE_REQ);
        }
        @android.webkit.JavascriptInterface
        public void openFile() {
          android.content.Intent intent = new android.content.Intent(android.content.Intent.ACTION_OPEN_DOCUMENT);
          intent.addCategory(android.content.Intent.CATEGORY_OPENABLE);
          intent.setType("*/*");
          startActivityForResult(intent, SAF_OPEN_REQ);
        }
      }, "PlytotekaSAF");
    }
  }

  @Override
  protected void onActivityResult(int requestCode, int resultCode, android.content.Intent data) {
    super.onActivityResult(requestCode, resultCode, data);
    if (resultCode != RESULT_OK || data == null || data.getData() == null) return;
    android.net.Uri uri = data.getData();
    try {
      if (requestCode == SAF_CREATE_REQ) {
        try (java.io.OutputStream os = getContentResolver().openOutputStream(uri)) {
          if (os != null) os.write(pendingSafContent.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        }
      } else if (requestCode == SAF_OPEN_REQ) {
        StringBuilder sb = new StringBuilder();
        try (java.io.BufferedReader br = new java.io.BufferedReader(
            new java.io.InputStreamReader(getContentResolver().openInputStream(uri), java.nio.charset.StandardCharsets.UTF_8))) {
          String line;
          while ((line = br.readLine()) != null) sb.append(line).append('\n');
        }
        String b64 = android.util.Base64.encodeToString(sb.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8), android.util.Base64.NO_WRAP);
        if (getBridge() != null && getBridge().getWebView() != null) {
          getBridge().getWebView().post(() -> getBridge().getWebView().evaluateJavascript(
            "(function(){try{var txt=decodeURIComponent(escape(atob('" + b64 + "')));window.__plytotekaSafImported&&window.__plytotekaSafImported('backup',txt);}catch(e){}})();", null));
        }
      }
    } catch (Exception ignored) {}
  }
`;
        const lastBrace = src.lastIndexOf('}');
        if (lastBrace !== -1) {
          src = src.slice(0, lastBrace) + bridgeCode + '\n}\n';
          fs.writeFileSync(p, src, 'utf8');
          console.log('Dodano mostek PlytotekaSAF do MainActivity.java.');
        }
      }
    }
  };
  walk(mainActivityPath);
}
ensureSafBridge();
