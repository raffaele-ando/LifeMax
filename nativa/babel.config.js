/* Il codice del sito (../src) e la sua copia di react-dom parlano con una finestra: qui dentro
   quei nomi diventano quelli della nostra pagina (piattaforma/mondo.ts). Le librerie native
   non vedono niente di tutto questo. */
const NOMI = new Set(['window', 'document', 'location', 'localStorage', 'sessionStorage', 'navigator', 'history', 'matchMedia', 'innerWidth', 'innerHeight', 'scrollX', 'scrollY', 'scrollTo', 'scrollBy', 'addEventListener', 'removeEventListener', 'dispatchEvent', 'Event', 'CustomEvent', 'PointerEvent', 'MouseEvent', 'KeyboardEvent', 'TouchEvent', 'InputEvent', 'MutationObserver', 'ResizeObserver', 'IntersectionObserver', 'HTMLElement', 'HTMLInputElement', 'HTMLLabelElement', 'HTMLSelectElement', 'HTMLTextAreaElement', 'HTMLButtonElement', 'HTMLIFrameElement', 'HTMLAnchorElement', 'Element', 'SVGElement', 'SVGSVGElement', 'Node', 'getComputedStyle', 'AudioContext', 'Notification', 'BroadcastChannel', 'FileReader', 'Blob', 'File', 'crypto', 'indexedDB', 'CSS', 'alert', 'confirm', 'open', 'visualViewport', 'DOMParser', 'Image', 'getSelection', 'requestIdleCallback', 'fetch', 'URL', 'PushManager']);
const { parola } = require('./parole-app.js');
/* i testi che nell'app dicono un'altra cosa (parole-app.js) */
function parole() {
  const cambia = (p) => { const a = parola(p.node.value); if (a !== p.node.value) { p.node.value = a; delete p.node.extra; } };
  return { visitor: { StringLiteral: cambia, JSXText: cambia, TemplateElement(p) { const v = p.node.value, a = parola(v.cooked || ''); if (a !== v.cooked) p.node.value = { cooked: a, raw: parola(v.raw) }; } } };
}
function finestra({ types: t }) {
  const dove = () => t.memberExpression(t.identifier('globalThis'), t.identifier('__pagina'));
  return { visitor: {
    Identifier(p) {
      const n = p.node.name; if (!NOMI.has(n) || !(p.isReferencedIdentifier() || (p.parentPath.isAssignmentExpression() && p.key === 'left')) || p.scope.hasBinding(n, true)) return;
      if (p.parentPath.isTSEntityName?.() || p.findParent((q) => q.isTSType() || q.isTSInterfaceDeclaration() || q.isTSTypeAnnotation())) return;
      p.replaceWith(t.memberExpression(dove(), t.identifier(n))); p.skip();
    },
    CallExpression(p) { if (p.node.callee.type === 'Import' && p.node.arguments[0].type !== 'StringLiteral') p.replaceWith(t.callExpression(t.memberExpression(dove(), t.identifier('importa')), [p.node.arguments[0]])); },
    ImportExpression(p) { if (p.node.source.type !== 'StringLiteral') p.replaceWith(t.callExpression(t.memberExpression(dove(), t.identifier('importa')), [p.node.source])); }
  } };
}
module.exports = (api) => { api.cache(true); return { presets: [['babel-preset-expo', { reanimated: false, worklets: false }]], overrides: [{ test: (f) => !!f && (/react-dom-pagina/.test(f) || (!/[\\/]nativa[\\/]/.test(f) && /[\\/]src[\\/]/.test(f) && !/node_modules/.test(f))), plugins: [parole, finestra] }] }; };
