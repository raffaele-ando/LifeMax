/* SCOPERTE — replica 1:1 di `src/schermi/Scoperte.tsx`, `scoperte/Registro.tsx`
   e `scoperte/Esperimenti.tsx`. */
import React, { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useLM } from '../core/store';
import type { Esperimento } from '../core/tipi/stato';
import { Card, Campo, Etichetta, Linguette, Pastiglia, SegnoArea, Tasto, Vuoto } from '../design/Componenti';
import { GraficoEsperimento } from '../design/Grafici';
import { IlloFlask } from '../design/Illustrazioni';
import { Segno } from '../design/Segno';
import { F, P, S, coloreDiArea } from '../design/tema';
import type { Tema } from '../design/tema';

type Tab = 'registro' | 'esperimenti';

const FORZA_ETI: Record<string, string> = {
  notato: 'Notato una volta',
  ripetuto: 'Notato più volte',
  misurato: 'Misurato',
};

export function Scoperte({ tema }: { tema: Tema }) {
  const { lm, state, lezDaProvare, setLezDaProvare, apriSheet, mostraToast, vibra, refresh } = useLM();
  const [tab, setTab] = useState<Tab>('registro');
  const [nuovoExp, setNuovoExp] = useState(false);
  const [expNome, setExpNome] = useState('');
  const [expInt, setExpInt] = useState('');
  const [expMetrica, setExpMetrica] = useState<Esperimento['metrica']>('energia');
  const [expArea, setExpArea] = useState(state.areeAttive[0] ?? state.aree[0]?.id ?? 'studio');
  const [durataGiorni, setDurataGiorni] = useState<7 | 14>(14);
  const [lezOrigine, setLezOrigine] = useState<string | null>(null);

  useEffect(() => {
    if (lezDaProvare) {
      setExpNome(`«${lezDaProvare.testo}» è confermata?`);
      setExpInt(lezDaProvare.testo);
      setExpArea(lezDaProvare.areaId || state.areeAttive[0] || state.aree[0]?.id || 'studio');
      setLezOrigine(lezDaProvare.id);
      setNuovoExp(true);
      setTab('esperimenti');
      setLezDaProvare(null);
    }
  }, [lezDaProvare, setLezDaProvare, state.aree, state.areeAttive]);

  const funziona = state.lezioni.filter((l) => l.verso === 'si');
  const nonFunziona = state.lezioni.filter((l) => l.verso === 'no');

  const creaExp = () => {
    if (!expNome.trim() || !expInt.trim()) return;
    const inizioBase = lm.addDays(lm.todayKey(), -durataGiorni);
    const inizioInt = lm.todayKey();
    const fine = lm.addDays(inizioInt, durataGiorni);
    lm.creaEsperimento({
      nome: expNome.trim(),
      intervento: expInt.trim(),
      areaId: expArea,
      metrica: expMetrica,
      inizioBaseline: inizioBase,
      inizioIntervento: inizioInt,
      fine,
      lezioneId: lezOrigine,
    });
    setExpNome('');
    setExpInt('');
    setLezOrigine(null);
    setNuovoExp(false);
    vibra('success');
    mostraToast('Esperimento avviato.', { ico: 'flask' });
    refresh();
  };

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: S.s4, paddingBottom: 96, gap: S.s4 }}>
      <Linguette<Tab>
        tema={tema}
        compatto
        attiva={tab}
        onScelta={setTab}
        voci={[
          { id: 'registro', eti: 'Registro', ico: 'registro', conta: state.lezioni.length },
          { id: 'esperimenti', eti: 'Esperimenti', ico: 'flask', conta: state.esperimenti.length },
        ]}
      />

      {tab === 'registro' ? (
        <View style={{ gap: S.s3 }}>
          <Tasto tema={tema} tipo="pieno" ico="plus" testo="Nuova scoperta" onPress={() => apriSheet({ tipo: 'lezione' })} />
          {state.lezioni.length === 0 ? (
            <Vuoto tema={tema} illo={<IlloFlask tema={tema} />} titolo="Nessuna scoperta salvata." sotto="Annota cosa ti aiuta a concentrarti e cosa ti blocca." />
          ) : (
            <>
              {[
                { titolo: 'Funziona', ico: 'funziona' as const, righe: funziona, giraLabel: 'Sposta in Non funziona' },
                { titolo: 'Non funziona', ico: 'nonFunziona' as const, righe: nonFunziona, giraLabel: 'Sposta in Funziona' },
              ].map((sez) => (
                <View key={sez.titolo} style={{ gap: S.s2 }}>
                  <Etichetta tema={tema} testo={sez.titolo} ico={sez.ico} conta={sez.righe.length} />
                  {sez.righe.map((l) => {
                    const ar = state.aree.find((a) => a.id === l.areaId);
                    return (
                      <Card key={l.id} tema={tema} style={{ gap: S.s2 }}>
                        <Text style={{ fontSize: F.testo, fontWeight: P.forte, color: tema.testo1 }}>{l.testo}</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s2, flexWrap: 'wrap' }}>
                          {ar ? <SegnoArea tema={tema} area={ar} compatta /> : null}
                          <Text style={{ fontSize: F.micro, color: tema.testo3 }}>{FORZA_ETI[l.forza] || l.forza}</Text>
                        </View>
                        <View style={{ flexDirection: 'row', gap: S.s2, flexWrap: 'wrap' }}>
                          <Tasto
                            tema={tema}
                            tipo="secondario"
                            misura="mini"
                            ico={l.verso === 'si' ? 'nonFunziona' : 'funziona'}
                            testo={sez.giraLabel}
                            onPress={() => {
                              lm.giraLezione(l.id);
                              vibra('light');
                              refresh();
                            }}
                          />
                          <Tasto
                            tema={tema}
                            tipo="tinta"
                            misura="mini"
                            ico="flask"
                            testo="Metti alla prova"
                            onPress={() => setLezDaProvare({ id: l.id, testo: l.testo, areaId: l.areaId })}
                          />
                          <Tasto tema={tema} tipo="velato" misura="mini" testo="Modifica" onPress={() => apriSheet({ tipo: 'lezione', id: l.id })} />
                        </View>
                      </Card>
                    );
                  })}
                </View>
              ))}
            </>
          )}
        </View>
      ) : (
        <View style={{ gap: S.s3 }}>
          <Tasto
            tema={tema}
            tipo={nuovoExp ? 'secondario' : 'pieno'}
            ico={nuovoExp ? 'x' : 'flask'}
            testo={nuovoExp ? 'Annulla' : 'Nuovo esperimento'}
            onPress={() => setNuovoExp((v) => !v)}
          />
          {nuovoExp ? (
            <Card tema={tema} style={{ gap: S.s3 }}>
              <Campo tema={tema} value={expNome} onChangeText={setExpNome} placeholder="Domanda: es. Studiare al mattino aiuta?" />
              <Campo tema={tema} value={expInt} onChangeText={setExpInt} placeholder="Modifica da provare" />
              <View style={{ flexDirection: 'row', gap: S.s2 }}>
                <Pastiglia tema={tema} attiva={durataGiorni === 7} testo="7 + 7 giorni" onPress={() => setDurataGiorni(7)} />
                <Pastiglia tema={tema} attiva={durataGiorni === 14} testo="14 + 14 giorni" onPress={() => setDurataGiorni(14)} />
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.s2 }}>
                {lm.METRICHE_ESPERIMENTO.map((m) => (
                  <Pastiglia key={m.id} tema={tema} attiva={expMetrica === m.id} testo={m.nome} onPress={() => setExpMetrica(m.id as Esperimento['metrica'])} />
                ))}
              </ScrollView>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.s2 }}>
                {state.aree.filter((a) => state.areeAttive.includes(a.id)).map((a) => (
                  <Pastiglia key={a.id} tema={tema} attiva={expArea === a.id} testo={a.nome} colore={coloreDiArea(tema, a).tinta} onPress={() => setExpArea(a.id)} />
                ))}
              </ScrollView>
              <Tasto tema={tema} tipo="pieno" testo={`Avvia esperimento (${durataGiorni}+${durataGiorni} giorni)`} onPress={creaExp} />
            </Card>
          ) : null}

          {state.esperimenti.length === 0 ? (
            <Vuoto tema={tema} illo={<IlloFlask tema={tema} />} titolo="Nessun esperimento attivo." sotto="Confronta un periodo di base con uno di prova sui tuoi dati reali." />
          ) : (
            state.esperimenti.map((e) => {
              const res = lm.risultatiEsperimento(e);
              return (
                <Card key={e.id} tema={tema} style={{ gap: S.s3 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Segno nome="flask" dim={15} color={tema.azioneTesto} />
                    <Text style={{ flex: 1, fontSize: F.titolo, fontWeight: P.titolo, color: tema.testo1 }}>{e.nome}</Text>
                  </View>
                  <Text style={{ fontSize: F.voce, color: tema.testo2 }}>{e.intervento}</Text>
                  <GraficoEsperimento tema={tema} punti={res.punti} />
                  <View style={{ flexDirection: 'row', gap: S.s2 }}>
                    <View style={{ flex: 1, backgroundColor: tema.superficie2, borderRadius: tema.r.r2, padding: S.s2 }}>
                      <Text style={{ fontSize: F.micro, color: tema.testo3 }}>Prima ({res.baseline.n})</Text>
                      <Text style={{ fontSize: F.nome, fontWeight: P.titolo, color: tema.testo1 }}>
                        {res.baseline.media !== null ? res.baseline.media.toFixed(1) : '—'}
                      </Text>
                    </View>
                    <View style={{ flex: 1, backgroundColor: tema.superficie2, borderRadius: tema.r.r2, padding: S.s2 }}>
                      <Text style={{ fontSize: F.micro, color: tema.testo3 }}>Durante ({res.intervento.n})</Text>
                      <Text style={{ fontSize: F.nome, fontWeight: P.titolo, color: tema.testo1 }}>
                        {res.intervento.media !== null ? res.intervento.media.toFixed(1) : '—'}
                      </Text>
                    </View>
                  </View>
                  <Text style={{ fontSize: F.nota, color: tema.azioneTesto, fontWeight: P.forte }}>
                    {res.effetto !== null
                      ? `Differenza stimata (d): ${res.effetto >= 0 ? '+' : ''}${res.effetto.toFixed(2)}`
                      : 'Raccogli almeno 2 giorni per fase per stimare la differenza.'}
                  </Text>
                </Card>
              );
            })
          )}
        </View>
      )}
    </ScrollView>
  );
}
