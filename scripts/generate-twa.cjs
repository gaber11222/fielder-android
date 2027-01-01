"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");

const { init } = require("@bubblewrap/cli/dist/lib/cmds/init.js");
const { loadOrCreateConfig } = require("@bubblewrap/cli/dist/lib/config.js");
const { enUS } = require("@bubblewrap/cli/dist/lib/strings.js");

const root = path.resolve(__dirname, "..");
const version = JSON.parse(fs.readFileSync(path.join(root, "version.json"), "utf8"));
const manifestUrl = process.env.FIELDER_WEB_MANIFEST ||
  "https://fielder.cc.cd/static/manifest.webmanifest";
const androidDir = path.join(root, "android");
const keyPath = path.join(androidDir, "android-keystore");

const configuredAnswers = new Map([
  [enUS.promptHostMessage, "fielder.cc.cd"],
  [enUS.promptStartUrl, "/?source=android"],
  [enUS.promptName, "FIELDER — Your Social Music Diary"],
  [enUS.promptLauncherName, "FIELDER"],
  [enUS.promptPackageId, version.packageId],
  [enUS.promptVersionCode, String(version.versionCode)],
  [enUS.promptDisplayMode, "standalone"],
  [enUS.promptOrientation, "any"],
  [enUS.promptThemeColor, "#14181c"],
  [enUS.promptBackgroundColor, "#14181c"],
  [enUS.promptIconUrl, "https://fielder.cc.cd/static/img/fielder-android-icon-512.png"],
  [enUS.promptMaskableIconUrl, "https://fielder.cc.cd/static/img/fielder-android-icon-maskable-512.png"],
  [enUS.promptMonochromeIconUrl, ""],
  [enUS.promptKeyAlias, "fielder-upload"],
]);

async function validated(value, validator, message) {
  const result = await validator(String(value));
  if (result.isError()) {
    throw new Error("Invalid Bubblewrap setting for " + message + ": " + result.unwrapError().message);
  }
  return result.unwrap();
}

const prompt = {
  async printMessage(message) {
    console.log(String(message));
  },
  async promptInput(message, defaultValue, validator) {
    const selected = configuredAnswers.has(message)
      ? configuredAnswers.get(message)
      : (defaultValue == null ? "" : String(defaultValue));
    return validated(selected, validator, message);
  },
  async promptChoice(message, choices, defaultValue, validator) {
    const selected = defaultValue && choices.includes(defaultValue) ? defaultValue : choices[0];
    return validated(selected, validator, message);
  },
  async promptConfirm(_message, defaultValue) {
    return Boolean(defaultValue);
  },
  async promptPassword() {
    throw new Error("Bubblewrap unexpectedly requested a password. Signing must use GitHub Actions secrets.");
  },
  async downloadFile() {
    throw new Error("Unexpected interactive Bubblewrap download request.");
  },
};

async function main() {
  if (!process.env.JAVA_HOME || !process.env.ANDROID_HOME) {
    throw new Error("JAVA_HOME and ANDROID_HOME must be configured by the CI build.");
  }
  if (!fs.existsSync(keyPath)) {
    throw new Error("The private Android signing keystore is missing from the build workspace.");
  }
  fs.mkdirSync(path.join(os.homedir(), ".bubblewrap"), { recursive: true });
  const configFile = path.join(os.homedir(), ".bubblewrap", "config.json");
  fs.writeFileSync(configFile, JSON.stringify({
    jdkPath: process.env.JAVA_HOME,
    androidSdkPath: process.env.ANDROID_HOME,
  }, null, 2));

  const config = await loadOrCreateConfig(undefined, prompt, configFile);
  fs.mkdirSync(androidDir, { recursive: true });

  await init({
    manifest: manifestUrl,
    directory: "android",
    playBilling: false,
    locationDelegation: false,
  }, config, prompt);

  const twaManifestPath = path.join(androidDir, "twa-manifest.json");
  const twaManifest = JSON.parse(fs.readFileSync(twaManifestPath, "utf8"));
  twaManifest.packageId = version.packageId;
  twaManifest.name = "FIELDER — Your Social Music Diary";
  twaManifest.launcherName = "FIELDER";
  twaManifest.appVersion = version.versionName;
  twaManifest.appVersionCode = version.versionCode;
  twaManifest.signingKey = {
    path: "android-keystore",
    alias: "fielder-upload",
  };
  twaManifest.host = "fielder.cc.cd";
  twaManifest.startUrl = "/?source=android";
  twaManifest.display = "standalone";
  twaManifest.orientation = "any";
  twaManifest.themeColor = "#14181c";
  twaManifest.backgroundColor = "#14181c";
  twaManifest.navigationColor = "#14181c";
  twaManifest.navigationColorDark = "#101419";
  twaManifest.fallbackType = "customtabs";

  fs.writeFileSync(twaManifestPath, JSON.stringify(twaManifest, null, 2) + "\n");
  const checksum = crypto.createHash("sha1")
    .update(fs.readFileSync(twaManifestPath))
    .digest("hex");
  fs.writeFileSync(path.join(androidDir, "manifest-checksum.txt"), checksum);

  console.log("TWA configuration generated for " + version.packageId + " " + version.versionName);
  console.log("Live origin: https://fielder.cc.cd");
  console.log("Native package release version: " + version.versionName + " (" + version.versionCode + ")");
}

main().catch((error) => {
  console.error(error && error.stack ? error.stack : error);
  process.exitCode = 1;
});