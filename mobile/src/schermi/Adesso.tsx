/* ADESSO — replica 1:1 di `src/schermi/Adesso.tsx`, `adesso/Testata.tsx`,
   `adesso/Scheda.tsx` e `adesso/Spina.tsx`. */
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLM } from '../core/store';
import { fmtCrono, timerProgresso, timerResta } from '../core/timer';
import {
  GIORNI_NOMI,
  GIORNI_ORD,
  MESI_NOMI,
  cosaAdesso,
  ritualeDellOra,
  statoRituale,
  statoScena,
} from '../core/viste';
import type { NomeSegno } from '../core/icone';
import type { Azione, GiornoSettimana } from '../core/tipi/stato';
import { Card, Campo, Etichetta, SegnoArea, Spunta, Tasto, Vuoto } from '../design/Componenti';
import { AnelloProgresso } from '../design/Grafici';
import { IlloSole, IlloTramonto } from '../design/Illustrazioni';
import { Segno } from '../design/Segno';
import { F, P, S, SERIF, coloreDiArea } from '../design/tema';
import type { Tema } from '../design/tema';

const RITI: Record<string, [NomeSegno, string, string]> = {
  mattina: ['sun', 'Piano del giorno', 'Circa 1 minuto'],
  checkin: ['polso', 'Check-in', 'Circa 10 secondi'],
  sera: ['moon', 'Fine giornata', 'Circa 2 minuti'],
};

const NOMI_BREVE = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];

export function Adesso({ tema }: { tema: Tema }) {
  const {
    lm,
    state,
    nowMs,
    timerVivo,
    fuocoScelto,
    setFuocoScelto,
    altreAperte,
    toggleAltreAperte,
    apriRituale,
    setPorta,
    apriSheet,
    apriConcentrazione,
    mostraToast,
    vibra,
    refresh,
  } = useLM();
  const [nuova, setNuova] = useState('');

  const forma = state.profilo.forma || 'poi';
  const casa = forma === 'poi';
  const a = cosaAdesso(lm, fuocoScelto);
  const q = a.azione;
  const oggi = lm.azioniDiOggi();
  const tot = oggi.length;
  const fatte = oggi.filter((x) => x.done).length;
  const serie = lm.streak().corrente;
  const restano = oggi.filter((x) => !x.done && (!q || x.id !== q.id));
  const areaDi = (id: string) => state.aree.find((x) => x.id === id) ?? state.aree[0];

  const ritId = ritualeDellOra();
  const ritDef = RITI[ritId];
  const gia = q ? '' : tot ? 'sera' : 'mattina';
  const d = new Date();
  const dataOggi = `${GIORNI_NOMI[d.getDay()]} ${d.getDate()} ${MESI_NOMI[d.getMonth()]}`;

  const fattoAdesso = () => {
    if (!q) return;
    const ab = q.tipo === 'abitudine';
    const xp = ab ? lm.completaAbitudine(q.id, lm.todayKey()) : lm.completaAzione(q.id);
    if (fuocoScelto === q.id) setFuocoScelto(null);
    vibra('success');
    mostraToast(
      ab ? 'Abitudine completata.' : q.mit ? 'Hai completato l’attività più importante di oggi.' : 'Attività completata.',
      { xp, ico: ab ? 'refresh' : q.mit ? 'star' : 'check' },
    );
    refresh();
  };

  const nonAdesso = () => {
    if (!q) return;
    const ab = q.tipo === 'abitudine';
    if (fuocoScelto === q.id) setFuocoScelto(null);
    if (ab) lm.saltaGiornoAbitudine(q.id, lm.todayKey());
    else lm.rimandaAzione(q.id);
    vibra('light');
    mostraToast(ab ? 'Abitudine saltata per oggi.' : 'Attività rimandata.', { ico: ab ? 'salta' : 'rimanda' });
    refresh();
  };

  const aggiungiRapida = () => {
    const t = nuova.trim();
    if (!t) return;
    const areaId = state.profilo.areaNuova && state.profilo.areaNuova !== '-' ? state.profilo.areaNuova : state.areeAttive[0] || state.aree[0]?.id || 'studio';
    lm.aggiungiAzione(t, areaId, { mit: lm.serveMit() });
    setNuova('');
    vibra('light');
    refresh();
  };

  const spuntaRiga = (az: Azione) => {
    const xp = lm.completaAzione(az.id);
    vibra('success');
    mostraToast('Attività completata.', { xp, ico: 'check' });
    refresh();
  };

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: S.s4, paddingBottom: 96, gap: S.s4 }}>
      {/* Testata della casa (src/schermi/adesso/Testata.tsx) */}
      <View style={{ gap: S.s3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: S.s3 }}>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={{ fontSize: F.grande, fontWeight: P.display, color: tema.testo1 }}>{dataOggi}</Text>
            {tot > 0 ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s2 }}>
                <View style={{ width: 96, height: 6, borderRadius: 3, backgroundColor: tema.superficie3, overflow: 'hidden' }}>
                  <View
                    style={{
                      width: `${Math.round((fatte / tot) * 100)}%`,
                      height: '100%',
                      borderRadius: 3,
                      backgroundColor: fatte === tot ? tema.successoPieno : tema.azione,
                    }}
                  />
                </View>
                <Text style={{ fontSize: F.nota, fontWeight: P.titolo, color: tema.testo2 }}>
                  {fatte} di {tot} fatte
                </Text>
              </View>
            ) : null}
          </View>
          {serie > 0 ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                backgroundColor: tema.oroTenue,
                borderRadius: tema.r.tondo,
                paddingHorizontal: S.s3,
                paddingVertical: 6,
              }}
            >
              <Segno nome="flame" dim={15} color={tema.oroProfondo} />
              <Text style={{ fontSize: F.testo, fontWeight: P.display, color: tema.testo1 }}>{serie}</Text>
              <Text style={{ fontSize: F.micro, color: tema.testo2 }}>giorni</Text>
            </View>
          ) : null}
        </View>

        {ritDef && ritId !== gia && !statoRituale(lm, ritId).fatto ? (
          <Pressable
            onPress={() => apriRituale(ritId)}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: S.s3,
              backgroundColor: tema.superficie1,
              borderRadius: tema.r.r3,
              borderWidth: 1,
              borderColor: tema.lineaDecor,
              padding: S.s3,
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <View style={{ width: 38, height: 38, borderRadius: tema.r.r2, backgroundColor: tema.azioneTenue, alignItems: 'center', justifyContent: 'center' }}>
              <Segno nome={ritDef[0]} dim={18} color={tema.azioneTesto} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: F.testo, fontWeight: P.titolo, color: tema.testo1 }}>{ritDef[1]}</Text>
              <Text style={{ fontSize: F.nota, color: tema.testo2 }}>{ritDef[2]}</Text>
            </View>
            <Segno nome="arrowRight" dim={15} color={tema.testo3} />
          </Pressable>
        ) : null}
      </View>

      {/* Vuota o finita */}
      {!q ? (
        <View style={{ gap: S.s3 }}>
          <Vuoto
            tema={tema}
            illo={tot > 0 ? <IlloTramonto tema={tema} /> : <IlloSole tema={tema} />}
            titolo={tot > 0 ? 'Hai completato tutte le attività di oggi.' : 'Cosa fai oggi?'}
            azione={
              tot > 0 ? (
                <Tasto tema={tema} tipo="pieno" misura="grande" ico="moon" testo="Fine giornata" onPress={() => apriRituale('sera')} />
              ) : (
                <Tasto tema={tema} tipo="pieno" misura="grande" ico="sun" testo="Piano del giorno" onPress={() => apriRituale('mattina')} />
              )
            }
          />
          {tot === 0 ? (
            <Tasto tema={tema} tipo="velato" misura="mini" ico="lista" testo="Scegli dalle attività" onPress={() => setPorta('inbox')} />
          ) : null}
          <View style={{ flexDirection: 'row', gap: S.s2 }}>
            <View style={{ flex: 1 }}>
              <Campo tema={tema} value={nuova} onChangeText={setNuova} placeholder="Nuova attività" onSubmitEditing={aggiungiRapida} />
            </View>
            <Tasto tema={tema} tipo="tinta" ico="plus" onPress={aggiungiRapida} style={{ width: 44, paddingHorizontal: 0 }} />
          </View>
        </View>
      ) : forma === 'spina' ? (
        /* FORMA SPINA (src/schermi/adesso/Spina.tsx) */
        <View style={{ gap: S.s3 }}>
          {oggi.filter((x) => x.done).slice(-2).map((x) => (
            <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: S.s3, opacity: 0.65 }}>
              <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: tema.successoPieno }} />
              <Text style={{ flex: 1, fontSize: F.voce, color: tema.testo2, textDecorationLine: 'line-through' }}>{x.testo}</Text>
              {x.ora ? <Text style={{ fontSize: F.micro, color: tema.testo3 }}>{x.ora}</Text> : null}
            </View>
          ))}
          <Card tema={tema} style={{ borderColor: tema.azioneLinea, borderWidth: 2, gap: S.s3 }}>
            <Text style={{ fontSize: F.nota, fontWeight: P.titolo, color: coloreDiArea(tema, areaDi(q.areaId)).testo }}>
              {areaDi(q.areaId)?.nome}
            </Text>
            <Text style={{ fontSize: F.grande, color: tema.testo1 }}>
              <Text style={{ fontWeight: P.display }}>{q.testo.split(/\s+/)[0]} </Text>
              <Text style={{ fontStyle: 'italic' }}>{q.testo.split(/\s+/).slice(1).join(' ')}</Text>
            </Text>
            {q.ifThen ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Segno nome="ancora" dim={13} color={tema.testo2} />
                <Text style={{ fontSize: F.voce, color: tema.testo2 }}>{q.ifThen}</Text>
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', gap: S.s2 }}>
              <Tasto
                tema={tema}
                tipo={a.stato === 'programmata' ? 'pieno' : 'chiude'}
                misura="grande"
                ico={a.stato === 'programmata' ? 'adesso' : 'check'}
                testo={a.stato === 'programmata' ? 'Inizia adesso' : 'Fatto'}
                style={{ flex: 1 }}
                onPress={a.stato === 'programmata' ? () => setFuocoScelto(q.id) : fattoAdesso}
              />
              <Tasto
                tema={tema}
                tipo="tinta"
                ico="play"
                onPress={() => apriSheet({ tipo: 'timer', azioneId: q.id, areaId: q.areaId, testo: q.testo })}
              />
              <Tasto tema={tema} tipo="secondario" ico={q.tipo === 'abitudine' ? 'salta' : 'rimanda'} onPress={nonAdesso} />
            </View>
          </Card>
          {restano.map((x) => (
            <Pressable
              key={x.id}
              onPress={() => setFuocoScelto(x.id)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: S.s3, paddingVertical: 6 }}
            >
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: tema.lineaDecorForte }} />
              <Text style={{ flex: 1, fontSize: F.voce, color: tema.testo2 }}>{x.testo}</Text>
              {x.ora ? <Text style={{ fontSize: F.micro, color: tema.testo3 }}>{x.ora}</Text> : null}
            </Pressable>
          ))}
        </View>
      ) : (
        /* FORMA SCHEDA / POI (src/schermi/adesso/Scheda.tsx) */
        <>
          {(() => {
            const st = statoScena(lm, a, q);
            const ar = areaDi(q.areaId);
            const ab = q.tipo === 'abitudine';
            const dopo = a.stato === 'programmata';
            const conTimer = !!(timerVivo && timerVivo.azioneId === q.id);
            const h = ab ? state.abitudini.find((x) => x.id === q.id) : undefined;
            const gg = h?.giorni || [];
            const giornoOggi = new Date().getDay() as GiornoSettimana;

            return (
              <Card tema={tema} style={{ gap: S.s4 }}>
                {/* focus-stato: barra proporzionale + icona + dettaglio */}
                <View style={{ gap: 6 }}>
                  <View style={{ height: 4, borderRadius: 2, backgroundColor: tema.superficie2, overflow: 'hidden' }}>
                    <View
                      style={{
                        width: `${st.barra === 'dopo' || st.barra === 'libera' ? 100 : Math.round(st.quota * 100)}%`,
                        height: '100%',
                        borderRadius: 2,
                        backgroundColor:
                          st.cls === 'ora'
                            ? tema.azione
                            : st.cls === 'ritardo'
                              ? tema.testo3
                              : st.cls === 'mit'
                                ? tema.oroProfondo
                                : tema.lineaDecorForte,
                        opacity: st.barra === 'dopo' || st.barra === 'libera' ? 0.45 : 1,
                      }}
                    />
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    {ab ? <Segno nome="refresh" dim={13} color={tema.testo2} /> : null}
                    {st.ico ? <Segno nome={st.ico} dim={13} color={st.cls === 'ora' ? tema.azioneTesto : tema.testo2} /> : null}
                    <Text style={{ fontSize: F.nota, fontWeight: P.titolo, color: st.cls === 'ora' ? tema.azioneTesto : tema.testo2 }}>
                      {st.parola}
                    </Text>
                    {!casa || !/nessun orario|prima delle altre/i.test(st.dett) ? (
                      <Text style={{ fontSize: F.nota, color: tema.testo3 }}>· {st.dett}</Text>
                    ) : null}
                  </View>
                </View>

                {/* focus-didascalia: area + Torna al programma */}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s2, flexWrap: 'wrap' }}>
                  <SegnoArea tema={tema} area={ar} />
                  {a.stato === 'scelta' ? (
                    <Pressable onPress={() => setFuocoScelto(null)}>
                      <Text style={{ fontSize: F.nota, fontWeight: P.titolo, color: tema.azioneTesto }}>· Torna al programma</Text>
                    </Pressable>
                  ) : null}
                </View>

                {/* Anello timer attivo inline */}
                {conTimer && timerVivo ? (
                  <Pressable onPress={apriConcentrazione} style={{ alignItems: 'center', paddingVertical: S.s2 }}>
                    <AnelloProgresso
                      dim={160}
                      spessore={8}
                      progresso={timerProgresso(timerVivo, nowMs)}
                      colore={timerVivo.inPausa || timerVivo.fermoDa ? tema.timerAnelloPausa : tema.azione}
                      traccia={tema.superficie2}
                    >
                      <Text style={{ fontFamily: SERIF, fontSize: 32, fontWeight: P.display, color: tema.testo1, fontVariant: ['tabular-nums'] }}>
                        {fmtCrono(timerResta(timerVivo, nowMs))}
                      </Text>
                      <Text style={{ fontSize: F.micro, color: tema.testo3 }}>restano</Text>
                    </AnelloProgresso>
                  </Pressable>
                ) : null}

                {/* Titolo grande */}
                <Pressable onPress={() => apriSheet({ tipo: 'scheda', id: q.id, isAbitudine: ab })}>
                  <Text style={{ fontSize: F.grande, fontWeight: P.display, color: tema.testo1, lineHeight: 33 }}>
                    {q.testo}
                  </Text>
                </Pressable>

                {/* Abitudine: Tessere (casa) o Ripete pips (scheda) */}
                {ab ? (
                  casa ? (
                    <View style={{ flexDirection: 'row', gap: S.s2, flexWrap: 'wrap' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: tema.superficie2, paddingHorizontal: S.s2, paddingVertical: 4, borderRadius: tema.r.r1 }}>
                        <Segno nome="refresh" dim={13} color={tema.testo2} />
                        <Text style={{ fontSize: F.nota, color: tema.testo2 }}>
                          {gg.length >= 7 ? 'Ogni giorno' : gg.map((i) => NOMI_BREVE[i]).join(' ') || 'Abitudine'}
                        </Text>
                      </View>
                      {q.durata ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: tema.superficie2, paddingHorizontal: S.s2, paddingVertical: 4, borderRadius: tema.r.r1 }}>
                          <Segno nome="durata" dim={13} color={tema.testo2} />
                          <Text style={{ fontSize: F.nota, color: tema.testo2 }}>{q.durata} min</Text>
                        </View>
                      ) : null}
                    </View>
                  ) : (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s3 }}>
                      <View style={{ flexDirection: 'row', gap: 5 }}>
                        {GIORNI_ORD.map((gd) => {
                          const on = gg.length === 0 || gg.includes(gd);
                          const eOggi = gd === giornoOggi;
                          return (
                            <View
                              key={gd}
                              style={{
                                width: 10,
                                height: 10,
                                borderRadius: 5,
                                backgroundColor: on ? tema.azione : tema.superficie3,
                                borderWidth: eOggi ? 2 : 0,
                                borderColor: tema.testo1,
                              }}
                            />
                          );
                        })}
                      </View>
                      {q.serie && q.serie > 0 ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Segno nome="flame" dim={13} color={tema.oroProfondo} />
                          <Text style={{ fontSize: F.nota, fontWeight: P.titolo, color: tema.testo1 }}>{q.serie}</Text>
                        </View>
                      ) : null}
                    </View>
                  )
                ) : null}

                {dopo && !casa ? (
                  <Text style={{ fontSize: F.voce, color: tema.testo2 }}>Nessuna attività in programma adesso.</Text>
                ) : null}

                {/* Intenzione Se... allora... */}
                {q.ifThen ? (
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: S.s2, backgroundColor: tema.superficie2, borderRadius: tema.r.r2, padding: S.s3 }}>
                    <Segno nome="ancora" dim={13} color={tema.testo2} />
                    <Text style={{ flex: 1, fontSize: F.voce, color: tema.testo2, lineHeight: 20 }}>{q.ifThen}</Text>
                  </View>
                ) : null}

                {/* Comandi: UN solo pieno (smeraldo «Fatto» o blu «Inizia adesso») */}
                <View style={{ gap: S.s2 }}>
                  {dopo ? (
                    <Tasto tema={tema} tipo="pieno" misura="grande" ico="adesso" testo="Inizia adesso" onPress={() => setFuocoScelto(q.id)} />
                  ) : (
                    <Tasto tema={tema} tipo="chiude" misura="grande" ico="check" testo="Fatto" onPress={fattoAdesso} />
                  )}

                  <View style={{ flexDirection: 'row', gap: S.s2, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
                    {dopo ? (
                      <Tasto tema={tema} tipo="secondario" misura="mini" ico="check" testo="Fatto" onPress={fattoAdesso} />
                    ) : conTimer ? (
                      <Tasto tema={tema} tipo="secondario" misura="mini" ico="durata" testo="Torna al timer" onPress={apriConcentrazione} />
                    ) : (
                      <Tasto
                        tema={tema}
                        tipo="secondario"
                        misura="mini"
                        ico="play"
                        testo="Timer"
                        onPress={() => apriSheet({ tipo: 'timer', azioneId: q.id, areaId: q.areaId, testo: q.testo })}
                      />
                    )}
                    {ab ? (
                      <Tasto tema={tema} tipo="velato" misura="mini" ico="salta" testo="Salta oggi" onPress={nonAdesso} />
                    ) : (
                      <View style={{ flexDirection: 'row', gap: 4 }}>
                        <Tasto tema={tema} tipo="velato" misura="mini" ico="rimanda" testo="Più tardi" onPress={nonAdesso} />
                        <Tasto
                          tema={tema}
                          tipo="velato"
                          misura="mini"
                          testo="Non completata"
                          onPress={() => apriSheet({ tipo: 'mancata', id: q.id, testo: q.testo })}
                        />
                      </View>
                    )}
                  </View>
                </View>

                {restano.length === 0 ? (
                  <Text style={{ fontSize: F.micro, color: tema.testo3, textAlign: 'center' }}>Ultima di oggi</Text>
                ) : null}
              </Card>
            );
          })()}

          {/* Poi / Le altre di oggi */}
          {restano.length > 0 ? (
            casa ? (
              <View>
                <Etichetta tema={tema} testo="Poi" />
                <Card tema={tema} pad={0}>
                  {restano.map((az, idx) => (
                    <View
                      key={az.id}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingRight: S.s3,
                        borderBottomWidth: idx === restano.length - 1 ? 0 : 1,
                        borderBottomColor: tema.lineaDecor,
                      }}
                    >
                      <Spunta tema={tema} fatto={az.done} onPress={() => spuntaRiga(az)} />
                      <Pressable onPress={() => setFuocoScelto(az.id)} style={{ flex: 1, paddingVertical: S.s3, gap: 4 }}>
                        <Text style={{ fontSize: F.testo, fontWeight: P.forte, color: tema.testo1 }}>{az.testo}</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s2 }}>
                          <SegnoArea tema={tema} area={areaDi(az.areaId)} compatta />
                          {az.ora ? <Text style={{ fontSize: F.nota, color: tema.testo3 }}>{az.ora}</Text> : null}
                        </View>
                      </Pressable>
                    </View>
                  ))}
                </Card>
              </View>
            ) : (
              <View>
                <Pressable onPress={toggleAltreAperte} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: S.s2 }}>
                  <Text style={{ fontSize: F.voce, fontWeight: P.titolo, color: tema.testo2 }}>
                    {altreAperte ? 'Nascondi le altre' : 'Le altre di oggi'} ({restano.length})
                  </Text>
                  <Segno nome="chevronGiu" ruota={altreAperte ? 0 : -90} dim={13} color={tema.testo3} />
                </Pressable>
                {altreAperte ? (
                  <Card tema={tema} pad={0}>
                    {restano.map((az, idx) => (
                      <View
                        key={az.id}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          paddingRight: S.s3,
                          borderBottomWidth: idx === restano.length - 1 ? 0 : 1,
                          borderBottomColor: tema.lineaDecor,
                        }}
                      >
                        <Spunta tema={tema} fatto={az.done} onPress={() => spuntaRiga(az)} />
                        <Pressable onPress={() => setFuocoScelto(az.id)} style={{ flex: 1, paddingVertical: S.s3, flexDirection: 'row', alignItems: 'center', gap: S.s2 }}>
                          <Text numberOfLines={1} style={{ flex: 1, fontSize: F.testo, color: tema.testo1 }}>{az.testo}</Text>
                          {az.ora ? <Text style={{ fontSize: F.nota, color: tema.testo3 }}>{az.ora}</Text> : null}
                        </Pressable>
                      </View>
                    ))}
                  </Card>
                ) : null}
              </View>
            )
          ) : null}
        </>
      )}
    </ScrollView>
  );
}
