/* I FILE: importare un'esportazione. Il campo file della pagina riceve quello scelto. */
import * as Scegli from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Evento } from '../pagina/nodi';
import type { Campo } from '../pagina/nodi';
export async function scegliFile(e: Campo): Promise<void> {
  const r = await Scegli.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true }); if (r.canceled || !r.assets[0]) return; const a = r.assets[0];
  e.files = [{ name: a.name, size: a.size || 0, type: a.mimeType || '', text: () => new File(a.uri).text() }]; e.dispatchEvent(new Evento('change', { bubbles: true }));
}
/* esportare: il file si prepara e Android chiede dove metterlo (File, Drive, un messaggio…) */
import * as Condividi from 'expo-sharing';
import { Paths } from 'expo-file-system';
import { Share } from 'react-native';
const TENUTI = new Map<string, any>(); let n = 0;
export const tieni = (b: any): string => { const u = 'tenuto:' + ++n; TENUTI.set(u, b); return u; }; export const lascia = (_u: string): void => { /* lo si tiene finché non è stato salvato */ };
export async function salvaFile(u: string, nome: string): Promise<void> { const b = TENUTI.get(u); if (!b) return; TENUTI.delete(u); const f = new File(Paths.cache, nome || 'lifemax.json'); if (f.exists) f.delete(); f.create(); f.write(await b.text()); await Condividi.shareAsync(f.uri, { mimeType: b.type || 'application/json', dialogTitle: nome }); }
export const condividi = async (o: any): Promise<void> => { await Share.share({ title: o.title, message: o.text || o.url || '' }); };
