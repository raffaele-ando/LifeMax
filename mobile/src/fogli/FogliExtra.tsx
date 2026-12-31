/* FOGLI SECONDARI — 16 dei 28 fogli di `src/fogli/porte.ts`. */
import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useLM } from '../core/store';
import { DOMANDE_CHECKIN, DURATE, fmtOre } from '../core/viste';
import { TIPI_TIMER } from '../core/timer';
import type { Giorno, GiornoSettimana, ImpostazioniTimer, NomeTimerDati, Ora } from '../core/tipi/stato';
import { Card, Campo, Etichetta, Interruttore, Pastiglia, Riga, Spunta, Tasto, Vuoto } from '../design/Componenti';
import { IlloLuna, IlloTimer } from '../design/Illustrazioni';
import { Segno } from '../design/Segno';
import { F, P, S, coloreDiArea } from '../design/tema';
import type { Tema } from '../design/tema';

export function ImpostazioniFoglio({ tema }: { tema: Tema }) {
  const { lm, state, apriSheet, chiudiSheet, setPorta, setSubPlancia, chiediConferma, mostraToast, vibra, refresh } = useLM();
  const p = state.profilo;
  const nBackup = lm.listBackups().length;
  const pred = p.timer?.predefinito;
  const musica = p.musica;

  return (
    <View style={{ gap: S.s3 }}>
      <Etichetta tema={tema} testo="Account" ico="user" />
      <Card tema={tema} pad={0}>
        <Riga tema={tema} ico="soloQui" titolo="Sincronizzazione" valore="Su questo dispositivo" ultimo />
      </Card>

      <Card tema={tema} pad={0}>
        <Riga
          tema={tema}
          ico="durata"
          titolo="Timer"
          valore={pred ? TIPI_TIMER[pred].nome : 'Chiedi sempre'}
          onPress={() => apriSheet({ tipo: 'imp-timer' })}
        />
        <Riga
          tema={tema}
          ico="cuffie"
          titolo="Musica"
          valore={musica && (musica.predefinita || Object.keys(musica.aree || {}).length) ? 'Impostata' : 'Nessuna'}
          onPress={() => apriSheet({ tipo: 'musica' })}
        />
        <Riga
          tema={tema}
          ico="palette"
          titolo="Aspetto"
          valore={p.modo === 'dark' ? 'Scuro' : p.modo === 'light' ? 'Chiaro' : 'Automatico'}
          onPress={() => apriSheet({ tipo: 'aspetto' })}
          ultimo
        />
      </Card>

      <Etichetta tema={tema} testo="I tuoi dati" ico="dati" />
      <Card tema={tema} pad={0}>
        <Riga
          tema={tema}
          ico="archivio"
          titolo="Backup e ripristino"
          valore={nBackup ? String(nBackup) : 'Nessuno'}
          onPress={() => apriSheet({ tipo: 'backup' })}
          ultimo
        />
      </Card>

      <Etichetta tema={tema} testo="Guida" ico="aiuto" />
      <Card tema={tema} pad={0}>
        <Riga tema={tema} ico="aiuto" titolo="Primi passi" onPress={() => apriSheet({ tipo: 'guida' })} />
        <Riga
          tema={tema}
          ico="atom"
          titolo="Basi scientifiche"
          onPress={() => {
            chiudiSheet();
            setSubPlancia('scienza');
            setPorta('plancia');
          }}
        />
        <Riga tema={tema} ico="terminale" titolo="Registro tecnico" onPress={() => apriSheet({ tipo: 'diagnostica' })} ultimo />
      </Card>

      <Etichetta tema={tema} testo="Dati di esempio" ico="sparkles" />
      <Card tema={tema} pad={0}>
        {lm.contaEsempio() > 0 ? (
          <Riga tema={tema} ico="sparkles" titolo="Rimuovi dati di esempio" onPress={() => apriSheet({ tipo: 'esempio' })} ultimo />
        ) : (
          <Riga
            tema={tema}
            ico="sparkles"
            titolo="Carica dati di esempio"
            ultimo
            onPress={() => {
              lm.seedDemo();
              vibra('success');
              chiudiSheet();
              mostraToast('Dati di esempio caricati.', { ico: 'sparkles' });
              refresh();
            }}
          />
        )}
      </Card>

      <Card tema={tema} pad={0}>
        <Riga
          tema={tema}
          ico="trash"
          titolo="Elimina tutti i dati"
          pericolo
          ultimo
          onPress={() => {
            chiediConferma({
              titolo: 'Elimina tutti i dati',
              messaggio: 'Tutti i dati locali verranno azzerati dopo un backup automatico.',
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
      </Card>
    </View>
  );
}

export function ImpTimerFoglio({ tema }: { tema: Tema }) {
  const { lm, state, mostraToast, vibra, refresh } = useLM();
  const r: ImpostazioniTimer = state.profilo.timer || {};
  const [pred, setPred] = useState<NomeTimerDati | ''>(r.predefinito || '');
  const [avvio, setAvvio] = useState(String(r.avvio || 5));
  const [poi, setPoi] = useState(String(r.poi || 25));
  const [blocco, setBlocco] = useState(String(r.blocco || 25));
  const [pom, setPom] = useState(String(r.pomodoro || 25));
  const [pausa, setPausa] = useState(String(r.pausa || 5));
  const [pausaLunga, setPausaLunga] = useState(String(r.pausaLunga || 15));

  const salva = () => {
    const num = (s: string, d: number) => (Number(s) > 0 ? Math.min(180, Math.round(Number(s))) : d);
    lm.load().profilo.timer = {
      predefinito: pred,
      avvio: num(avvio, 5),
      poi: num(poi, 25),
      blocco: num(blocco, 25),
      pomodoro: num(pom, 25),
      pausa: num(pausa, 5),
      pausaLunga: num(pausaLunga, 15),
    };
    lm.save();
    vibra('success');
    mostraToast('Impostazioni timer salvate.', { ico: 'durata' });
    refresh();
  };

  return (
    <View style={{ gap: S.s3 }}>
      <Text style={{ fontSize: F.voce, fontWeight: P.titolo, color: tema.testo2 }}>Timer predefinito</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.s2 }}>
        <Pastiglia tema={tema} attiva={pred === ''} testo="Chiedi sempre" onPress={() => setPred('')} />
        {(['avvio', 'blocco', 'pomodoro', 'libero'] as NomeTimerDati[]).map((k) => (
          <Pastiglia key={k} tema={tema} attiva={pred === k} testo={TIPI_TIMER[k].nome} onPress={() => setPred(k)} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: S.s2 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontSize: F.nota, color: tema.testo2 }}>Avvio (min)</Text>
          <Campo tema={tema} value={avvio} onChangeText={setAvvio} keyboardType="number-pad" />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontSize: F.nota, color: tema.testo2 }}>Poi (min)</Text>
          <Campo tema={tema} value={poi} onChangeText={setPoi} keyboardType="number-pad" />
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: S.s2 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontSize: F.nota, color: tema.testo2 }}>Sessione (min)</Text>
          <Campo tema={tema} value={blocco} onChangeText={setBlocco} keyboardType="number-pad" />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontSize: F.nota, color: tema.testo2 }}>Pomodoro (min)</Text>
          <Campo tema={tema} value={pom} onChangeText={setPom} keyboardType="number-pad" />
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: S.s2 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontSize: F.nota, color: tema.testo2 }}>Pausa corta</Text>
          <Campo tema={tema} value={pausa} onChangeText={setPausa} keyboardType="number-pad" />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontSize: F.nota, color: tema.testo2 }}>Pausa lunga (x4)</Text>
          <Campo tema={tema} value={pausaLunga} onChangeText={setPausaLunga} keyboardType="number-pad" />
        </View>
      </View>
      <Tasto tema={tema} tipo="pieno" testo="Salva timer" onPress={salva} />
    </View>
  );
}

export function SessioniFoglio({ tema }: { tema: Tema }) {
  const { lm, state, mostraToast, vibra, refresh } = useLM();
  const tutte = (state.sessioni || []).slice().sort((a, b) => b.inizio - a.inizio);
  const totMin = tutte.reduce((acc, s) => acc + (s.minuti || 0), 0);

  if (tutte.length === 0) {
    return (
      <Vuoto
        tema={tema}
        illo={<IlloTimer tema={tema} />}
        titolo="Nessuna sessione registrata."
        sotto="Quando usi il timer, i minuti vengono salvati qui automaticamente."
      />
    );
  }

  return (
    <View style={{ gap: S.s3 }}>
      <Text style={{ fontSize: F.voce, color: tema.testo2 }}>
        Totale registrato: <Text style={{ fontWeight: P.titolo, color: tema.testo1 }}>{fmtOre(totMin)}</Text> ({tutte.length} sessioni)
      </Text>
      <Card tema={tema} pad={0}>
        {tutte.slice(0, 30).map((s, idx) => (
          <View
            key={s.id}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              padding: S.s3,
              gap: S.s2,
              borderBottomWidth: idx === Math.min(tutte.length, 30) - 1 ? 0 : 1,
              borderBottomColor: tema.lineaDecor,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: F.voce, fontWeight: P.forte, color: tema.testo1 }}>{s.testo || 'Concentrazione'}</Text>
              <Text style={{ fontSize: F.micro, color: tema.testo3 }}>
                {lm.fmtShort(s.giorno)} · {s.minuti} min
              </Text>
            </View>
            <Pressable
              hitSlop={8}
              onPress={() => {
                lm.togliSessione(s.id);
                vibra('light');
                mostraToast('Sessione eliminata.', { ico: 'trash' });
                refresh();
              }}
            >
              <Segno nome="trash" dim={13} color={tema.testo3} />
            </Pressable>
          </View>
        ))}
      </Card>
    </View>
  );
}

export function MusicaFoglio({ tema }: { tema: Tema }) {
  const { lm, state, mostraToast, vibra, refresh } = useLM();
  const [url, setUrl] = useState(state.profilo.musica?.predefinita || '');
  const [conTimer, setConTimer] = useState(!!state.profilo.musica?.conTimer);

  return (
    <View style={{ gap: S.s3 }}>
      <Text style={{ fontSize: F.voce, color: tema.testo2 }}>
        Link a una playlist Spotify, YouTube o rumore bianco da ascoltare mentre lavori.
      </Text>
      <Campo tema={tema} value={url} onChangeText={setUrl} placeholder="https://..." keyboardType="url" />
      <Card tema={tema} pad={0}>
        <Riga tema={tema} titolo="Apri insieme al timer" ultimo destra={<Interruttore tema={tema} valore={conTimer} onCambia={setConTimer} />} />
      </Card>
      <View style={{ flexDirection: 'row', gap: S.s2 }}>
        <Tasto
          tema={tema}
          tipo="pieno"
          style={{ flex: 1 }}
          testo="Salva"
          onPress={() => {
            lm.load().profilo.musica = { ...(lm.load().profilo.musica || {}), predefinita: url.trim(), conTimer };
            lm.save();
            vibra('success');
            mostraToast('Musica salvata.', { ico: 'cuffie' });
            refresh();
          }}
        />
        {url.trim() ? (
          <Tasto
            tema={tema}
            tipo="tinta"
            ico="cuffie"
            testo="Apri"
            onPress={() => {
              void Linking.openURL(url.trim()).catch(() => mostraToast('Indirizzo non valido.', { ico: 'avviso' }));
            }}
          />
        ) : null}
      </View>
    </View>
  );
}

export function FiltriFoglio({ tema }: { tema: Tema }) {
  const { filtri, setFiltri, chiudiSheet } = useLM();
  return (
    <View style={{ gap: S.s3 }}>
      <Card tema={tema} pad={0}>
        <Riga
          tema={tema}
          titolo="Solo con scadenza"
          destra={<Interruttore tema={tema} valore={filtri.soloInArrivo} onCambia={(v) => setFiltri({ soloInArrivo: v })} />}
        />
        <Riga
          tema={tema}
          titolo="Solo progetti (con passi)"
          ultimo
          destra={<Interruttore tema={tema} valore={filtri.soloProgetti} onCambia={(v) => setFiltri({ soloProgetti: v })} />}
        />
      </Card>
      <Text style={{ fontSize: F.voce, fontWeight: P.titolo, color: tema.testo2 }}>Ordina per</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.s2 }}>
        <Pastiglia tema={tema} attiva={filtri.ordina === 'importanza'} testo="Importanza" onPress={() => setFiltri({ ordina: 'importanza' })} />
        <Pastiglia tema={tema} attiva={filtri.ordina === 'scadenza'} testo="Scadenza" onPress={() => setFiltri({ ordina: 'scadenza' })} />
        <Pastiglia tema={tema} attiva={filtri.ordina === 'recenti'} testo="Più recenti" onPress={() => setFiltri({ ordina: 'recenti' })} />
      </View>
      <Tasto tema={tema} tipo="pieno" testo="Applica" onPress={chiudiSheet} />
    </View>
  );
}

export function MenuFoglio({ tema }: { tema: Tema }) {
  const { setPorta, setSubOggi, setSubPlancia, apriSheet, chiudiSheet } = useLM();
  const vai = (fn: () => void) => () => {
    chiudiSheet();
    fn();
  };
  return (
    <Card tema={tema} pad={0}>
      <Riga tema={tema} ico="giornata" titolo="La giornata" onPress={vai(() => { setPorta('oggi'); setSubOggi('giornata'); })} />
      <Riga tema={tema} ico="scoperte" titolo="Scoperte" onPress={vai(() => { setPorta('plancia'); setSubPlancia('scoperte'); })} />
      <Riga tema={tema} ico="atom" titolo="Basi scientifiche" onPress={vai(() => { setPorta('plancia'); setSubPlancia('scienza'); })} />
      <Riga tema={tema} ico="user" titolo="Profilo" onPress={vai(() => setPorta('profilo'))} />
      <Riga tema={tema} ico="ingranaggio" titolo="Impostazioni" onPress={() => apriSheet({ tipo: 'impostazioni' })} ultimo />
    </Card>
  );
}

export function DaAbitudineFoglio({ tema, id }: { tema: Tema; id: string }) {
  const { lm, state, chiudiSheet, mostraToast, vibra, refresh } = useLM();
  const b = state.backlog.find((x) => x.id === id);
  const [giorni, setGiorni] = useState<GiornoSettimana[]>([1, 2, 3, 4, 5, 6, 0]);
  if (!b) return <Text style={{ color: tema.testo2 }}>Attività non trovata.</Text>;
  return (
    <View style={{ gap: S.s3 }}>
      <Text style={{ fontSize: F.testo, fontWeight: P.titolo, color: tema.testo1 }}>{b.testo}</Text>
      <Text style={{ fontSize: F.voce, color: tema.testo2 }}>Scegli i giorni in cui vuoi ripeterla.</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 4 }}>
        {([
          { d: 1, l: 'L' }, { d: 2, l: 'M' }, { d: 3, l: 'M' }, { d: 4, l: 'G' }, { d: 5, l: 'V' }, { d: 6, l: 'S' }, { d: 0, l: 'D' },
        ] as { d: GiornoSettimana; l: string }[]).map((g) => {
          const on = giorni.includes(g.d);
          return (
            <Pastiglia
              key={g.d}
              tema={tema}
              attiva={on}
              testo={g.l}
              onPress={() => setGiorni((prev) => (on ? prev.filter((x) => x !== g.d) : [...prev, g.d]))}
            />
          );
        })}
      </View>
      <Tasto
        tema={tema}
        tipo="pieno"
        testo="Trasforma in abitudine"
        onPress={() => {
          lm.backlogInAbitudine(b.id, giorni);
          vibra('success');
          mostraToast('Trasformata in abitudine.', { ico: 'refresh' });
          chiudiSheet();
          refresh();
        }}
      />
    </View>
  );
}

export function QuandoPassoFoglio({ tema, bid, sid }: { tema: Tema; bid: string; sid: string }) {
  const { lm, chiudiSheet, mostraToast, vibra, refresh } = useLM();
  const oggi = lm.todayKey();
  const giorni = Array.from({ length: 7 }, (_, i) => lm.addDays(oggi, i));
  return (
    <View style={{ gap: S.s2 }}>
      <Text style={{ fontSize: F.voce, color: tema.testo2 }}>In quale giorno vuoi pianificare questo passo?</Text>
      <Card tema={tema} pad={0}>
        {giorni.map((g, i) => (
          <Riga
            key={g}
            tema={tema}
            ico="calendar"
            titolo={i === 0 ? 'Oggi' : i === 1 ? 'Domani' : `${lm.weekdayShort(g)} ${lm.fmtShort(g)}`}
            ultimo={i === giorni.length - 1}
            onPress={() => {
              lm.pianificaPasso(bid, sid, g);
              vibra('success');
              mostraToast('Passo pianificato.', { ico: 'calendar' });
              chiudiSheet();
              refresh();
            }}
          />
        ))}
      </Card>
    </View>
  );
}

export function VoceGiornataFoglio({
  tema,
  k,
  id,
  voceTipo,
  spuntabile = true,
}: {
  tema: Tema;
  k: Giorno;
  id: string;
  voceTipo: 'azione' | 'abitudine';
  spuntabile?: boolean;
}) {
  const { lm, state, chiudiSheet, mostraToast, vibra, refresh } = useLM();
  const az = voceTipo === 'azione' ? state.azioni.find((x) => x.id === id) : undefined;
  const ab = voceTipo === 'abitudine' ? state.abitudini.find((x) => x.id === id) : undefined;
  const [oraVal, setOraVal] = useState(az?.ora || (ab ? lm.oraAbitudine(ab, k) || '' : ''));
  const [dur, setDur] = useState<number | null>(az?.durata ?? ab?.durata ?? null);

  if (!az && !ab) return <Text style={{ color: tema.testo2 }}>Elemento non trovato.</Text>;
  const fatto = az ? az.done : !!ab?.fatti[k];

  const salva = () => {
    const oraFmt = /^\d{1,2}:\d{2}$/.test(oraVal.trim()) ? (oraVal.trim().padStart(5, '0') as Ora) : null;
    if (az) {
      lm.setOraAzione(az.id, oraFmt);
      lm.setDurataAzione(az.id, dur);
    } else if (ab) {
      lm.spostaAbitudineIlGiorno(ab.id, k, oraFmt || '-');
      lm.modificaAbitudine(ab.id, { durata: dur });
    }
    vibra('success');
    mostraToast('Orario aggiornato.', { ico: 'clock' });
    chiudiSheet();
    refresh();
  };

  return (
    <View style={{ gap: S.s3 }}>
      {spuntabile ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s2 }}>
          <Spunta
            tema={tema}
            fatto={fatto}
            onPress={() => {
              if (az) lm.completaAzione(az.id);
              else if (ab) lm.completaAbitudine(ab.id, k);
              vibra('success');
              refresh();
            }}
          />
          <Text style={{ flex: 1, fontSize: F.nome, fontWeight: P.titolo, color: tema.testo1 }}>
            {az?.testo || ab?.testo}
          </Text>
        </View>
      ) : null}
      <Campo tema={tema} value={oraVal} onChangeText={setOraVal} placeholder="Ora (HH:MM, vuoto = senza orario)" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.s2 }}>
        {DURATE.map((d) => (
          <Pastiglia key={String(d.v)} tema={tema} attiva={dur === d.v} testo={d.t} onPress={() => setDur(d.v)} />
        ))}
      </ScrollView>
      <Tasto tema={tema} tipo="pieno" testo="Salva" onPress={salva} />
      {az ? (
        <Tasto
          tema={tema}
          tipo="pericolo"
          ico="trash"
          testo="Elimina"
          onPress={() => {
            lm.rimuoviAzione(az.id);
            vibra('light');
            chiudiSheet();
            refresh();
          }}
        />
      ) : null}
    </View>
  );
}

export function SonnoFoglio({ tema }: { tema: Tema }) {
  const { lm, chiudiSheet, mostraToast, vibra, refresh } = useLM();
  const k = lm.todayKey();
  const r = lm.ritmoDi(k);
  const [sonno, setSonno] = useState(r.sonno || '23:30');
  const [sveglia, setSveglia] = useState(r.sveglia || '07:30');
  const [prec, setPrec] = useState<'preciso' | 'circa'>('circa');
  return (
    <View style={{ gap: S.s3 }}>
      <View style={{ flexDirection: 'row', gap: S.s2 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontSize: F.nota, color: tema.testo2 }}>A letto</Text>
          <Campo tema={tema} value={sonno} onChangeText={setSonno} placeholder="23:30" />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontSize: F.nota, color: tema.testo2 }}>Sveglia</Text>
          <Campo tema={tema} value={sveglia} onChangeText={setSveglia} placeholder="07:30" />
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: S.s2 }}>
        <Pastiglia tema={tema} attiva={prec === 'preciso'} testo="Preciso" onPress={() => setPrec('preciso')} />
        <Pastiglia tema={tema} attiva={prec === 'circa'} testo="Più o meno" onPress={() => setPrec('circa')} />
      </View>
      <Tasto
        tema={tema}
        tipo="pieno"
        testo="Salva"
        onPress={() => {
          lm.registraNotte(k, { sonno: sonno.trim(), sveglia: sveglia.trim(), prec });
          vibra('success');
          mostraToast('Notte registrata.', { ico: 'moon' });
          chiudiSheet();
          refresh();
        }}
      />
    </View>
  );
}

export function PastiFoglio({ tema }: { tema: Tema }) {
  const { lm, chiudiSheet, mostraToast, vibra, refresh } = useLM();
  const k = lm.todayKey();
  const pasti = lm.ritmoDi(k).pasti || [];
  return (
    <View style={{ gap: S.s3 }}>
      {pasti.map((p) => (
        <Card key={p.id} tema={tema} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ fontSize: F.testo, fontWeight: P.forte, color: tema.testo1 }}>{p.nome} · {p.ora}</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Pastiglia tema={tema} attiva={p.fatto === true} testo="Fatto" onPress={() => { lm.registraPasto(k, p.id, { fatto: true }); refresh(); }} />
            <Pastiglia tema={tema} attiva={p.fatto === false} testo="Saltato" onPress={() => { lm.registraPasto(k, p.id, { fatto: false }); refresh(); }} />
          </View>
        </Card>
      ))}
      <Tasto
        tema={tema}
        tipo="pieno"
        testo="Chiudi"
        onPress={() => {
          vibra('light');
          mostraToast('Pasti aggiornati.', { ico: 'utensils' });
          chiudiSheet();
        }}
      />
    </View>
  );
}

export function CheckinVeloceFoglio({ tema }: { tema: Tema }) {
  const { lm, chiudiSheet, mostraToast, vibra, refresh } = useLM();
  const [voti, setVoti] = useState({ energia: 3, focus: 3, umore: 3 });
  return (
    <View style={{ gap: S.s3 }}>
      {DOMANDE_CHECKIN.map((d) => {
        const base = lm.baselineCheckin(d.id, 14);
        const val = voti[d.id];
        return (
          <View key={d.id} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: F.voce, fontWeight: P.titolo, color: tema.testo1 }}>{d.domanda}</Text>
              {base !== null ? <Text style={{ fontSize: F.micro, color: tema.testo3 }}>di solito {base.toFixed(1)}</Text> : null}
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable
                  key={n}
                  onPress={() => setVoti((p) => ({ ...p, [d.id]: n }))}
                  style={{
                    flex: 1,
                    height: 44,
                    borderRadius: tema.r.r2,
                    backgroundColor: val === n ? tema.azioneTenue : tema.superficie2,
                    borderWidth: val === n ? 2 : 1,
                    borderColor: val === n ? tema.azioneLinea : tema.lineaDecor,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ fontSize: F.nome, fontWeight: P.titolo, color: val === n ? tema.azioneTesto : tema.testo1 }}>{n}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={{ fontSize: F.micro, color: tema.testo3 }}>{d.ancore[val - 1]}</Text>
          </View>
        );
      })}
      <Tasto
        tema={tema}
        tipo="pieno"
        testo="Salva check-in"
        onPress={() => {
          const xp = lm.registraCheckin(voti.energia, voti.focus, voti.umore, '');
          vibra('success');
          mostraToast('Check-in salvato.', { xp, ico: 'polso' });
          chiudiSheet();
          refresh();
        }}
      />
    </View>
  );
}

export function ReviewFoglio({ tema }: { tema: Tema }) {
  const { lm } = useLM();
  const lista = lm.tutteLeReview();
  if (!lista.length) {
    return (
      <Vuoto
        tema={tema}
        illo={<IlloLuna tema={tema} />}
        titolo="Nessuna riflessione salvata."
        sotto="Quando completi un Piano del giorno, Fine giornata o Bilancio settimanale, lo ritrovi qui."
      />
    );
  }
  return (
    <View style={{ gap: S.s3 }}>
      {lista.map((r, idx) => (
        <Card key={`${r.k}-${r.tipo}-${idx}`} tema={tema} style={{ gap: S.s2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Segno nome={r.ico} dim={13} color={tema.azioneTesto} />
            <Text style={{ fontSize: F.nota, fontWeight: P.titolo, color: tema.testo2 }}>{r.quando}</Text>
          </View>
          {r.campi.map((c) => (
            <View key={c.eti}>
              <Text style={{ fontSize: F.micro, fontWeight: P.titolo, color: tema.testo3 }}>{c.eti}</Text>
              <Text style={{ fontSize: F.voce, color: tema.testo1, lineHeight: 20 }}>{c.val}</Text>
            </View>
          ))}
        </Card>
      ))}
    </View>
  );
}

export function InfoBridgeFoglio({ tema, tipo }: { tema: Tema; tipo: 'calendari' | 'second-brain' }) {
  const { state } = useLM();
  const isCal = tipo === 'calendari';
  const col = isCal
    ? Object.values(state.profilo.calendari || {}).some((c) => c?.collegato)
    : !!state.profilo.ponte?.collegato;
  return (
    <View style={{ gap: S.s3 }}>
      <Card tema={tema} style={{ gap: S.s2 }}>
        <Text style={{ fontSize: F.testo, fontWeight: P.titolo, color: tema.testo1 }}>
          {col ? 'Collegamento attivo nei dati' : 'Gestione da app web'}
        </Text>
        <Text style={{ fontSize: F.voce, color: tema.testo2, lineHeight: 21 }}>
          {isCal
            ? 'La sincronizzazione OAuth con Google Calendar e Outlook passa dal browser su lifemax.theproject.world. Questa versione APK conserva e mostra gli impegni già esportati o importati nel backup.'
            : 'Il collegamento al Second brain si configura dal browser. Tutti i dati esportati in JSON sono compatibili 1:1 con l’app web.'}
        </Text>
      </Card>
      <Tasto
        tema={tema}
        tipo="tinta"
        testo="Apri versione web"
        onPress={() => {
          void Linking.openURL('https://lifemax.theproject.world');
        }}
      />
    </View>
  );
}

export function ColoreDot({ tema, areaId }: { tema: Tema; areaId: string }) {
  const { state } = useLM();
  const ar = state.aree.find((a) => a.id === areaId);
  return <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: coloreDiArea(tema, ar).tinta }} />;
}
