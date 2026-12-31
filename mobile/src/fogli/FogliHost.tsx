/* ROUTER DI TUTTI E 28 I PANNELLI (`src/fogli/porte.ts`). */
import React, { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useLM } from '../core/store';
import { sincronizzaPromemoria, statoPermessoNotifiche } from '../core/notifiche';
import { avviaTimer, tipiTimer } from '../core/timer';
import type { NomeTimer } from '../core/timer';
import type { GiornoSettimana, Ora } from '../core/tipi/stato';
import { Card, Campo, FoglioModal, Interruttore, Pastiglia, Riga, Tasto } from '../design/Componenti';
import { Segno } from '../design/Segno';
import { F, P, S, coloreDiArea } from '../design/tema';
import type { Tema } from '../design/tema';
import {
  CheckinVeloceFoglio,
  DaAbitudineFoglio,
  FiltriFoglio,
  ImpTimerFoglio,
  ImpostazioniFoglio,
  InfoBridgeFoglio,
  MenuFoglio,
  MusicaFoglio,
  PastiFoglio,
  QuandoPassoFoglio,
  ReviewFoglio,
  SessioniFoglio,
  SonnoFoglio,
  VoceGiornataFoglio,
} from './FogliExtra';

function TimerFoglio({ tema, azioneId, areaId, testo }: { tema: Tema; azioneId?: string | null; areaId?: string | null; testo?: string }) {
  const { lm, chiudiSheet, apriConcentrazione, vibra, refresh } = useLM();
  const tipi = tipiTimer(lm);
  return (
    <View style={{ gap: S.s2 }}>
      <Text style={{ fontSize: F.voce, color: tema.testo2 }}>{testo ? `Per: ${testo}` : 'Scegli come contare il tempo.'}</Text>
      {(['avvio', 'blocco', 'pomodoro', 'libero'] as NomeTimer[]).map((k) => {
        const T = tipi[k];
        return (
          <Card key={k} tema={tema} pad={0}>
            <Riga
              tema={tema}
              ico={T.ico}
              titolo={T.nome}
              sotto={T.dice}
              valore={T.eti || ''}
              ultimo
              onPress={() => {
                avviaTimer(lm, { tipo: k, azioneId, areaId, testo });
                vibra('medium');
                chiudiSheet();
                apriConcentrazione();
                refresh();
              }}
            />
          </Card>
        );
      })}
    </View>
  );
}

function SchedaFoglio({ tema, id, isAbitudine }: { tema: Tema; id: string; isAbitudine?: boolean }) {
  const { lm, state, chiudiSheet, mostraToast, vibra, refresh } = useLM();
  const az = !isAbitudine ? state.azioni.find((x) => x.id === id) : undefined;
  const ab = isAbitudine ? state.abitudini.find((x) => x.id === id) : undefined;
  const [testo, setTesto] = useState(az?.testo || ab?.testo || '');
  const [oraVal, setOraVal] = useState(az?.ora || ab?.ora || '');
  const [durata, setDurata] = useState(String(az?.durata || ab?.durata || ''));
  const [ifThen, setIfThen] = useState(az?.ifThen || '');
  const [areaId, setAreaId] = useState(az?.areaId || ab?.areaId || state.aree[0]?.id || 'studio');

  if (!az && !ab) return <Text style={{ color: tema.testo2 }}>Elemento non trovato.</Text>;

  const salva = () => {
    const t = testo.trim();
    if (!t) return;
    const oraFmt = /^\d{1,2}:\d{2}$/.test(oraVal.trim()) ? (oraVal.trim().padStart(5, '0') as Ora) : null;
    const durNum = Number(durata) > 0 ? Math.round(Number(durata)) : null;
    if (az) {
      if (t !== az.testo) lm.modificaAzione(az.id, t);
      if (areaId !== az.areaId) lm.cambiaAreaAzione(az.id, areaId);
      lm.setOraAzione(az.id, oraFmt);
      lm.setDurataAzione(az.id, durNum);
      az.ifThen = ifThen.trim();
      lm.save();
    } else if (ab) {
      lm.modificaAbitudine(ab.id, { testo: t, areaId, ora: oraFmt, durata: durNum });
    }
    vibra('success');
    mostraToast('Modifiche salvate.', { ico: 'check' });
    chiudiSheet();
    refresh();
  };

  return (
    <View style={{ gap: S.s3 }}>
      <Campo tema={tema} value={testo} onChangeText={setTesto} placeholder="Titolo" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.s2 }}>
        {state.aree.map((a) => (
          <Pastiglia key={a.id} tema={tema} attiva={areaId === a.id} testo={a.nome} colore={coloreDiArea(tema, a).tinta} onPress={() => setAreaId(a.id)} />
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: S.s2 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontSize: F.nota, color: tema.testo2 }}>Ora (HH:MM)</Text>
          <Campo tema={tema} value={oraVal} onChangeText={setOraVal} placeholder="09:30" />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontSize: F.nota, color: tema.testo2 }}>Durata (min)</Text>
          <Campo tema={tema} value={durata} onChangeText={setDurata} placeholder="30" keyboardType="number-pad" />
        </View>
      </View>
      {az ? (
        <View style={{ gap: 4 }}>
          <Text style={{ fontSize: F.nota, color: tema.testo2 }}>Piano «Se, allora»</Text>
          <Campo tema={tema} value={ifThen} onChangeText={setIfThen} placeholder="Es. dopo pranzo apro il libro" multiline />
        </View>
      ) : null}
      <Tasto tema={tema} tipo="pieno" testo="Salva" onPress={salva} />
      <Tasto
        tema={tema}
        tipo="pericolo"
        ico="trash"
        testo={az ? 'Elimina attività' : 'Elimina abitudine'}
        onPress={() => {
          if (az) lm.rimuoviAzione(az.id);
          else if (ab) lm.rimuoviAbitudine(ab.id);
          vibra('warning');
          mostraToast('Elemento spostato nel Diario.', { ico: 'trash' });
          chiudiSheet();
          refresh();
        }}
      />
    </View>
  );
}

const GIORNI_ETI: { d: GiornoSettimana; l: string }[] = [
  { d: 1, l: 'L' }, { d: 2, l: 'M' }, { d: 3, l: 'M' }, { d: 4, l: 'G' }, { d: 5, l: 'V' }, { d: 6, l: 'S' }, { d: 0, l: 'D' },
];

function AbitudineFoglio({ tema, id }: { tema: Tema; id?: string }) {
  const { lm, state, chiudiSheet, mostraToast, vibra, refresh } = useLM();
  const esistente = id ? state.abitudini.find((x) => x.id === id) : undefined;
  const [testo, setTesto] = useState(esistente?.testo || '');
  const [areaId, setAreaId] = useState(esistente?.areaId || state.areeAttive[0] || state.aree[0]?.id || 'studio');
  const [giorni, setGiorni] = useState<GiornoSettimana[]>(esistente?.giorni || [1, 2, 3, 4, 5, 6, 0]);
  const [oraVal, setOraVal] = useState(esistente?.ora || '');
  const [durata, setDurata] = useState(String(esistente?.durata || ''));

  const salva = () => {
    const t = testo.trim();
    if (!t) return;
    const oraFmt = /^\d{1,2}:\d{2}$/.test(oraVal.trim()) ? (oraVal.trim().padStart(5, '0') as Ora) : null;
    const durNum = Number(durata) > 0 ? Math.round(Number(durata)) : null;
    if (esistente) {
      lm.modificaAbitudine(esistente.id, { testo: t, areaId, giorni, ora: oraFmt, durata: durNum });
      mostraToast('Abitudine aggiornata.', { ico: 'check' });
    } else {
      lm.aggiungiAbitudine(t, areaId, giorni, { ora: oraFmt, durata: durNum });
      mostraToast('Abitudine creata.', { ico: 'refresh' });
    }
    vibra('success');
    chiudiSheet();
    refresh();
  };

  return (
    <View style={{ gap: S.s3 }}>
      <Campo tema={tema} value={testo} onChangeText={setTesto} placeholder="Es. Camminata 20 minuti" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.s2 }}>
        {state.aree.map((a) => (
          <Pastiglia key={a.id} tema={tema} attiva={areaId === a.id} testo={a.nome} colore={coloreDiArea(tema, a).tinta} onPress={() => setAreaId(a.id)} />
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 4, justifyContent: 'space-between' }}>
        {GIORNI_ETI.map((g) => {
          const on = giorni.includes(g.d);
          return <Pastiglia key={g.d} tema={tema} attiva={on} testo={g.l} onPress={() => setGiorni((prev) => (on ? prev.filter((x) => x !== g.d) : [...prev, g.d]))} />;
        })}
      </View>
      <View style={{ flexDirection: 'row', gap: S.s2 }}>
        <View style={{ flex: 1 }}>
          <Campo tema={tema} value={oraVal} onChangeText={setOraVal} placeholder="Ora (08:00)" />
        </View>
        <View style={{ flex: 1 }}>
          <Campo tema={tema} value={durata} onChangeText={setDurata} placeholder="Durata (min)" keyboardType="number-pad" />
        </View>
      </View>
      <Tasto tema={tema} tipo="pieno" testo={esistente ? 'Salva' : 'Crea abitudine'} onPress={salva} />
      {esistente ? (
        <Tasto tema={tema} tipo="pericolo" ico="trash" testo="Elimina abitudine" onPress={() => { lm.rimuoviAbitudine(esistente.id); vibra('warning'); chiudiSheet(); refresh(); }} />
      ) : null}
    </View>
  );
}

function MancataFoglio({ tema, id, testo }: { tema: Tema; id: string; testo: string }) {
  const { lm, chiudiSheet, mostraToast, vibra, refresh } = useLM();
  const [nota, setNota] = useState('');
  const [quanto, setQuanto] = useState<string>(lm.QUANTO_FATTO[0]?.id || 'niente');
  const [motivo, setMotivo] = useState<string>(lm.PERCHE_MANCATA[0]?.id || 'altro');

  return (
    <View style={{ gap: S.s3 }}>
      <Text style={{ fontSize: F.testo, fontWeight: P.titolo, color: tema.testo1 }}>{testo}</Text>
      <Text style={{ fontSize: F.voce, fontWeight: P.titolo, color: tema.testo2 }}>Quanto ne avevi fatto?</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.s2 }}>
        {lm.QUANTO_FATTO.map((q) => (
          <Pastiglia key={q.id} tema={tema} attiva={quanto === q.id} testo={q.eti} onPress={() => setQuanto(q.id)} />
        ))}
      </View>
      <Text style={{ fontSize: F.voce, fontWeight: P.titolo, color: tema.testo2 }}>Motivo</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.s2 }}>
        {lm.PERCHE_MANCATA.map((m) => (
          <Pastiglia key={m.id} tema={tema} attiva={motivo === m.id} testo={m.eti} onPress={() => setMotivo(m.id)} />
        ))}
      </View>
      <Campo tema={tema} value={nota} onChangeText={setNota} placeholder="Nota (facoltativa)" multiline />
      <Tasto
        tema={tema}
        tipo="pieno"
        testo="Salva"
        onPress={() => {
          const xp = lm.segnaMancata(id, motivo, nota.trim(), quanto);
          vibra('light');
          mostraToast('Registrata nel diario.', { xp, ico: 'annulla' });
          chiudiSheet();
          refresh();
        }}
      />
    </View>
  );
}

function AreeFoglio({ tema }: { tema: Tema }) {
  const { lm, state, vibra, refresh } = useLM();
  const [nuova, setNuova] = useState('');
  return (
    <View style={{ gap: S.s3 }}>
      <Card tema={tema} pad={0}>
        {state.aree.map((a, idx) => {
          const attiva = state.areeAttive.includes(a.id);
          return (
            <Riga
              key={a.id}
              tema={tema}
              titolo={a.nome}
              ultimo={idx === state.aree.length - 1}
              destra={<Interruttore tema={tema} valore={attiva} onCambia={() => { lm.toggleArea(a.id, !attiva); vibra('light'); refresh(); }} />}
            />
          );
        })}
      </Card>
      <View style={{ flexDirection: 'row', gap: S.s2 }}>
        <View style={{ flex: 1 }}>
          <Campo tema={tema} value={nuova} onChangeText={setNuova} placeholder="Nuova area" />
        </View>
        <Tasto tema={tema} tipo="pieno" ico="plus" onPress={() => { if (!nuova.trim()) return; lm.aggiungiArea(nuova.trim(), 'lightbulb'); setNuova(''); vibra('success'); refresh(); }} />
      </View>
    </View>
  );
}

function RitmoFoglio({ tema }: { tema: Tema }) {
  const { lm, state, chiudiSheet, mostraToast, vibra, refresh } = useLM();
  const r = state.profilo.ritmo;
  const [sveglia, setSveglia] = useState(r.sveglia || '07:30');
  const [sonno, setSonno] = useState(r.sonno || '23:30');
  const [pasti, setPasti] = useState(() => (r.pasti || []).slice());
  const [nuovoPasto, setNuovoPasto] = useState('');

  return (
    <View style={{ gap: S.s3 }}>
      <View style={{ flexDirection: 'row', gap: S.s2 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontSize: F.nota, color: tema.testo2 }}>Sveglia</Text>
          <Campo tema={tema} value={sveglia} onChangeText={setSveglia} placeholder="07:30" />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontSize: F.nota, color: tema.testo2 }}>Sonno</Text>
          <Campo tema={tema} value={sonno} onChangeText={setSonno} placeholder="23:30" />
        </View>
      </View>
      <Text style={{ fontSize: F.voce, fontWeight: P.titolo, color: tema.testo2 }}>Pasti abituali</Text>
      {pasti.map((p, idx) => (
        <View key={p.id} style={{ flexDirection: 'row', gap: S.s2, alignItems: 'center' }}>
          <Text style={{ flex: 1, fontSize: F.voce, color: tema.testo1 }}>{p.nome}</Text>
          <Text style={{ fontSize: F.nota, color: tema.testo2 }}>{p.ora} · {p.durata}m</Text>
          <Tasto tema={tema} tipo="velato" misura="mini" ico="trash" onPress={() => setPasti((prev) => prev.filter((_, i) => i !== idx))} />
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: S.s2 }}>
        <View style={{ flex: 1 }}>
          <Campo tema={tema} value={nuovoPasto} onChangeText={setNuovoPasto} placeholder="Aggiungi pasto (es. Merenda)" />
        </View>
        <Tasto
          tema={tema}
          tipo="tinta"
          ico="plus"
          onPress={() => {
            if (!nuovoPasto.trim()) return;
            setPasti((prev) => [...prev, { id: `p${Date.now()}`, nome: nuovoPasto.trim(), ora: '16:30' as Ora, durata: 15 }]);
            setNuovoPasto('');
          }}
        />
      </View>
      <Tasto
        tema={tema}
        tipo="pieno"
        testo="Salva ritmo"
        onPress={() => {
          lm.impostaRitmo({ sveglia: sveglia.trim() as Ora, sonno: sonno.trim() as Ora, pasti });
          vibra('success');
          mostraToast('Ritmo di base aggiornato.', { ico: 'ritmo' });
          chiudiSheet();
          refresh();
        }}
      />
    </View>
  );
}

function AspettoFoglio({ tema }: { tema: Tema }) {
  const { lm, state, vibra, refresh } = useLM();
  const p = state.profilo;
  const setCampo = (patch: Partial<typeof p>) => {
    Object.assign(lm.load().profilo, patch);
    lm.save();
    vibra('light');
    refresh();
  };
  return (
    <View style={{ gap: S.s4 }}>
      <View style={{ gap: S.s2 }}>
        <Text style={{ fontSize: F.voce, fontWeight: P.titolo, color: tema.testo2 }}>Tema</Text>
        <View style={{ flexDirection: 'row', gap: S.s2 }}>
          <Pastiglia tema={tema} attiva={p.modo === 'auto'} testo="Automatico" onPress={() => setCampo({ modo: 'auto' })} />
          <Pastiglia tema={tema} attiva={p.modo === 'light'} testo="Chiaro" onPress={() => setCampo({ modo: 'light' })} />
          <Pastiglia tema={tema} attiva={p.modo === 'dark'} testo="Scuro" onPress={() => setCampo({ modo: 'dark' })} />
        </View>
      </View>
      <View style={{ gap: S.s2 }}>
        <Text style={{ fontSize: F.voce, fontWeight: P.titolo, color: tema.testo2 }}>Stile</Text>
        <View style={{ flexDirection: 'row', gap: S.s2 }}>
          <Pastiglia tema={tema} attiva={p.skin !== 'arcade'} testo="Quiete" onPress={() => setCampo({ skin: 'quiete' })} />
          <Pastiglia tema={tema} attiva={p.skin === 'arcade'} testo="Arcade" onPress={() => setCampo({ skin: 'arcade' })} />
        </View>
      </View>
      <View style={{ gap: S.s2 }}>
        <Text style={{ fontSize: F.voce, fontWeight: P.titolo, color: tema.testo2 }}>Schermata Adesso</Text>
        <View style={{ flexDirection: 'row', gap: S.s2, flexWrap: 'wrap' }}>
          <Pastiglia tema={tema} attiva={(p.forma || 'poi') === 'poi'} testo="Con coda" onPress={() => setCampo({ forma: 'poi' })} />
          <Pastiglia tema={tema} attiva={p.forma === 'scheda'} testo="Solo scheda" onPress={() => setCampo({ forma: 'scheda' })} />
          <Pastiglia tema={tema} attiva={p.forma === 'spina'} testo="Colonna" onPress={() => setCampo({ forma: 'spina' })} />
        </View>
      </View>
      <View style={{ gap: S.s2 }}>
        <Text style={{ fontSize: F.voce, fontWeight: P.titolo, color: tema.testo2 }}>Barra inferiore</Text>
        <View style={{ flexDirection: 'row', gap: S.s2 }}>
          <Pastiglia tema={tema} attiva={(p.nav || 'tre') === 'tre'} testo="Tre porte" onPress={() => setCampo({ nav: 'tre' })} />
          <Pastiglia tema={tema} attiva={p.nav === 'tutte'} testo="Tutte le voci" onPress={() => setCampo({ nav: 'tutte' })} />
        </View>
      </View>
      <Card tema={tema} pad={0}>
        <Riga tema={tema} titolo="Vibrazione al tocco" ultimo destra={<Interruttore tema={tema} valore={p.vibra !== 'no'} onCambia={(v) => setCampo({ vibra: v ? 'si' : 'no' })} />} />
      </Card>
    </View>
  );
}

function PromemoriaFoglio({ tema }: { tema: Tema }) {
  const { lm, mostraToast, vibra, refresh } = useLM();
  const prom = lm.promemoria();
  const [pianoOn, setPianoOn] = useState(prom.voci.mattina.on);
  const [pianoOra, setPianoOra] = useState(prom.voci.mattina.ora || '08:30');
  const [checkinOn, setCheckinOn] = useState(prom.voci.checkin.on);
  const [checkinOra, setCheckinOra] = useState(prom.voci.checkin.ora || '13:00');
  const [mitOn, setMitOn] = useState(prom.voci.mit.on);
  const [mitOra, setMitOra] = useState(prom.voci.mit.ora || '16:30');
  const [seraOn, setSeraOn] = useState(prom.voci.sera.on);
  const [seraOra, setSeraOra] = useState(prom.voci.sera.ora || '21:30');
  const [perm, setPerm] = useState<string>('...');

  useEffect(() => {
    void statoPermessoNotifiche().then(setPerm);
  }, []);

  const salva = async () => {
    const aggiornato = lm.impostaPromemoria({
      voci: {
        mattina: { on: pianoOn, ora: pianoOra.trim() },
        checkin: { on: checkinOn, ora: checkinOra.trim() },
        mit: { on: mitOn, ora: mitOra.trim() },
        sera: { on: seraOn, ora: seraOra.trim() },
      },
    });
    const res = await sincronizzaPromemoria(aggiornato);
    setPerm(res.permesso ? 'granted' : 'denied');
    vibra('success');
    mostraToast(
      !res.permesso ? 'Permesso notifiche negato dalle impostazioni Android.' : `${res.programmati} promemoria programmati.`,
      { ico: 'campana' },
    );
    refresh();
  };

  return (
    <View style={{ gap: S.s3 }}>
      <Text style={{ fontSize: F.nota, color: tema.testo3 }}>
        Stato permessi Android: {perm === 'granted' ? 'Attivi' : perm === 'denied' ? 'Negati' : 'Non ancora chiesti'}
      </Text>
      <Card tema={tema} pad={0}>
        <Riga tema={tema} titolo="Piano del giorno" destra={<Interruttore tema={tema} valore={pianoOn} onCambia={setPianoOn} />} />
        <View style={{ paddingHorizontal: S.s4, paddingBottom: S.s2 }}><Campo tema={tema} value={pianoOra} onChangeText={setPianoOra} placeholder="08:30" /></View>
        <Riga tema={tema} titolo="Check-in" destra={<Interruttore tema={tema} valore={checkinOn} onCambia={setCheckinOn} />} />
        <View style={{ paddingHorizontal: S.s4, paddingBottom: S.s2 }}><Campo tema={tema} value={checkinOra} onChangeText={setCheckinOra} placeholder="13:00" /></View>
        <Riga tema={tema} titolo="Priorità di oggi" destra={<Interruttore tema={tema} valore={mitOn} onCambia={setMitOn} />} />
        <View style={{ paddingHorizontal: S.s4, paddingBottom: S.s2 }}><Campo tema={tema} value={mitOra} onChangeText={setMitOra} placeholder="16:30" /></View>
        <Riga tema={tema} titolo="Fine giornata" destra={<Interruttore tema={tema} valore={seraOn} onCambia={setSeraOn} />} ultimo />
        <View style={{ paddingHorizontal: S.s4, paddingBottom: S.s3 }}><Campo tema={tema} value={seraOra} onChangeText={setSeraOra} placeholder="21:30" /></View>
      </Card>
      <Tasto tema={tema} tipo="pieno" testo="Salva e programma" onPress={() => void salva()} />
    </View>
  );
}

function BackupFoglio({ tema }: { tema: Tema }) {
  const { lm, chiediConferma, chiudiSheet, mostraToast, vibra, refresh } = useLM();
  const backups = lm.listBackups();

  const esporta = async () => {
    try {
      const json = lm.exportJson();
      const nome = `lifemax-backup-${lm.todayKey()}.json`;
      const path = `${FileSystem.cacheDirectory ?? FileSystem.documentDirectory}${nome}`;
      await FileSystem.writeAsStringAsync(path, json, { encoding: FileSystem.EncodingType.UTF8 });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(path, { mimeType: 'application/json', dialogTitle: 'Esporta backup LifeMax' });
      } else {
        mostraToast(`Salvato in ${nome}`, { ico: 'save' });
      }
      lm.copiaScaricata();
      vibra('success');
    } catch {
      mostraToast('Esportazione non riuscita. Riprova.', { ico: 'x' });
    }
  };

  const importa = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
      if (res.canceled || !res.assets[0]) return;
      const text = await FileSystem.readAsStringAsync(res.assets[0].uri, { encoding: FileSystem.EncodingType.UTF8 });
      const out = lm.importJson(text);
      if (out.ok) {
        vibra('success');
        mostraToast(`Dati importati (${out.ricchezza} elementi).`, { ico: 'check' });
        refresh();
      } else {
        mostraToast(out.err || 'File non valido.', { ico: 'x' });
      }
    } catch {
      mostraToast('Impossibile leggere il file selezionato.', { ico: 'x' });
    }
  };

  return (
    <View style={{ gap: S.s3 }}>
      <Tasto tema={tema} tipo="pieno" ico="upload" testo="Esporta backup (.json)" onPress={() => void esporta()} />
      <Tasto tema={tema} tipo="tinta" ico="download" testo="Importa backup (.json)" onPress={() => void importa()} />
      <Text style={{ fontSize: F.voce, fontWeight: P.titolo, color: tema.testo2, marginTop: S.s1 }}>
        Copie locali ({backups.length})
      </Text>
      {backups.length === 0 ? (
        <Text style={{ fontSize: F.nota, color: tema.testo3 }}>Nessun backup locale presente.</Text>
      ) : (
        <Card tema={tema} pad={0}>
          {backups.slice(0, 10).map((b, idx) => (
            <Riga
              key={b.ts}
              tema={tema}
              titolo={new Date(b.ts).toLocaleString('it-IT')}
              sotto={b.motivo || 'Backup automatico'}
              valore={`${b.ricchezza} elem.`}
              ultimo={idx === Math.min(backups.length, 10) - 1}
              onPress={() => {
                lm.restoreBackup(b.ts);
                vibra('success');
                mostraToast('Backup ripristinato.', { ico: 'check' });
                chiudiSheet();
                refresh();
              }}
            />
          ))}
        </Card>
      )}
      <Tasto
        tema={tema}
        tipo="pericolo"
        ico="trash"
        testo="Elimina tutti i dati"
        onPress={() => {
          chiediConferma({
            titolo: 'Elimina tutti i dati',
            messaggio: 'Tutti i dati locali verranno azzerati e verrà creato prima un backup locale.',
            confermaLabel: 'Elimina tutto',
            pericolo: true,
            onConferma: () => {
              lm.reset();
              chiudiSheet();
              refresh();
              mostraToast('Dati eliminati.', { ico: 'trash' });
            },
          });
        }}
      />
    </View>
  );
}

function LezioneFoglio({ tema, id }: { tema: Tema; id?: string }) {
  const { lm, state, chiudiSheet, mostraToast, vibra, refresh } = useLM();
  const es = id ? lm.trovaLezione(id) : undefined;
  const [testo, setTesto] = useState(es?.testo || '');
  const [verso, setVerso] = useState<'si' | 'no'>(es?.verso || 'si');
  const [forza, setForza] = useState<string>(es?.forza || 'notato');
  const [areaId, setAreaId] = useState(es?.areaId || state.areeAttive[0] || state.aree[0]?.id || 'studio');

  const salva = () => {
    if (!testo.trim()) return;
    if (es) lm.modificaLezione(es.id, { testo: testo.trim(), verso, forza, areaId });
    else lm.aggiungiLezione(testo.trim(), verso, { forza, areaId });
    vibra('success');
    mostraToast(es ? 'Scoperta aggiornata.' : 'Scoperta salvata.', { ico: 'check' });
    chiudiSheet();
    refresh();
  };

  return (
    <View style={{ gap: S.s3 }}>
      <Campo tema={tema} value={testo} onChangeText={setTesto} placeholder="Cosa hai notato su di te?" multiline />
      <View style={{ flexDirection: 'row', gap: S.s2 }}>
        <Pastiglia tema={tema} attiva={verso === 'si'} testo="Funziona" ico="funziona" onPress={() => setVerso('si')} />
        <Pastiglia tema={tema} attiva={verso === 'no'} testo="Non funziona" ico="nonFunziona" onPress={() => setVerso('no')} />
      </View>
      <View style={{ flexDirection: 'row', gap: S.s2, flexWrap: 'wrap' }}>
        {lm.FORZE_LEZIONE.map((f) => (
          <Pastiglia key={f.id} tema={tema} attiva={forza === f.id} testo={f.eti} onPress={() => setForza(f.id)} />
        ))}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.s2 }}>
        {state.aree.map((a) => (
          <Pastiglia key={a.id} tema={tema} attiva={areaId === a.id} testo={a.nome} colore={coloreDiArea(tema, a).tinta} onPress={() => setAreaId(a.id)} />
        ))}
      </ScrollView>
      <Tasto tema={tema} tipo="pieno" testo="Salva scoperta" onPress={salva} />
      {es ? <Tasto tema={tema} tipo="pericolo" ico="trash" testo="Elimina scoperta" onPress={() => { lm.rimuoviLezione(es.id); chiudiSheet(); refresh(); }} /> : null}
    </View>
  );
}

function EsempioFoglio({ tema }: { tema: Tema }) {
  const { lm, state, chiudiSheet, mostraToast, vibra, refresh } = useLM();
  return (
    <View style={{ gap: S.s3 }}>
      <Text style={{ fontSize: F.testo, color: tema.testo2, lineHeight: 22 }}>
        {state.demo
          ? 'Nell’app sono presenti 8 settimane di dati di esempio. Rimuoverli conserva i tuoi dati reali.'
          : 'Puoi caricare 8 settimane di dati realistici per esplorare tutte le schermate e i grafici.'}
      </Text>
      {state.demo ? (
        <Tasto tema={tema} tipo="pericolo" testo="Rimuovi dati di esempio" onPress={() => { lm.togliEsempio(); vibra('light'); mostraToast('Dati di esempio rimossi.', { ico: 'check' }); chiudiSheet(); refresh(); }} />
      ) : (
        <Tasto tema={tema} tipo="pieno" testo="Carica dati di esempio" onPress={() => { lm.seedDemo(); vibra('success'); mostraToast('Dati di esempio caricati.', { ico: 'sparkles' }); chiudiSheet(); refresh(); }} />
      )}
    </View>
  );
}

export function FogliHost({ tema }: { tema: Tema }) {
  const { lm, state, sheet, chiudiSheet } = useLM();
  if (!sheet) return null;

  let titolo = '';
  let contenuto: React.ReactNode = null;

  switch (sheet.tipo) {
    case 'impostazioni':
      titolo = 'Impostazioni';
      contenuto = <ImpostazioniFoglio tema={tema} />;
      break;
    case 'imp-timer':
      titolo = 'Timer';
      contenuto = <ImpTimerFoglio tema={tema} />;
      break;
    case 'sessioni':
      titolo = 'Sessioni del timer';
      contenuto = <SessioniFoglio tema={tema} />;
      break;
    case 'musica':
      titolo = 'Musica';
      contenuto = <MusicaFoglio tema={tema} />;
      break;
    case 'filtri':
      titolo = 'Filtra attività';
      contenuto = <FiltriFoglio tema={tema} />;
      break;
    case 'menu':
      titolo = 'Altro';
      contenuto = <MenuFoglio tema={tema} />;
      break;
    case 'da-abitudine':
      titolo = 'Trasforma in abitudine';
      contenuto = <DaAbitudineFoglio tema={tema} id={sheet.id} />;
      break;
    case 'quando-passo':
      titolo = 'Pianifica passo';
      contenuto = <QuandoPassoFoglio tema={tema} bid={sheet.bid} sid={sheet.sid} />;
      break;
    case 'voce-giornata':
      titolo = 'Dettagli blocco';
      contenuto = <VoceGiornataFoglio tema={tema} k={sheet.k} id={sheet.id} voceTipo={sheet.voceTipo} spuntabile={sheet.spuntabile} />;
      break;
    case 'sonno':
      titolo = 'Il sonno di stanotte';
      contenuto = <SonnoFoglio tema={tema} />;
      break;
    case 'pasti':
      titolo = 'Pasti di oggi';
      contenuto = <PastiFoglio tema={tema} />;
      break;
    case 'checkin':
      titolo = 'Check-in';
      contenuto = <CheckinVeloceFoglio tema={tema} />;
      break;
    case 'review':
      titolo = 'Riflessioni passate';
      contenuto = <ReviewFoglio tema={tema} />;
      break;
    case 'calendari':
      titolo = 'Calendari collegati';
      contenuto = <InfoBridgeFoglio tema={tema} tipo="calendari" />;
      break;
    case 'second-brain':
      titolo = 'Second brain';
      contenuto = <InfoBridgeFoglio tema={tema} tipo="second-brain" />;
      break;
    case 'timer':
      titolo = 'Scegli timer';
      contenuto = <TimerFoglio tema={tema} azioneId={sheet.azioneId} areaId={sheet.areaId} testo={sheet.testo} />;
      break;
    case 'scheda':
      titolo = sheet.isAbitudine ? 'Dettagli abitudine' : 'Dettagli attività';
      contenuto = <SchedaFoglio tema={tema} id={sheet.id} isAbitudine={sheet.isAbitudine} />;
      break;
    case 'abitudine':
      titolo = sheet.id ? 'Modifica abitudine' : 'Nuova abitudine';
      contenuto = <AbitudineFoglio tema={tema} id={sheet.id} />;
      break;
    case 'mancata':
      titolo = 'Attività non completata';
      contenuto = <MancataFoglio tema={tema} id={sheet.id} testo={sheet.testo} />;
      break;
    case 'aree':
      titolo = 'Aree';
      contenuto = <AreeFoglio tema={tema} />;
      break;
    case 'ritmo':
      titolo = 'Sonno e pasti';
      contenuto = <RitmoFoglio tema={tema} />;
      break;
    case 'aspetto':
      titolo = 'Aspetto';
      contenuto = <AspettoFoglio tema={tema} />;
      break;
    case 'promemoria':
      titolo = 'Promemoria';
      contenuto = <PromemoriaFoglio tema={tema} />;
      break;
    case 'backup':
      titolo = 'Backup e ripristino';
      contenuto = <BackupFoglio tema={tema} />;
      break;
    case 'lezione':
      titolo = sheet.id ? 'Modifica scoperta' : 'Nuova scoperta';
      contenuto = <LezioneFoglio tema={tema} id={sheet.id} />;
      break;
    case 'esempio':
      titolo = 'Dati di esempio';
      contenuto = <EsempioFoglio tema={tema} />;
      break;
    case 'guida':
      titolo = 'Primi passi';
      contenuto = (
        <View style={{ gap: S.s3 }}>
          <Text style={{ fontSize: F.testo, color: tema.testo1, lineHeight: 22 }}>
            <Text style={{ fontWeight: P.titolo }}>1. Nota rapida (+): </Text>
            salva subito ciò che ti viene in mente. Decidi dopo dove metterlo.
          </Text>
          <Text style={{ fontSize: F.testo, color: tema.testo1, lineHeight: 22 }}>
            <Text style={{ fontWeight: P.titolo }}>2. Attività: </Text>
            svuota «Da sistemare», organizza i progetti in passi in «Da fare», segui le «Abitudini».
          </Text>
          <Text style={{ fontSize: F.testo, color: tema.testo1, lineHeight: 22 }}>
            <Text style={{ fontWeight: P.titolo }}>3. Oggi: </Text>
            una sola attività alla volta in «Adesso», griglia oraria in «La giornata», routine guidate in «Rituali».
          </Text>
          <Text style={{ fontSize: F.testo, color: tema.testo1, lineHeight: 22 }}>
            <Text style={{ fontWeight: P.titolo }}>4. Andamento: </Text>
            costanza, check-in, tempo per area, Diario completo ed esperimenti in «Scoperte».
          </Text>
        </View>
      );
      break;
    case 'diagnostica': {
      titolo = 'Registro tecnico';
      const sp = lm.spazio();
      contenuto = (
        <Card tema={tema} style={{ gap: S.s2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Segno nome="terminale" dim={15} color={tema.azioneTesto} />
            <Text style={{ fontSize: F.testo, fontWeight: P.titolo, color: tema.testo1 }}>Stato locale</Text>
          </View>
          <Text style={{ fontSize: F.voce, color: tema.testo2 }}>Azioni: {state.azioni.length}</Text>
          <Text style={{ fontSize: F.voce, color: tema.testo2 }}>Note in coda: {state.inbox.length}</Text>
          <Text style={{ fontSize: F.voce, color: tema.testo2 }}>Da fare: {state.backlog.length}</Text>
          <Text style={{ fontSize: F.voce, color: tema.testo2 }}>Abitudini: {state.abitudini.length}</Text>
          <Text style={{ fontSize: F.voce, color: tema.testo2 }}>Check-in: {state.checkins.length}</Text>
          <Text style={{ fontSize: F.voce, color: tema.testo2 }}>Sessioni: {(state.sessioni || []).length}</Text>
          <Text style={{ fontSize: F.voce, color: tema.testo2 }}>Archivio: {state.archivio.length}</Text>
          <Text style={{ fontSize: F.voce, color: tema.testo2 }}>Punti di ritorno (annulla): {lm.puntiDiRitorno().length}</Text>
          <Text style={{ fontSize: F.voce, color: tema.testo2 }}>Punti XP: {state.xp}</Text>
          <Text style={{ fontSize: F.voce, color: tema.testo2 }}>Memoria usata: {Math.round(sp.mio / 1024)} KB</Text>
          <Text style={{ fontSize: F.voce, color: tema.testo2 }}>Dispositivo: {lm.idDispositivo()}</Text>
        </Card>
      );
      break;
    }
  }

  return (
    <FoglioModal tema={tema} visibile={!!sheet} titolo={titolo} onChiudi={chiudiSheet}>
      {contenuto}
    </FoglioModal>
  );
}
