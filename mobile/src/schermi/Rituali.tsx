/* RITUALI — 5 momenti a fisarmonica: Piano del giorno, Sonno e pasti,
   Check-in, Fine giornata, Bilancio della settimana. */
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLM } from '../core/store';
import type { NomeSegno } from '../core/icone';
import type { Ora } from '../core/tipi/stato';
import { Card, Campo, Pastiglia, Tasto } from '../design/Componenti';
import { Segno } from '../design/Segno';
import { F, P, S } from '../design/tema';
import type { Tema } from '../design/tema';

type RitId = 'mattina' | 'registro' | 'checkin' | 'sera' | 'settimana';

const DEFINIZIONI: { id: RitId; nome: string; ico: NomeSegno }[] = [
  { id: 'mattina', nome: 'Piano del giorno', ico: 'sun' },
  { id: 'registro', nome: 'Sonno e pasti', ico: 'ritmo' },
  { id: 'checkin', nome: 'Check-in', ico: 'polso' },
  { id: 'sera', nome: 'Fine giornata', ico: 'moon' },
  { id: 'settimana', nome: 'Bilancio della settimana', ico: 'calendar' },
];

function Scala5({
  tema,
  valore,
  onScelta,
}: {
  tema: Tema;
  valore: number;
  onScelta: (v: number) => void;
}) {
  return (
    <View style={{ flexDirection: 'row', gap: S.s2 }}>
      {[1, 2, 3, 4, 5].map((n) => {
        const on = valore === n;
        return (
          <Pressable
            key={n}
            onPress={() => onScelta(n)}
            style={{
              flex: 1,
              height: 44,
              borderRadius: tema.r.r2,
              backgroundColor: on ? tema.azioneTenue : tema.superficie2,
              borderWidth: on ? 2 : 1,
              borderColor: on ? tema.azioneLinea : tema.lineaDecor,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: F.nome, fontWeight: P.titolo, color: on ? tema.azioneTesto : tema.testo1 }}>{n}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Rituali({ tema }: { tema: Tema }) {
  const { lm, state, ritualeDaAprire, consumaRitualeDaAprire, mostraToast, vibra, refresh } = useLM();
  const oggiKey = lm.todayKey();
  const settKey = lm.weekKey(oggiKey);

  const [aperti, setAperti] = useState<Record<string, boolean>>({});
  const [pianoTesto, setPianoTesto] = useState('');
  const [intenzione, setIntenzione] = useState(state.pianoMattina[oggiKey]?.intenzione || '');
  const [sveglia, setSveglia] = useState(lm.ritmoDi(oggiKey).sveglia || '07:30');
  const [sonno, setSonno] = useState(lm.ritmoDi(oggiKey).sonno || '23:30');
  const [fattaDopo, setFattaDopo] = useState('');

  const [energia, setEnergia] = useState(3);
  const [focus, setFocus] = useState(3);
  const [umore, setUmore] = useState(3);
  const [contesto, setContesto] = useState('');

  const revSera = state.reviewSera[oggiKey];
  const [vittoria, setVittoria] = useState(revSera?.vittoria || '');
  const [blocco, setBlocco] = useState(revSera?.blocco || '');

  const revSett = state.reviewSettimana[settKey];
  const [vittorieS, setVittorieS] = useState(revSett?.vittorie || '');
  const [blocchiS, setBlocchiS] = useState(revSett?.blocchi || '');
  const [imparatoS, setImparatoS] = useState(revSett?.imparato || '');
  const [prossimaS, setProssimaS] = useState(revSett?.prossima || '');

  useEffect(() => {
    if (ritualeDaAprire) {
      setAperti((prev) => ({ ...prev, [ritualeDaAprire]: true }));
      consumaRitualeDaAprire();
    }
  }, [ritualeDaAprire, consumaRitualeDaAprire]);

  const toggle = (id: RitId) => setAperti((p) => ({ ...p, [id]: !p[id] }));

  const statoDi = (id: RitId): { fatto: boolean; testo: string } => {
    if (id === 'mattina') {
      const ok = !!state.pianoMattina[oggiKey]?.compilato;
      const n = lm.azioniDiOggi().length;
      return { fatto: ok, testo: ok ? 'Completato' : n > 0 ? `${n} attività` : 'Da fare' };
    }
    if (id === 'registro') {
      const r = state.ritmoGiorno[oggiKey];
      return { fatto: !!r?.sveglia, testo: r?.sveglia ? `Sveglia ${r.sveglia}` : 'Da registrare' };
    }
    if (id === 'checkin') {
      const n = state.checkins.filter((c) => c.data === oggiKey).length;
      return { fatto: n > 0, testo: n > 0 ? `${n} oggi` : '10 secondi' };
    }
    if (id === 'sera') {
      return { fatto: !!state.reviewSera[oggiKey], testo: state.reviewSera[oggiKey] ? 'Completata' : 'Da fare' };
    }
    return { fatto: !!state.reviewSettimana[settKey], testo: state.reviewSettimana[settKey] ? 'Completato' : 'Settimanale' };
  };

  const baseE = lm.baselineCheckin('energia', 14);
  const baseF = lm.baselineCheckin('focus', 14);
  const baseU = lm.baselineCheckin('umore', 14);
  const azioniOggi = lm.azioniDiOggi();
  const areeAttive = state.aree.filter((a) => state.areeAttive.includes(a.id));

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: S.s4, paddingBottom: 110, gap: S.s3 }}>
      {DEFINIZIONI.map((def) => {
        const aperto = !!aperti[def.id];
        const st = statoDi(def.id);
        return (
          <Card key={def.id} tema={tema} pad={0}>
            <Pressable
              onPress={() => toggle(def.id)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: S.s3,
                padding: S.s4,
              }}
            >
              <Segno nome={def.ico} dim={18} color={st.fatto ? tema.successoTesto : tema.azioneTesto} />
              <Text style={{ flex: 1, fontSize: F.nome, fontWeight: P.titolo, color: tema.testo1 }}>{def.nome}</Text>
              <Text style={{ fontSize: F.nota, fontWeight: P.forte, color: st.fatto ? tema.successoTesto : tema.testo3 }}>
                {st.testo}
              </Text>
              <Segno nome="chevronGiu" ruota={aperto ? 0 : -90} dim={13} color={tema.testo3} />
            </Pressable>

            {aperto ? (
              <View style={{ padding: S.s4, paddingTop: 0, gap: S.s3 }}>
                {def.id === 'mattina' ? (
                  <>
                    <Text style={{ fontSize: F.voce, color: tema.testo2 }}>
                      Scegli al massimo tre attività per oggi ({azioniOggi.length}/3).
                    </Text>
                    <View style={{ flexDirection: 'row', gap: S.s2 }}>
                      <View style={{ flex: 1 }}>
                        <Campo tema={tema} value={pianoTesto} onChangeText={setPianoTesto} placeholder="Aggiungi attività" />
                      </View>
                      <Tasto
                        tema={tema}
                        tipo="tinta"
                        ico="plus"
                        onPress={() => {
                          if (!pianoTesto.trim()) return;
                          const areaId = state.areeAttive[0] ?? state.aree[0]?.id ?? 'studio';
                          lm.aggiungiAzione(pianoTesto.trim(), areaId, { mit: lm.serveMit() });
                          setPianoTesto('');
                          vibra('light');
                          refresh();
                        }}
                      />
                    </View>
                    {azioniOggi.map((a) => (
                      <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: S.s2 }}>
                        <Segno nome={a.mit ? 'star' : 'check'} dim={13} color={a.mit ? tema.oroProfondo : tema.testo3} />
                        <Text style={{ flex: 1, fontSize: F.testo, color: tema.testo1 }}>{a.testo}</Text>
                      </View>
                    ))}
                    <Campo
                      tema={tema}
                      value={intenzione}
                      onChangeText={setIntenzione}
                      placeholder="Se, allora: es. alle 9 alla scrivania apro il quaderno"
                      multiline
                    />
                    <Tasto
                      tema={tema}
                      tipo="pieno"
                      testo="Salva piano del giorno"
                      onPress={() => {
                        lm.salvaPianoMattina(intenzione.trim());
                        vibra('success');
                        mostraToast('Piano del giorno salvato.', { ico: 'sun' });
                        refresh();
                      }}
                    />
                  </>
                ) : null}

                {def.id === 'registro' ? (
                  <>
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
                    <Tasto
                      tema={tema}
                      tipo="pieno"
                      testo="Salva orari della notte"
                      onPress={() => {
                        lm.registraNotte(oggiKey, {
                          sonno: /^\d{1,2}:\d{2}$/.test(sonno.trim()) ? (sonno.trim().padStart(5, '0') as Ora) : undefined,
                          sveglia: /^\d{1,2}:\d{2}$/.test(sveglia.trim()) ? (sveglia.trim().padStart(5, '0') as Ora) : undefined,
                          prec: 'preciso',
                        });
                        vibra('success');
                        mostraToast('Sonno registrato.', { ico: 'moon' });
                        refresh();
                      }}
                    />
                    <View style={{ gap: S.s2, paddingTop: S.s2 }}>
                      <Text style={{ fontSize: F.nota, fontWeight: P.titolo, color: tema.testo2 }}>
                        Attività già fatta fuori dall’app
                      </Text>
                      <View style={{ flexDirection: 'row', gap: S.s2 }}>
                        <View style={{ flex: 1 }}>
                          <Campo tema={tema} value={fattaDopo} onChangeText={setFattaDopo} placeholder="Es. corsa 20 minuti" />
                        </View>
                        <Tasto
                          tema={tema}
                          tipo="tinta"
                          testo="Segna"
                          onPress={() => {
                            if (!fattaDopo.trim()) return;
                            const areaId = state.areeAttive[0] ?? state.aree[0]?.id ?? 'studio';
                            lm.registraFatta(fattaDopo.trim(), areaId, { data: oggiKey });
                            setFattaDopo('');
                            vibra('success');
                            mostraToast('Attività recuperata nel diario.', { ico: 'check' });
                            refresh();
                          }}
                        />
                      </View>
                    </View>
                  </>
                ) : null}

                {def.id === 'checkin' ? (
                  <>
                    <View style={{ gap: 6 }}>
                      <Text style={{ fontSize: F.voce, fontWeight: P.titolo, color: tema.testo1 }}>
                        Energia{baseE !== null ? ` (di solito ${baseE.toFixed(1)})` : ''}
                      </Text>
                      <Scala5 tema={tema} valore={energia} onScelta={setEnergia} />
                    </View>
                    <View style={{ gap: 6 }}>
                      <Text style={{ fontSize: F.voce, fontWeight: P.titolo, color: tema.testo1 }}>
                        Concentrazione{baseF !== null ? ` (di solito ${baseF.toFixed(1)})` : ''}
                      </Text>
                      <Scala5 tema={tema} valore={focus} onScelta={setFocus} />
                    </View>
                    <View style={{ gap: 6 }}>
                      <Text style={{ fontSize: F.voce, fontWeight: P.titolo, color: tema.testo1 }}>
                        Umore{baseU !== null ? ` (di solito ${baseU.toFixed(1)})` : ''}
                      </Text>
                      <Scala5 tema={tema} valore={umore} onScelta={setUmore} />
                    </View>
                    <Campo tema={tema} value={contesto} onChangeText={setContesto} placeholder="Nota veloce (facoltativa)" />
                    <Tasto
                      tema={tema}
                      tipo="pieno"
                      testo="Salva check-in"
                      onPress={() => {
                        lm.registraCheckin(energia, focus, umore, contesto.trim());
                        setContesto('');
                        vibra('success');
                        mostraToast('Check-in salvato (+3 punti).', { ico: 'polso' });
                        refresh();
                      }}
                    />
                  </>
                ) : null}

                {def.id === 'sera' ? (
                  <>
                    <View style={{ gap: S.s2 }}>
                      <Text style={{ fontSize: F.voce, fontWeight: P.titolo, color: tema.testo2 }}>Voto alle aree di oggi</Text>
                      {areeAttive.map((ar) => {
                        const val = state.valutazioni[oggiKey]?.[ar.id] || 0;
                        return (
                          <View key={ar.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: S.s2 }}>
                            <Text style={{ flex: 1, fontSize: F.voce, color: tema.testo1 }}>{ar.nome}</Text>
                            <View style={{ flexDirection: 'row', gap: 4 }}>
                              {[1, 2, 3, 4, 5].map((n) => (
                                <Pastiglia
                                  key={n}
                                  tema={tema}
                                  attiva={val === n}
                                  testo={String(n)}
                                  onPress={() => {
                                    lm.valutaArea(ar.id, n);
                                    vibra('light');
                                    refresh();
                                  }}
                                />
                              ))}
                            </View>
                          </View>
                        );
                      })}
                    </View>
                    <Campo tema={tema} value={vittoria} onChangeText={setVittoria} placeholder="Una cosa andata bene oggi" multiline />
                    <Campo tema={tema} value={blocco} onChangeText={setBlocco} placeholder="Cosa ti ha bloccato oggi" multiline />
                    <Tasto
                      tema={tema}
                      tipo="pieno"
                      testo="Concludi la giornata"
                      onPress={() => {
                        lm.salvaReviewSera({ vittoria: vittoria.trim(), blocco: blocco.trim(), shutdown: true });
                        vibra('success');
                        mostraToast('Fine giornata salvata.', { ico: 'moon' });
                        refresh();
                      }}
                    />
                  </>
                ) : null}

                {def.id === 'settimana' ? (
                  <>
                    <Campo tema={tema} value={vittorieS} onChangeText={setVittorieS} placeholder="Vittorie della settimana" multiline />
                    <Campo tema={tema} value={blocchiS} onChangeText={setBlocchiS} placeholder="Blocchi principali" multiline />
                    <Campo tema={tema} value={imparatoS} onChangeText={setImparatoS} placeholder="Cosa hai imparato" multiline />
                    <Campo tema={tema} value={prossimaS} onChangeText={setProssimaS} placeholder="Priorità per la prossima settimana" multiline />
                    <Tasto
                      tema={tema}
                      tipo="pieno"
                      testo="Salva bilancio"
                      onPress={() => {
                        lm.salvaReviewSettimana({ vittorie: vittorieS.trim(), blocchi: blocchiS.trim(), imparato: imparatoS.trim(), prossima: prossimaS.trim() });
                        vibra('success');
                        mostraToast('Bilancio della settimana salvato.', { ico: 'calendar' });
                        refresh();
                      }}
                    />
                  </>
                ) : null}
              </View>
            ) : null}
          </Card>
        );
      })}
    </ScrollView>
  );
}
