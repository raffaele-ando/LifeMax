/* I FILE: importare un'esportazione. Il campo file della pagina riceve quello scelto. */
import * as Scegli from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Evento } from '../pagina/nodi';
import type { Campo } from '../pagina/nodi';
export async function scegliFile(e: Campo): Promise<void> {
  const r = await Scegli.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true }); if (r.canceled || !r.assets[0]) return; const a = r.assets[0];
  e.files = [{ name: a.name, size: a.size || 0, type: a.mimeType || '', text: () => new File(a.uri).text() }]; e.dispatchEvent(new Evento('change', { bubbles: true }));
}
