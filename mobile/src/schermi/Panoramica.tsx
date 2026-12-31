/* ANDAMENTO — Riepilogo, Aree, Grafici e Diario completo con Ripristina. */
import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useLM } from '../core/store';
import { Card, Etichetta, Pastiglia, Riga, Tasto } from '../design/Componenti';
import { BarreAree, GraficoCheckin, HeatmapCostanza } from '../design/Grafici';
import { Segno } from '../design/Segno';
import { F, P, S, SERIF } from '../design/tema';
import type { Tema } from '../design/tema';

export function Panoramica({ tema }: { tema: Tema }) {
  const { lm, state, subPlancia, setSubPlancia, mostraToast, vibra, refresh } = useLM();
  const [diarioTutto, setDiarioTutto] = useState(false);

  const st = lm.streak();
  const bil = lm.bilancio(30);
  const heat = lm.heatmapConsistenza(12).map((d) => ({
    data: d.data,
    livello: d.valore >= 30 ? 4 : d.valore >= 15 ? 3 : d.valore >= 5 ? 2 : d.valore > 0 ? 1 : 0,
  }));
  const eSerie = lm.serieCheckin('energia', 14);
  const fSerie = lm.serieCheckin('focus', 14);
  const uSerie = lm.serieCheckin('umore', 14);
  const serieCi = eSerie.map((p, i) => ({
    data: p.data,
    energia: p.valore,
    focus: fSerie[i]?.valore ?? null,
    umore: uSerie[i]?.valore ?? null,
  }));
  const vociAree = lm.minutiSettimanaPerArea(7).slice().sort((x, y) => y.minuti - x.minuti);
  const totMinSett = vociAree.reduce((acc, v) => acc + v.minuti, 0);

  if (subPlancia === 'diario') {
    const giorni = lm.diario(0, diarioTutto);
    return (
      <ScrollView contentContainerStyle={{ padding: S.s4, paddingBottom: 110, gap: S.s3 }}>
        <Tasto
          tema={tema}
          tipo="velato"
          misura="mini"
          ico="arrowRight"
          testo="Andamento"
          onPress={() => setSubPlancia('riepilogo')}
          style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }}
        />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: F.grande, fontWeight: P.display, color: tema.testo1 }}>Diario</Text>
          <View style={{ flexDirection: 'row', gap: S.s2 }}>
            <Pastiglia tema={tema} attiva={!diarioTutto} testo="Importanti" onPress={() => setDiarioTutto(false)} />
            <Pastiglia tema={tema} attiva={diarioTutto} testo="Tutto" onPress={() => setDiarioTutto(true)} />
          </View>
        </View>
        {giorni.length === 0 ? (
          <Card tema={tema}>
            <Text style={{ fontSize: F.testo, color: tema.testo2 }}>Nessuna voce registrata nel diario.</Text>
          </Card>
        ) : (
          giorni.map((g) => (
            <View key={g.data} style={{ gap: S.s2 }}>
              <Etichetta tema={tema} testo={lm.fmtShort(g.data)} conta={g.eventi.length} />
              <Card tema={tema} pad={0}>
                {g.eventi.map((ev, idx) => (
                  <View
                    key={`${g.data}-${ev.ts}-${idx}`}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: S.s3,
                      padding: S.s3,
                      borderBottomWidth: idx === g.eventi.length - 1 ? 0 : 1,
                      borderBottomColor: tema.lineaDecor,
                    }}
                  >
                    <Segno nome={ev.ico || 'clock'} dim={13} color={ev.arc ? tema.testo3 : tema.testo2} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: F.voce, fontWeight: P.forte, color: ev.arc ? tema.testo3 : tema.testo1 }}>
                        {ev.titolo || ev.testo || ev.tipo}
                      </Text>
                      {ev.sec ? <Text style={{ fontSize: F.micro, color: tema.testo3 }}>{ev.sec}</Text> : null}
                    </View>
                    {ev.arc ? (
                      <Tasto
                        tema={tema}
                        tipo="tinta"
                        misura="mini"
                        testo="Ripristina"
                        onPress={() => {
                          if (ev.arc) {
                            lm.ripristinaArchivio(ev.arc);
                            vibra('success');
                            mostraToast('Voce ripristinata.', { ico: 'check' });
                            refresh();
                          }
                        }}
                      />
                    ) : null}
                  </View>
                ))}
              </Card>
            </View>
          ))
        )}
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: S.s4, paddingBottom: 110, gap: S.s4 }}>
      {/* Hero riepilogo */}
      <Card tema={tema} style={{ gap: S.s4 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View>
            <Text style={{ fontSize: F.nota, fontWeight: P.titolo, color: tema.testo2 }}>Giorni di fila</Text>
            <Text style={{ fontFamily: SERIF, fontSize: 48, fontWeight: P.display, color: tema.testo1, lineHeight: 54 }}>
              {st.corrente}
            </Text>
            <Text style={{ fontSize: F.nota, color: tema.testo3 }}>Ripari usati: {st.ripari}</Text>
          </View>
          <View style={{ backgroundColor: tema.oroTenue, borderRadius: tema.r.tondo, paddingHorizontal: S.s3, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Segno nome="flame" dim={13} color={tema.oroProfondo} />
            <Text style={{ fontSize: F.voce, fontWeight: P.titolo, color: tema.testo1 }}>{state.xp} punti</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: S.s3 }}>
          <View style={{ flex: 1, backgroundColor: tema.superficie2, borderRadius: tema.r.r2, padding: S.s3 }}>
            <Text style={{ fontSize: F.micro, color: tema.testo2 }}>Ultimi 30 giorni</Text>
            <Text style={{ fontSize: F.sezione, fontWeight: P.display, color: tema.testo1 }}>
              {bil.messe ? `${Math.round(bil.tasso * 100)}%` : '—'}
            </Text>
          </View>
          <View style={{ flex: 1, backgroundColor: tema.superficie2, borderRadius: tema.r.r2, padding: S.s3 }}>
            <Text style={{ fontSize: F.micro, color: tema.testo2 }}>Questa settimana</Text>
            <Text style={{ fontSize: F.sezione, fontWeight: P.display, color: tema.testo1 }}>{totMinSett} min</Text>
          </View>
        </View>
      </Card>

      {/* Costanza */}
      <Card tema={tema} style={{ gap: S.s3 }}>
        <Text style={{ fontSize: F.titolo, fontWeight: P.titolo, color: tema.testo1 }}>Costanza</Text>
        <HeatmapCostanza tema={tema} celle={heat} />
      </Card>

      {/* Check-in ultimi 14 giorni */}
      <Card tema={tema} style={{ gap: S.s3 }}>
        <Text style={{ fontSize: F.titolo, fontWeight: P.titolo, color: tema.testo1 }}>Energia, concentrazione e umore</Text>
        <GraficoCheckin tema={tema} punti={serieCi} />
      </Card>

      {/* Minuti per area */}
      <Card tema={tema} style={{ gap: S.s3 }}>
        <Text style={{ fontSize: F.titolo, fontWeight: P.titolo, color: tema.testo1 }}>Tempo per area (7 giorni)</Text>
        <BarreAree tema={tema} voci={vociAree} />
      </Card>

      {/* Accessi rapidi */}
      <Card tema={tema} pad={0}>
        <Riga tema={tema} ico="quaderno" titolo="Diario completo" sotto="Tutto lo storico e gli elementi archiviati" onPress={() => setSubPlancia('diario')} />
        <Riga tema={tema} ico="atom" titolo="Basi scientifiche" sotto="Fonti e principi dietro ogni funzione" onPress={() => setSubPlancia('scienza')} ultimo />
      </Card>
    </ScrollView>
  );
}
