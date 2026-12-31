/* ANDAMENTO — replica 1:1 di `src/schermi/Panoramica.tsx` e `src/schermi/andamento/`:
   Eroe (con striscia 7 giorni e IlloBarre), Riepilogo (Costanza con SfogliaTempo,
   Per area ordinato dalla peggiore, Non completata con motivi, 4 porte),
   Aree (sparkline per area), Tendenze (periodi + SfogliaTempo) e Diario (con Ripristina
   e punti Annulla). */
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLM } from '../core/store';
import { fmtOre } from '../core/viste';
import { segnoNoto } from '../core/icone';
import { Card, Etichetta, Pastiglia, Riga, SegnoArea, Tasto, Vuoto } from '../design/Componenti';
import { BarreAree, GraficoCheckin, HeatmapCostanza, LineaPiccola } from '../design/Grafici';
import { IlloBarre, IlloDiario } from '../design/Illustrazioni';
import { Segno } from '../design/Segno';
import { F, P, S, SERIF, coloreDiArea } from '../design/tema';
import type { Tema } from '../design/tema';

const INIZIALI = ['D', 'L', 'M', 'M', 'G', 'V', 'S'];
const PERIODI: [number, string][] = [[14, '14 giorni'], [30, '30 giorni'], [90, '3 mesi'], [365, 'Anno']];

function SfogliaTempo({
  tema,
  da,
  a,
  prima,
  dopo,
  onVai,
}: {
  tema: Tema;
  da: string;
  a: string;
  prima: boolean;
  dopo: boolean;
  onVai: (d: number) => void;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: S.s2 }}>
      <Pressable
        disabled={!prima}
        onPress={() => onVai(1)}
        style={{ padding: 6, opacity: prima ? 1 : 0.3 }}
      >
        <Segno nome="chevronGiu" ruota={90} dim={13} color={tema.testo2} />
      </Pressable>
      <Text style={{ fontSize: F.nota, color: tema.testo2 }}>
        {da} – {a}
      </Text>
      <Pressable
        disabled={!dopo}
        onPress={() => onVai(-1)}
        style={{ padding: 6, opacity: dopo ? 1 : 0.3 }}
      >
        <Segno nome="chevronGiu" ruota={-90} dim={13} color={tema.testo2} />
      </Pressable>
    </View>
  );
}

export function Panoramica({ tema }: { tema: Tema }) {
  const { lm, state, subPlancia, setSubPlancia, setPorta, apriSheet, mostraToast, vibra, refresh } = useLM();
  const [diarioTutto, setDiarioTutto] = useState(false);
  const [mancateTutte, setMancateTutte] = useState(false);
  const [costIndietro, setCostIndietro] = useState(0);
  const [periodo, setPeriodo] = useState(14);
  const [trendIndietro, setTrendIndietro] = useState(0);

  const areaDi = (id: string) => state.aree.find((a) => a.id === id) ?? state.aree[0];

  if (subPlancia === 'diario') {
    const giorni = lm.diario(0, diarioTutto);
    const punti = lm.puntiDiRitorno();
    return (
      <ScrollView contentContainerStyle={{ padding: S.s4, paddingBottom: 96, gap: S.s3 }}>
        <Tasto
          tema={tema}
          tipo="velato"
          misura="mini"
          ico="arrowRight"
          testo="Profilo"
          onPress={() => {
            setSubPlancia('riepilogo');
            setPorta('profilo');
          }}
          style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }}
        />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: S.s2 }}>
          <Text style={{ fontSize: F.grande, fontWeight: P.display, color: tema.testo1 }}>Diario</Text>
          <View style={{ flexDirection: 'row', gap: S.s2 }}>
            <Pastiglia tema={tema} attiva={!diarioTutto} testo="Importanti" onPress={() => setDiarioTutto(false)} />
            <Pastiglia tema={tema} attiva={diarioTutto} testo="Tutto" onPress={() => setDiarioTutto(true)} />
          </View>
        </View>
        {punti.length > 0 ? (
          <Tasto
            tema={tema}
            tipo="secondario"
            misura="mini"
            ico="annulla"
            testo="Annulla ultima modifica"
            onPress={() => {
              const p = punti[0];
              if (p) {
                lm.tornaAlPunto(p.fino);
                vibra('light');
                mostraToast('Ultima modifica annullata.', { ico: 'annulla' });
                refresh();
              }
            }}
          />
        ) : null}
        {giorni.length === 0 ? (
          <Vuoto tema={tema} illo={<IlloDiario tema={tema} />} titolo="Il diario è vuoto." sotto="Qui trovi tutto ciò che completi, annoti o modifichi." />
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

  if (subPlancia === 'aree') {
    const attive = state.aree.filter((a) => state.areeAttive.includes(a.id));
    return (
      <ScrollView contentContainerStyle={{ padding: S.s4, paddingBottom: 96, gap: S.s3 }}>
        <Tasto
          tema={tema}
          tipo="velato"
          misura="mini"
          ico="arrowRight"
          testo="Andamento"
          onPress={() => setSubPlancia('riepilogo')}
          style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }}
        />
        <Text style={{ fontSize: F.grande, fontWeight: P.display, color: tema.testo1 }}>Aree</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.s2 }}>
          {attive.map((a) => {
            const media = lm.mediaValutazioneArea(a.id, 7);
            const minuti = lm.serieMinuti(a.id, 7).reduce((x, p) => x + p.valore, 0);
            const c = coloreDiArea(tema, a);
            return (
              <Card key={a.id} tema={tema} style={{ width: '48.5%', gap: S.s2 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Segno nome={segnoNoto(a.icona)} dim={15} color={c.tinta} />
                  <Text numberOfLines={1} style={{ flex: 1, fontSize: F.testo, fontWeight: P.titolo, color: tema.testo1 }}>{a.nome}</Text>
                </View>
                <LineaPiccola tema={tema} punti={lm.serieValutazioni(a.id, 14)} colore={c.tinta} />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <View>
                    <Text style={{ fontSize: F.nome, fontWeight: P.display, color: tema.testo1 }}>{media ? media.toFixed(1) : '—'}</Text>
                    <Text style={{ fontSize: F.micro, color: tema.testo3 }}>voto medio</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ fontSize: F.nome, fontWeight: P.display, color: tema.testo1 }}>{minuti}</Text>
                    <Text style={{ fontSize: F.micro, color: tema.testo3 }}>minuti</Text>
                  </View>
                </View>
                <Text style={{ fontSize: 10, color: tema.testo3 }}>Ultimi 7 giorni</Text>
              </Card>
            );
          })}
        </View>
      </ScrollView>
    );
  }

  if (subPlancia === 'andamento') {
    const fine = lm.addDays(lm.todayKey(), -trendIndietro * periodo);
    const da = lm.addDays(fine, 1 - periodo);
    const eSerie = lm.serieCheckin('energia', periodo, fine);
    const fSerie = lm.serieCheckin('focus', periodo, fine);
    const uSerie = lm.serieCheckin('umore', periodo, fine);
    const puntiCi = eSerie.map((p, i) => ({ data: p.data, energia: p.valore, focus: fSerie[i]?.valore ?? null, umore: uSerie[i]?.valore ?? null }));
    const voci = lm.minutiSettimanaPerArea(periodo, fine).slice().sort((a, b) => b.minuti - a.minuti);
    return (
      <ScrollView contentContainerStyle={{ padding: S.s4, paddingBottom: 96, gap: S.s3 }}>
        <Tasto
          tema={tema}
          tipo="velato"
          misura="mini"
          ico="arrowRight"
          testo="Andamento"
          onPress={() => setSubPlancia('riepilogo')}
          style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }}
        />
        <Text style={{ fontSize: F.grande, fontWeight: P.display, color: tema.testo1 }}>Grafici</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.s2 }}>
          {PERIODI.map(([g, eti]) => (
            <Pastiglia
              key={g}
              tema={tema}
              attiva={periodo === g}
              testo={eti}
              onPress={() => {
                setPeriodo(g);
                setTrendIndietro(0);
              }}
            />
          ))}
        </ScrollView>
        <Card tema={tema} style={{ gap: S.s3 }}>
          <Text style={{ fontSize: F.titolo, fontWeight: P.titolo, color: tema.testo1 }}>Energia, concentrazione e umore</Text>
          <SfogliaTempo
            tema={tema}
            da={lm.fmtShort(da)}
            a={lm.fmtShort(fine)}
            prima={da > lm.primoGiorno()}
            dopo={trendIndietro > 0}
            onVai={(v) => setTrendIndietro(trendIndietro + v)}
          />
          <GraficoCheckin tema={tema} punti={puntiCi} />
        </Card>
        <Card tema={tema} style={{ gap: S.s3 }}>
          <Text style={{ fontSize: F.titolo, fontWeight: P.titolo, color: tema.testo1 }}>Tempo per area</Text>
          <BarreAree tema={tema} voci={voci} />
        </Card>
      </ScrollView>
    );
  }

  /* RIEPILOGO (Eroe + Costanza + Per area + 4 porte) */
  const bil = lm.bilancio(30);
  const fila = lm.streak().corrente;
  const sett = lm.heatmapConsistenza(1);
  const oggi = lm.todayKey();
  const fineCost = lm.addDays(oggi, -costIndietro * 84);
  const heatRaw = lm.heatmapConsistenza(12, fineCost);
  const heatDa = heatRaw[0]?.data || fineCost;
  const heat = heatRaw.map((d) => ({
    data: d.data,
    livello: d.valore >= 30 ? 4 : d.valore >= 15 ? 3 : d.valore >= 5 ? 2 : d.valore > 0 ? 1 : 0,
  }));
  const perse = lm.mancate(0);
  const [primo, secondo] = lm.motiviMancate(0);
  const riviste = lm.quanteReview();
  const minutiOggi = lm.sessioniDi(oggi).reduce((n, x) => n + (x.minuti || 0), 0);

  return (
    <ScrollView contentContainerStyle={{ padding: S.s4, paddingBottom: 96, gap: S.s4 }}>
      {/* Eroe (src/schermi/andamento/Eroe.tsx) */}
      <Card tema={tema} style={{ gap: S.s4 }}>
        {!bil.messe ? (
          <Vuoto
            tema={tema}
            illo={<IlloBarre tema={tema} />}
            titolo="Dati non ancora sufficienti."
            sotto={
              lm.quanteFatte()
                ? `Hai completato ${lm.quanteFatte()} attività. La percentuale compare dopo il primo giorno concluso.`
                : 'Aggiungi un’attività a un giorno. Da domani qui vedi i risultati.'
            }
          />
        ) : (
          <>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s2 }}>
                <Segno nome="flame" dim={26} color={tema.oroProfondo} />
                <View>
                  <Text style={{ fontFamily: SERIF, fontSize: 38, fontWeight: P.display, color: tema.testo1, lineHeight: 42 }}>{fila}</Text>
                  <Text style={{ fontSize: F.nota, color: tema.testo2 }}>{fila === 1 ? 'giorno di fila' : 'giorni di fila'}</Text>
                </View>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontFamily: SERIF, fontSize: 38, fontWeight: P.display, color: tema.testo1, lineHeight: 42 }}>
                  {Math.round(bil.tasso * 100)}%
                </Text>
                <Text style={{ fontSize: F.nota, color: tema.testo2 }}>
                  {bil.fatte} fatte su {bil.messe} in 30 giorni
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              {sett.map((g) => {
                const fatto = lm.giornoAttivo(g.data);
                const eOggi = g.data === oggi;
                return (
                  <View key={g.data} style={{ alignItems: 'center', gap: 4 }}>
                    <View
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 14,
                        backgroundColor: fatto ? tema.successoPieno : tema.superficie2,
                        borderWidth: eOggi && !fatto ? 2 : 0,
                        borderColor: tema.azione,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {fatto ? <Segno nome="check" dim={13} color={tema.bianco} /> : null}
                    </View>
                    <Text style={{ fontSize: F.micro, fontWeight: eOggi ? P.display : P.forte, color: eOggi ? tema.testo1 : tema.testo3 }}>
                      {INIZIALI[new Date(`${g.data}T12:00:00`).getDay()]}
                    </Text>
                  </View>
                );
              })}
            </View>
            {fila > 1 && sett.some((g) => g.data !== oggi && !lm.giornoAttivo(g.data)) ? (
              <Text style={{ fontSize: F.micro, color: tema.testo3 }}>La serie si interrompe dopo due giorni vuoti di fila.</Text>
            ) : null}
          </>
        )}
      </Card>

      {/* Costanza */}
      <Card tema={tema} style={{ gap: S.s3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Segno nome="costanza" dim={15} color={tema.testo2} />
          <Text style={{ fontSize: F.titolo, fontWeight: P.titolo, color: tema.testo1 }}>Costanza</Text>
        </View>
        <SfogliaTempo
          tema={tema}
          da={lm.fmtShort(heatDa)}
          a={lm.fmtShort(fineCost)}
          prima={heatDa > lm.primoGiorno()}
          dopo={costIndietro > 0}
          onVai={(v) => setCostIndietro(costIndietro + v)}
        />
        <HeatmapCostanza tema={tema} celle={heat} />
      </Card>

      {/* Per area (ordinate dalla peggiore) + Non completate */}
      {bil.aree.length > 0 || perse.length > 0 ? (
        <Card tema={tema} style={{ gap: S.s3 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Segno nome="aree" dim={15} color={tema.testo2} />
            <Text style={{ fontSize: F.titolo, fontWeight: P.titolo, color: tema.testo1 }}>Per area</Text>
          </View>
          {bil.aree.map((a) => {
            const ar = areaDi(a.areaId);
            const pc = Math.round(a.tasso * 100);
            const c = coloreDiArea(tema, ar);
            return (
              <View key={a.areaId} style={{ gap: 4 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <SegnoArea tema={tema} area={ar} compatta />
                  <Text style={{ fontSize: F.nota, color: tema.testo2 }}>
                    <Text style={{ fontWeight: P.titolo, color: tema.testo1 }}>{pc}%</Text> {a.fatte}/{a.messe}
                  </Text>
                </View>
                <View style={{ height: 6, borderRadius: 3, backgroundColor: tema.superficie2, overflow: 'hidden' }}>
                  <View style={{ width: `${pc}%`, height: '100%', borderRadius: 3, backgroundColor: c.tinta }} />
                </View>
              </View>
            );
          })}
          {perse.length > 0 ? (
            <View style={{ gap: S.s2, paddingTop: S.s2 }}>
              <Etichetta tema={tema} testo="Non completata" conta={perse.length} />
              {primo ? (
                <Text style={{ fontSize: F.nota, color: tema.testo2 }}>
                  {secondo ? 'Motivi più frequenti' : 'Motivo più frequente'}:{' '}
                  <Text style={{ fontWeight: P.titolo }}>{primo.eti.toLowerCase()}</Text>
                  {secondo ? `, ${secondo.eti.toLowerCase()}` : ''}.
                </Text>
              ) : null}
              {(mancateTutte ? perse : perse.slice(0, 8)).map((a) => {
                const g = lm.QUANTO_FATTO.find((x) => x.id === (a.mancata ? a.mancata.quanto : ''));
                return (
                  <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: S.s2, paddingVertical: 4 }}>
                    <Segno nome="annulla" dim={13} color={tema.testo3} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: F.voce, fontWeight: P.forte, color: tema.testo1 }}>{a.testo}</Text>
                      <Text style={{ fontSize: F.micro, color: tema.testo3 }}>{g ? g.eti : 'Non completata'}</Text>
                    </View>
                  </View>
                );
              })}
              {perse.length > 8 ? (
                <Tasto
                  tema={tema}
                  tipo="velato"
                  misura="mini"
                  testo={mancateTutte ? 'Mostra solo le ultime' : `Mostra tutte (${perse.length})`}
                  onPress={() => setMancateTutte((v) => !v)}
                />
              ) : null}
            </View>
          ) : null}
        </Card>
      ) : null}

      {/* Le 4 porte di Riepilogo.tsx */}
      <Card tema={tema} pad={0}>
        <Riga tema={tema} ico="riflessioni" titolo="Riflessioni passate" valore={riviste ? String(riviste) : ''} onPress={() => apriSheet({ tipo: 'review' })} />
        <Riga tema={tema} ico="durata" titolo="Sessioni del timer" valore={minutiOggi ? `${fmtOre(minutiOggi)} oggi` : ''} onPress={() => apriSheet({ tipo: 'sessioni' })} />
        <Riga tema={tema} ico="aree" titolo="Aree" onPress={() => setSubPlancia('aree')} />
        <Riga tema={tema} ico="trendUp" titolo="Grafici" onPress={() => setSubPlancia('andamento')} ultimo />
      </Card>
    </ScrollView>
  );
}
