// Configura la firma release dell'APK in android/app/build.gradle dopo `expo prebuild`.
import fs from 'node:fs';
import path from 'node:path';

const gradlePath = path.resolve(process.cwd(), 'mobile/android/app/build.gradle');
if (!fs.existsSync(gradlePath)) {
  console.error(`File non trovato: ${gradlePath}`);
  process.exit(1);
}

let content = fs.readFileSync(gradlePath, 'utf8');

if (!content.includes('lifemax-release.keystore')) {
  const releaseSigningBlock = `
        release {
            storeFile file('lifemax-release.keystore')
            storePassword 'lifemax2026'
            keyAlias 'lifemax'
            keyPassword 'lifemax2026'
        }`;

  content = content.replace(
    /(signingConfigs\s*\{[\s\S]*?debug\s*\{[\s\S]*?\})/,
    `$1${releaseSigningBlock}`,
  );
}

// Assicura che buildTypes.release usi signingConfigs.release invece di signingConfigs.debug
content = content.replace(
  /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/,
  '$1signingConfig signingConfigs.release',
);

if (!content.includes('lifemax-release.keystore') || !content.includes('signingConfig signingConfigs.release')) {
  console.error('Patch firma release non riuscito in build.gradle. Estratto signingConfigs/buildTypes:');
  const idx = content.indexOf('signingConfigs');
  console.error(idx >= 0 ? content.slice(idx, idx + 1500) : content.slice(0, 1500));
  process.exit(1);
}

fs.writeFileSync(gradlePath, content, 'utf8');
console.log('Firma release configurata correttamente in mobile/android/app/build.gradle');
