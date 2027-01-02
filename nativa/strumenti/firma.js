/* LA FIRMA. Con LIFEMAX_CHIAVE (il file) e LIFEMAX_CHIAVE_PASSWORD l'APK è firmato con la chiave vera;
   senza, con quella di prova di React Native, che è uguale per tutti. Nessuna delle due sta qui. */
const { withAppBuildGradle } = require('expo/config-plugins');
module.exports = (c) => withAppBuildGradle(c, (m) => {
  if (m.modResults.contents.includes('LIFEMAX_CHIAVE')) return m;
  m.modResults.contents = m.modResults.contents.replace(/signingConfigs \{/, `signingConfigs {
        vera { if (System.getenv("LIFEMAX_CHIAVE")) { storeFile file(System.getenv("LIFEMAX_CHIAVE")); storePassword System.getenv("LIFEMAX_CHIAVE_PASSWORD"); keyAlias "lifemax"; keyPassword System.getenv("LIFEMAX_CHIAVE_PASSWORD") } }`)
    .replace(/(release \{[\s\S]*?signingConfig )signingConfigs\.debug/, '$1(System.getenv("LIFEMAX_CHIAVE") ? signingConfigs.vera : signingConfigs.debug)');
  return m;
});
