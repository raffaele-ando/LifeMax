const path = require('path'); const { getDefaultConfig } = require('expo/metro-config');
const QUI = __dirname, SRC = path.join(QUI, '..', 'src'), c = getDefaultConfig(QUI);
c.watchFolders = [SRC, path.join(QUI, '..', 'server', 'postino')];
c.resolver.nodeModulesPaths = [path.join(QUI, 'node_modules')];
/* I PEZZI DEL SITO CHE QUI SONO ALTRI, uno per uno, col perché nel file che li sostituisce */
const ALTRI = { 'gesti/scorri': 'piattaforma/gesti.ts', 'grafica/angoli': 'piattaforma/angoli.ts', 'lab/Vetrina': 'piattaforma/niente.ts', 'nuvola/trasloco': 'piattaforma/niente.ts' };
c.resolver.resolveRequest = (x, nome, piattaforma) => {
  if (/\.css$/.test(nome)) return { type: 'empty' };
  const da = x.originModulePath, sito = da.startsWith(SRC + path.sep);
  if (sito && nome.startsWith('.')) { const a = path.relative(SRC, path.resolve(path.dirname(da), nome)).replace(/\\/g, '/'); if (ALTRI[a]) return { type: 'sourceFile', filePath: path.join(QUI, ALTRI[a]) }; }
  /* una copia sola di React; la pagina ha un react-dom suo */
  if (sito && !nome.startsWith('.')) return x.resolveRequest({ ...x, originModulePath: path.join(QUI, 'index.ts') }, nome.replace(/^react-dom(?=$|\/)/, 'react-dom-pagina'), piattaforma);
  return x.resolveRequest(x, nome, piattaforma);
};
/* Metro ricorda i file già tradotti: se cambiano le regole o le parole, si ritraducono */
c.cacheVersion = require('crypto').createHash('sha1').update(['babel.config.js', 'parole-app.js'].map((f) => require('fs').readFileSync(path.join(QUI, f))).join()).digest('hex');
module.exports = c;
