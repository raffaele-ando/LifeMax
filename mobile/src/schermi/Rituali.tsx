/* RITUALI — replica 1:1 di `src/schermi/Rituali.tsx` e dei 5 corpi in `src/schermi/rituali/`. */
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLM } from '../core/store';
import { DOMANDE_CHECKIN, RITUALI, ritualeDellOra, statoRituale } from '../core/viste';
import type { Ora } from '../core/tipi/stato';
import { Card, Campo, Pastiglia, Tasto } from '../design/Componenti';
import { Segno } from '../design/Segno';
import { F, P, S } from '../design/tema';
import type { Tema } from '../design/tema';

export function Rituali({ tema }: { tema: Tema }) {
  const { lm, state, ritualeDaAprire, consumaRitualeDaAprire, mostraToast, vibra, refresh } = useLM();
  const oggiKey = lm.todayKey();
  const settKey = lm.weekKey(oggiKey);
  const oraAdesso = ritualeDellOra();

  const [aperti, setAperti] = useState<Record<string, boolean>>({});
  const [pianoTesto, setPianoTesto] = useState('');
  const [intenzione, setIntenzione] = useState(state.pianoMattina[oggiKey]?.intenzione || '');
  const [sveglia, setSveglia] = useState(lm.ritmoDi(oggiKey).sveglia || '07:30');
  const [sonno, setSonno] = useState(lm.ritmoDi(oggiKey).sonno || '23:30');
  const [prec, setPrec] = useState<'preciso' | 'circa'>('preciso');
  const [fattaDopo, setFattaDopo] = useState('');

  const [voti, setVoti] = useState({ energia: 3, focus: 3, umore: 3 });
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

  const toggle = (id: string) => setAperti((p) => ({ ...p, [id]: !p[id] }));
  const azioniOggi = lm.azioniDiOggi();
  const areeAttive = state.aree.filter((a) => state.areeAttive.includes(a.id));
  const pastiOggi = lm.ritmoDi(oggiKey).pasti || [];
  const daRimandare = azioniOggi.filter((x) => !x.done).length;

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: S.s4, paddingBottom: 96, gap: S.s3 }}>
      {RITUALI.map((r) => {
        const aperto = !!aperti[r.id];
        const st = statoRituale(lm, r.id);
        const eOra = r.id === oraAdesso;
        return (
          <Card key={r.id} tema={tema} pad={0} style={{ borderColor: eOra && !st.fatto ? tema.azioneLinea : tema.lineaDecor }}>
            <Pressable
              onPress={() => toggle(r.id)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: S.s3, padding: S.s4 }}
            >
              <Segno nome={r.ico} dim={18} color={st.fatto ? tema.successoTesto : eOra ? tema.azioneTesto : tema.testo2} />
              <Text style={{ flex: 1, fontSize: F.nome, fontWeight: P.titolo, color: tema.testo1 }}>{r.nome}</Text>
              <View style={{ alignItems: 'flex-end' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  {st.fatto ? <Segno nome="check" dim={13} color={tema.successoTesto} /> : null}
                  <Text style={{ fontSize: F.nota, fontWeight: P.forte, color: st.fatto ? tema.successoTesto : tema.testo2 }}>
                    {st.testo}
                  </Text>
                </View>
                {st.dett ? <Text style={{ fontSize: F.micro, color: tema.testo3 }}>{st.dett}</Text> : null}
              </View>
              <Segno nome="chevronGiu" ruota={aperto ? 0 : -90} dim={13} color={tema.testo3} />
            </Pressable>

            {aperto ? (
              <View style={{ padding: S.s4, paddingTop: 0, gap: S.s3 }}>
                {r.id === 'mattina' ? (
                  <>
                    <Text style={{ fontSize: F.voce, color: tema.testo2 }}>
                      {azioniOggi.length > 3
                        ? `Hai ${azioniOggi.length} attività oggi: scegline tre se vuoi meno carico.`
                        : `Scegli al massimo tre attività per oggi (${azioniOggi.length} di 3).`}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: S.s2 }}>
                      <View style={{ flex: 1 }}>
                        <Campo tema={tema} value={pianoTesto} onChangeText={setPianoTesto} placeholder="Nuova attività" />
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
                        <Pressable
                          onPress={() => {
                            a.mit = !a.mit;
                            lm.save();
                            vibra('light');
                            refresh();
                          }}
                        >
                          <Segno nome="star" dim={15} color={a.mit ? tema.oroProfondo : tema.testo3} />
                        </Pressable>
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
                        const xp = lm.salvaPianoMattina(intenzione.trim());
                        vibra('success');
                        mostraToast('Piano del giorno salvato.', { xp, ico: 'sun' });
                        refresh();
                      }}
                    />
                  </>
                ) : null}

                {r.id === 'registro' ? (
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
                    <View style={{ flexDirection: 'row', gap: S.s2 }}>
                      <Pastiglia tema={tema} attiva={prec === 'preciso'} testo="Preciso" onPress={() => setPrec('preciso')} />
                      <Pastiglia tema={tema} attiva={prec === 'circa'} testo="Più o meno" onPress={() => setPrec('circa')} />
                    </View>
                    <Tasto
                      tema={tema}
                      tipo="pieno"
                      testo="Salva orari della notte"
                      onPress={() => {
                        lm.registraNotte(oggiKey, {
                          sonno: /^\d{1,2}:\d{2}$/.test(sonno.trim()) ? (sonno.trim().padStart(5, '0') as Ora) : undefined,
                          sveglia: /^\d{1,2}:\d{2}$/.test(sveglia.trim()) ? (sveglia.trim().padStart(5, '0') as Ora) : undefined,
                          prec,
                        });
                        vibra('success');
                        mostraToast('Sonno registrato.', { ico: 'moon' });
                        refresh();
                      }}
                    />

                    {pastiOggi.length > 0 ? (
                      <View style={{ gap: S.s2, paddingTop: S.s1 }}>
                        <Text style={{ fontSize: F.nota, fontWeight: P.titolo, color: tema.testo2 }}>Pasti di oggi</Text>
                        {pastiOggi.map((p) => (
                          <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                            <Text style={{ fontSize: F.voce, color: tema.testo1 }}>{p.nome} · {p.ora}</Text>
                            <View style={{ flexDirection: 'row', gap: 6 }}>
                              <Pastiglia
                                tema={tema}
                                attiva={p.fatto === true}
                                testo="Fatto"
                                onPress={() => {
                                  lm.registraPasto(oggiKey, p.id, { fatto: true, prec: 'preciso' });
                                  refresh();
                                }}
                              />
                              <Pastiglia
                                tema={tema}
                                attiva={p.fatto === false}
                                testo="Saltato"
                                onPress={() => {
                                  lm.registraPasto(oggiKey, p.id, { fatto: false, prec: 'preciso' });
                                  refresh();
                                }}
                              />
                            </View>
                          </View>
                        ))}
                      </View>
                    ) : null}

                    <View style={{ gap: S.s2, paddingTop: S.s1 }}>
                      <Text style={{ fontSize: F.nota, fontWeight: P.titolo, color: tema.testo2 }}>
                        Altre cose fatte oggi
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

                {r.id === 'checkin' ? (
                  <>
                    {DOMANDE_CHECKIN.map((dom) => {
                      const base = lm.baselineCheckin(dom.id, 14);
                      const v = voti[dom.id];
                      return (
                        <View key={dom.id} style={{ gap: 6 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                              <Segno nome={dom.ico} dim={13} color={tema.testo2} />
                              <Text style={{ fontSize: F.voce, fontWeight: P.titolo, color: tema.testo1 }}>{dom.domanda}</Text>
                            </View>
                            {base !== null ? (
                              <Text style={{ fontSize: F.micro, color: tema.testo3 }}>di solito {base.toFixed(1)}</Text>
                            ) : null}
                          </View>
                          <View style={{ flexDirection: 'row', gap: 6 }}>
                            {[1, 2, 3, 4, 5].map((n) => {
                              const on = v === n;
                              return (
                                <Pressable
                                  key={n}
                                  onPress={() => setVoti((prev) => ({ ...prev, [dom.id]: n }))}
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
                          <Text style={{ fontSize: F.micro, color: tema.testo3 }}>{dom.ancore[v - 1]}</Text>
                        </View>
                      );
                    })}
                    <Campo tema={tema} value={contesto} onChangeText={setContesto} placeholder="Nota veloce (facoltativa)" />
                    <Tasto
                      tema={tema}
                      tipo="pieno"
                      testo="Salva check-in"
                      onPress={() => {
                        const xp = lm.registraCheckin(voti.energia, voti.focus, voti.umore, contesto.trim());
                        setContesto('');
                        vibra('success');
                        mostraToast('Check-in salvato.', { xp, ico: 'polso' });
                        refresh();
                      }}
                    />
                  </>
                ) : null}

                {r.id === 'sera' ? (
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
                    <Campo tema={tema} value={vittoria} onChangeText={setVittoria} placeholder="Cosa è andato bene oggi" multiline />
                    {vittoria.trim() ? (
                      <Tasto
                        tema={tema}
                        tipo="velato"
                        misura="mini"
                        ico="funziona"
                        testo="Salva nelle Scoperte"
                        onPress={() => {
                          lm.aggiungiLezione(vittoria.trim(), 'si', { forza: 'notato' });
                          vibra('light');
                          mostraToast('Salvata in Scoperte.', { ico: 'scoperte' });
                          refresh();
                        }}
                      />
                    ) : null}
                    <Campo tema={tema} value={blocco} onChangeText={setBlocco} placeholder="Ostacoli di oggi" multiline />
                    {daRimandare > 0 ? (
                      <Tasto
                        tema={tema}
                        tipo="secondario"
                        ico="rimanda"
                        testo={`Sposta ${daRimandare} non completate a domani`}
                        onPress={() => {
                          const domani = lm.addDays(oggiKey, 1);
                          const n = lm.rimandaNonFatte(oggiKey, domani);
                          vibra('light');
                          mostraToast(`${n} spostate a domani.`, { ico: 'calendar' });
                          refresh();
                        }}
                      />
                    ) : null}
                    <Tasto
                      tema={tema}
                      tipo="pieno"
                      testo="Concludi la giornata"
                      onPress={() => {
                        const xp = lm.salvaReviewSera({ vittoria: vittoria.trim(), blocco: blocco.trim(), shutdown: true });
                        vibra('success');
                        mostraToast('Fine giornata salvata.', { xp, ico: 'moon' });
                        refresh();
                      }}
                    />
                  </>
                ) : null}

                {r.id === 'settimana' ? (
                  <>
                    <Campo tema={tema} value={vittorieS} onChangeText={setVittorieS} placeholder="Cosa ha funzionato" multiline />
                    <Campo tema={tema} value={blocchiS} onChangeText={setBlocchiS} placeholder="Ostacoli principali" multiline />
                    <Campo tema={tema} value={imparatoS} onChangeText={setImparatoS} placeholder="Cosa hai imparato" multiline />
                    {imparatoS.trim() ? (
                      <Tasto
                        tema={tema}
                        tipo="velato"
                        misura="mini"
                        ico="scoperte"
                        testo="Salva nelle Scoperte"
                        onPress={() => {
                          lm.aggiungiLezione(imparatoS.trim(), 'si', { forza: 'ripetuto' });
                          mostraToast('Salvata in Scoperte.', { ico: 'scoperte' });
                          refresh();
                        }}
                      />
                    ) : null}
                    <Campo tema={tema} value={prossimaS} onChangeText={setProssimaS} placeholder="Priorità per la prossima settimana" multiline />
                    <Tasto
                      tema={tema}
                      tipo="pieno"
                      testo="Salva bilancio"
                      onPress={() => {
                        const xp = lm.salvaReviewSettimana({
                          vittorie: vittorieS.trim(),
                          blocchi: blocchiS.trim(),
                          imparato: imparatoS.trim(),
                          prossima: prossimaS.trim(),
                        });
                        vibra('success');
                        mostraToast('Bilancio della settimana salvato.', { xp, ico: 'bilancio' });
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
