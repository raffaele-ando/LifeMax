/* ADESSO — la schermata principale: risponde a una domanda sola,
   «cosa faccio in questo momento». */
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLM } from '../core/store';
import type { Azione } from '../core/tipi/stato';
import { Card, Campo, Etichetta, SegnoArea, Spunta, Tasto, Vuoto } from '../design/Componenti';
import { IlloSole, IlloTramonto } from '../design/Marchi';
import { Segno } from '../design/Segno';
import { F, P, S, coloreDiArea } from '../design/tema';
import type { Tema } from '../design/tema';

function fasciaInfo(stato: string | null, min: number | null, mit: boolean): { eti: string; dettaglio: string; isRitardo: boolean } {
  if (stato === 'corso') return { eti: 'Adesso', dettaglio: min !== null ? `in corso · restano ${min} min` : 'in corso', isRitardo: false };
  if (stato === 'ritardo') return { eti: 'In ritardo', dettaglio: min !== null ? `era prevista ${min} min fa` : 'passata l’ora', isRitardo: true };
  if (stato === 'programmata') return { eti: 'Più tardi', dettaglio: min !== null ? `fra ${min} min` : 'programmata', isRitardo: false };
  if (mit) return { eti: 'La più importante', dettaglio: 'priorità di oggi', isRitardo: false };
  return { eti: 'Quando vuoi', dettaglio: 'nessun orario fisso', isRitardo: false };
}

function ritualeSuggerito(): { id: string; nome: string; ico: 'sun' | 'polso' | 'moon' } {
  const h = new Date().getHours();
  if (h < 12) return { id: 'mattina', nome: 'Piano del giorno', ico: 'sun' };
  if (h < 18) return { id: 'checkin', nome: 'Check-in veloce', ico: 'polso' };
  return { id: 'sera', nome: 'Fine giornata', ico: 'moon' };
}

export function Adesso({ tema }: { tema: Tema }) {
  const { lm, state, setSubOggi, setPorta, apriRituale, apriSheet, apriConcentrazione, timerVivo, mostraToast, vibra, refresh } = useLM();
  const [nuova, setNuova] = useState('');
  const [fuocoId, setFuocoId] = useState<string | null>(null);
  const [mostraPoi, setMostraPoi] = useState(true);

  const oggi = lm.azioniDiOggi();
  const cosa = lm.azioneAdesso();
  const qOverride = fuocoId
    ? (() => {
        const az = oggi.find((x) => !x.done && x.id === fuocoId);
        if (!az) return null;
        return {
          azione: {
            tipo: 'azione' as const,
            id: az.id,
            testo: az.testo,
            areaId: az.areaId,
            ora: az.ora ?? null,
            durata: az.durata ?? null,
            mit: !!az.mit,
            ifThen: az.ifThen || '',
          },
          stato: 'scelta' as const,
          min: null,
          fine: null,
        };
      })()
    : null;
  const attiva = qOverride ?? cosa;
  const voce = attiva.azione;
  const areaDi = (id: string) => state.aree.find((a) => a.id === id) ?? state.aree[0];
  const restano = oggi.filter((x) => !x.done && (!voce || voce.tipo !== 'azione' || x.id !== voce.id));
  const fatteOggi = oggi.filter((x) => x.done).length;
  const rit = ritualeSuggerito();

  const aggiungiRapida = () => {
    const t = nuova.trim();
    if (!t) return;
    const areaId = state.areeAttive[0] ?? state.aree[0]?.id ?? 'studio';
    lm.aggiungiAzione(t, areaId, { mit: lm.serveMit() });
    setNuova('');
    vibra('light');
    refresh();
  };

  const completaVoce = () => {
    if (!voce) return;
    if (voce.tipo === 'abitudine') {
      const ok = lm.completaAbitudine(voce.id, lm.todayKey());
      vibra('success');
      mostraToast(ok ? 'Abitudine completata.' : 'Spunta tolta.', { ico: 'check' });
    } else {
      const ok = lm.completaAzione(voce.id);
      if (fuocoId === voce.id) setFuocoId(null);
      vibra('success');
      mostraToast(ok ? 'Attività completata.' : 'Spunta tolta.', { ico: 'check' });
    }
    refresh();
  };

  const rimandaOSalta = () => {
    if (!voce) return;
    if (voce.tipo === 'abitudine') {
      lm.saltaGiornoAbitudine(voce.id, lm.todayKey());
      mostraToast('Abitudine saltata per oggi.', { ico: 'clock' });
    } else {
      lm.rimandaAzione(voce.id);
      if (fuocoId === voce.id) setFuocoId(null);
      mostraToast('Spostata a domani.', { ico: 'clock' });
    }
    vibra('light');
    refresh();
  };

  const barraTot = Math.max(1, oggi.length);
  const ritStato = lm.ritmoDi(lm.todayKey());

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: S.s4, paddingBottom: 110, gap: S.s4 }}
    >
      {/* Testata compatta con progresso e accesso rapido a La giornata / Rituale dell'ora */}
      <View style={{ flexDirection: 'row', gap: S.s2 }}>
        <Pressable
          onPress={() => setSubOggi('giornata')}
          style={{
            flex: 1,
            backgroundColor: tema.superficie1,
            borderRadius: tema.r.r2,
            borderWidth: 1,
            borderColor: tema.lineaDecor,
            padding: S.s3,
            gap: 6,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: F.nota, fontWeight: P.titolo, color: tema.testo2 }}>La giornata</Text>
            <Text style={{ fontSize: F.nota, fontWeight: P.titolo, color: tema.testo1 }}>
              {fatteOggi}/{oggi.length}
            </Text>
          </View>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: tema.superficie2, overflow: 'hidden' }}>
            <View
              style={{
                width: `${oggi.length ? Math.round((fatteOggi / barraTot) * 100) : 0}%`,
                height: '100%',
                borderRadius: 3,
                backgroundColor: fatteOggi === oggi.length && oggi.length > 0 ? tema.successoPieno : tema.azione,
              }}
            />
          </View>
          <Text style={{ fontSize: F.micro, color: tema.testo3 }}>
            {ritStato.sveglia || '—'} – {ritStato.sonno || '—'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => apriRituale(rit.id)}
          style={{
            width: 132,
            backgroundColor: tema.superficie1,
            borderRadius: tema.r.r2,
            borderWidth: 1,
            borderColor: tema.lineaDecor,
            padding: S.s3,
            justifyContent: 'space-between',
          }}
        >
          <Segno nome={rit.ico} dim={15} color={tema.azioneTesto} />
          <Text numberOfLines={2} style={{ fontSize: F.nota, fontWeight: P.titolo, color: tema.testo1 }}>
            {rit.nome}
          </Text>
        </Pressable>
      </View>

      {/* Nessuna attivita' */}
      {!voce ? (
        <View style={{ gap: S.s3 }}>
          <Vuoto
            tema={tema}
            illo={oggi.length > 0 ? <IlloTramonto tema={tema} /> : <IlloSole tema={tema} />}
            titolo={oggi.length > 0 ? 'Hai completato tutte le attività di oggi.' : 'Cosa fai oggi?'}
            sotto={oggi.length > 0 ? 'Puoi chiudere la giornata con il rituale della sera.' : 'Scegli fino a tre attività da portare avanti.'}
            azione={
              oggi.length > 0 ? (
                <Tasto tema={tema} tipo="pieno" misura="grande" ico="moon" testo="Fine giornata" onPress={() => apriRituale('sera')} />
              ) : (
                <Tasto tema={tema} tipo="pieno" misura="grande" ico="sun" testo="Piano del giorno" onPress={() => apriRituale('mattina')} />
              )
            }
          />
          {oggi.length === 0 ? (
            <Tasto tema={tema} tipo="velato" ico="lista" testo="Scegli dalle attività" onPress={() => setPorta('inbox')} />
          ) : null}
        </View>
      ) : (
        /* Scheda principale un'attivita' alla volta */
        <Card tema={tema} style={{ gap: S.s4 }}>
          {(() => {
            const info = fasciaInfo(attiva.stato, attiva.min, voce.mit);
            const ar = areaDi(voce.areaId);
            const c = coloreDiArea(tema, ar);
            const timerQui = timerVivo && timerVivo.azioneId === voce.id;
            return (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: S.s2 }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      backgroundColor: info.isRitardo ? tema.superficie2 : tema.azioneTenue,
                      paddingHorizontal: S.s3,
                      paddingVertical: 4,
                      borderRadius: tema.r.tondo,
                    }}
                  >
                    <Segno nome={info.isRitardo ? 'clock' : voce.mit ? 'star' : 'target'} dim={11} color={info.isRitardo ? tema.testo2 : tema.azioneTesto} />
                    <Text style={{ fontSize: F.nota, fontWeight: P.titolo, color: info.isRitardo ? tema.testo2 : tema.azioneTesto }}>
                      {info.eti}
                    </Text>
                  </View>
                  <Text style={{ fontSize: F.nota, color: tema.testo3 }}>{info.dettaglio}</Text>
                </View>

                <Pressable onPress={() => apriSheet({ tipo: 'scheda', id: voce.id, isAbitudine: voce.tipo === 'abitudine' })} style={{ gap: S.s2 }}>
                  <SegnoArea tema={tema} area={ar} />
                  <Text style={{ fontSize: F.grande, fontWeight: P.display, color: tema.testo1, lineHeight: 32 }}>
                    {voce.testo}
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.s3, alignItems: 'center' }}>
                    {voce.ora ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Segno nome="clock" dim={13} color={tema.testo2} />
                        <Text style={{ fontSize: F.voce, color: tema.testo2 }}>{voce.ora}</Text>
                      </View>
                    ) : null}
                    {voce.durata ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Segno nome="durata" dim={13} color={tema.testo2} />
                        <Text style={{ fontSize: F.voce, color: tema.testo2 }}>{voce.durata} min</Text>
                      </View>
                    ) : null}
                    {voce.tipo === 'abitudine' ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Segno nome="refresh" dim={13} color={c.tinta} />
                        <Text style={{ fontSize: F.voce, color: tema.testo2 }}>
                          Abitudine{voce.serie ? ` · serie ${voce.serie}` : ''}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  {voce.ifThen ? (
                    <View style={{ backgroundColor: tema.superficie2, borderRadius: tema.r.r2, padding: S.s3, marginTop: S.s1 }}>
                      <Text style={{ fontSize: F.voce, color: tema.testo2 }}>
                        <Text style={{ fontWeight: P.titolo, color: tema.testo1 }}>Se, allora: </Text>
                        {voce.ifThen}
                      </Text>
                    </View>
                  ) : null}
                </Pressable>

                <View style={{ gap: S.s2 }}>
                  <Tasto
                    tema={tema}
                    tipo="pieno"
                    misura="grande"
                    ico="check"
                    testo={attiva.stato === 'programmata' ? 'Falla adesso' : 'Fatto'}
                    onPress={completaVoce}
                  />
                  <View style={{ flexDirection: 'row', gap: S.s2 }}>
                    <Tasto
                      tema={tema}
                      tipo="tinta"
                      ico="durata"
                      testo={timerQui ? 'Apri timer' : 'Timer'}
                      style={{ flex: 1 }}
                      onPress={() => {
                        if (timerQui) apriConcentrazione();
                        else apriSheet({ tipo: 'timer', azioneId: voce.id, areaId: voce.areaId, testo: voce.testo });
                      }}
                    />
                    <Tasto
                      tema={tema}
                      tipo="secondario"
                      ico="clock"
                      testo={voce.tipo === 'abitudine' ? 'Salta oggi' : 'Più tardi'}
                      style={{ flex: 1 }}
                      onPress={rimandaOSalta}
                    />
                  </View>
                  {voce.tipo === 'azione' ? (
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 2 }}>
                      <Tasto
                        tema={tema}
                        tipo="velato"
                        misura="mini"
                        testo="Non completata"
                        onPress={() => apriSheet({ tipo: 'mancata', id: voce.id, testo: voce.testo })}
                      />
                      <Tasto
                        tema={tema}
                        tipo="velato"
                        misura="mini"
                        testo="Modifica"
                        onPress={() => apriSheet({ tipo: 'scheda', id: voce.id })}
                      />
                    </View>
                  ) : null}
                </View>
              </>
            );
          })()}
        </Card>
      )}

      {/* Aggiunta rapida a oggi */}
      <View style={{ flexDirection: 'row', gap: S.s2, alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Campo
            tema={tema}
            value={nuova}
            onChangeText={setNuova}
            placeholder="Nuova attività per oggi"
            onSubmitEditing={aggiungiRapida}
          />
        </View>
        <Tasto tema={tema} tipo="tinta" ico="plus" onPress={aggiungiRapida} style={{ width: 44, paddingHorizontal: 0 }} />
      </View>

      {/* Le altre di oggi */}
      {restano.length > 0 ? (
        <View>
          <Pressable
            onPress={() => setMostraPoi((v) => !v)}
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
          >
            <Etichetta tema={tema} testo={mostraPoi ? 'Poi' : 'Le altre di oggi'} conta={restano.length} />
            <Segno nome="chevronGiu" ruota={mostraPoi ? 0 : -90} dim={13} color={tema.testo3} />
          </Pressable>
          {mostraPoi ? (
            <Card tema={tema} pad={0}>
              {restano.map((a: Azione, idx: number) => {
                const ar = areaDi(a.areaId);
                return (
                  <View
                    key={a.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      borderBottomWidth: idx === restano.length - 1 ? 0 : 1,
                      borderBottomColor: tema.lineaDecor,
                      paddingRight: S.s3,
                    }}
                  >
                    <Spunta
                      tema={tema}
                      fatto={a.done}
                      onPress={() => {
                        lm.completaAzione(a.id);
                        vibra('success');
                        mostraToast('Attività completata.', { ico: 'check' });
                        refresh();
                      }}
                    />
                    <Pressable
                      onPress={() => setFuocoId(a.id)}
                      style={{ flex: 1, paddingVertical: S.s3, gap: 4 }}
                    >
                      <Text style={{ fontSize: F.testo, fontWeight: P.forte, color: tema.testo1 }}>{a.testo}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s2 }}>
                        <SegnoArea tema={tema} area={ar} compatta />
                        {a.ora ? <Text style={{ fontSize: F.nota, color: tema.testo3 }}>{a.ora}</Text> : null}
                        {a.mit ? <Segno nome="star" dim={11} color={tema.oroProfondo} /> : null}
                      </View>
                    </Pressable>
                  </View>
                );
              })}
            </Card>
          ) : null}
        </View>
      ) : null}
    </ScrollView>
  );
}
