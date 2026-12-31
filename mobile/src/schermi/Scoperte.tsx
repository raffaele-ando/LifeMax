/* SCOPERTE — Registro (Funziona / Non funziona) ed Esperimenti N-of-1. */
import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useLM } from '../core/store';
import type { Esperimento } from '../core/tipi/stato';
import { Card, Campo, Etichetta, Linguette, Pastiglia, SegnoArea, Tasto, Vuoto } from '../design/Componenti';
import { Segno } from '../design/Segno';
import { F, P, S, coloreDiArea } from '../design/tema';
import type { Tema } from '../design/tema';

type Tab = 'registro' | 'esperimenti';

const FORZA_ETI: Record<string, string> = {
  una: 'Notato una volta',
  spesso: 'Lo noto ogni volta',
  misurato: 'Misurato',
};

export function Scoperte({ tema }: { tema: Tema }) {
  const { lm, state, apriSheet, mostraToast, vibra, refresh } = useLM();
  const [tab, setTab] = useState<Tab>('registro');
  const [nuovoExp, setNuovoExp] = useState(false);
  const [expNome, setExpNome] = useState('');
  const [expInt, setExpInt] = useState('');
  const [expMetrica, setExpMetrica] = useState<Esperimento['metrica']>('energia');
  const [expArea, setExpArea] = useState(state.areeAttive[0] ?? state.aree[0]?.id ?? 'studio');

  const funziona = state.lezioni.filter((l) => l.verso === 'si');
  const nonFunziona = state.lezioni.filter((l) => l.verso === 'no');

  const creaExp = () => {
    if (!expNome.trim() || !expInt.trim()) return;
    const inizioBase = lm.addDays(lm.todayKey(), -7);
    const inizioInt = lm.todayKey();
    const fine = lm.addDays(inizioInt, 7);
    lm.creaEsperimento({
      nome: expNome.trim(),
      intervento: expInt.trim(),
      areaId: expArea,
      metrica: expMetrica,
      inizioBaseline: inizioBase,
      inizioIntervento: inizioInt,
      fine,
      lezioneId: null,
    });
    setExpNome('');
    setExpInt('');
    setNuovoExp(false);
    vibra('success');
    mostraToast('Esperimento avviato.', { ico: 'flask' });
    refresh();
  };

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: S.s4, paddingBottom: 110, gap: S.s4 }}>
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
            <Vuoto tema={tema} titolo="Nessuna scoperta salvata." sotto="Annota cosa ti aiuta a concentrarti e cosa ti blocca." />
          ) : (
            <>
              <View style={{ gap: S.s2 }}>
                <Etichetta tema={tema} testo="Funziona" ico="funziona" conta={funziona.length} />
                {funziona.map((l) => {
                  const ar = state.aree.find((a) => a.id === l.areaId);
                  return (
                    <Card key={l.id} tema={tema} style={{ gap: S.s2 }}>
                      <Text style={{ fontSize: F.testo, fontWeight: P.forte, color: tema.testo1 }}>{l.testo}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s2, flexWrap: 'wrap' }}>
                        {ar ? <SegnoArea tema={tema} area={ar} compatta /> : null}
                        <Text style={{ fontSize: F.micro, color: tema.testo3 }}>{FORZA_ETI[l.forza] || l.forza}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: S.s2 }}>
                        <Tasto
                          tema={tema}
                          tipo="secondario"
                          misura="mini"
                          ico="nonFunziona"
                          testo="Sposta in Non funziona"
                          onPress={() => {
                            lm.giraLezione(l.id);
                            vibra('light');
                            refresh();
                          }}
                        />
                        <Tasto tema={tema} tipo="velato" misura="mini" testo="Modifica" onPress={() => apriSheet({ tipo: 'lezione', id: l.id })} />
                      </View>
                    </Card>
                  );
                })}
              </View>
              <View style={{ gap: S.s2 }}>
                <Etichetta tema={tema} testo="Non funziona" ico="nonFunziona" conta={nonFunziona.length} />
                {nonFunziona.map((l) => {
                  const ar = state.aree.find((a) => a.id === l.areaId);
                  return (
                    <Card key={l.id} tema={tema} style={{ gap: S.s2 }}>
                      <Text style={{ fontSize: F.testo, fontWeight: P.forte, color: tema.testo1 }}>{l.testo}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s2, flexWrap: 'wrap' }}>
                        {ar ? <SegnoArea tema={tema} area={ar} compatta /> : null}
                        <Text style={{ fontSize: F.micro, color: tema.testo3 }}>{FORZA_ETI[l.forza] || l.forza}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: S.s2 }}>
                        <Tasto
                          tema={tema}
                          tipo="secondario"
                          misura="mini"
                          ico="funziona"
                          testo="Sposta in Funziona"
                          onPress={() => {
                            lm.giraLezione(l.id);
                            vibra('light');
                            refresh();
                          }}
                        />
                        <Tasto tema={tema} tipo="velato" misura="mini" testo="Modifica" onPress={() => apriSheet({ tipo: 'lezione', id: l.id })} />
                      </View>
                    </Card>
                  );
                })}
              </View>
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
              <Campo tema={tema} value={expInt} onChangeText={setExpInt} placeholder="Modifica da provare (7 giorni)" />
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
              <Tasto tema={tema} tipo="pieno" testo="Avvia esperimento (7+7 giorni)" onPress={creaExp} />
            </Card>
          ) : null}

          {state.esperimenti.length === 0 ? (
            <Vuoto tema={tema} titolo="Nessun esperimento attivo." sotto="Confronta una settimana di base con una settimana di prova sui tuoi dati reali." />
          ) : (
            state.esperimenti.map((e) => {
              const res = lm.risultatiEsperimento(e);
              return (
                <Card key={e.id} tema={tema} style={{ gap: S.s2 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Segno nome="flask" dim={15} color={tema.azioneTesto} />
                    <Text style={{ flex: 1, fontSize: F.titolo, fontWeight: P.titolo, color: tema.testo1 }}>{e.nome}</Text>
                  </View>
                  <Text style={{ fontSize: F.voce, color: tema.testo2 }}>{e.intervento}</Text>
                  <View style={{ flexDirection: 'row', gap: S.s2, paddingTop: 4 }}>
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
