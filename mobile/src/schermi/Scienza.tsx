/* BASI SCIENTIFICHE — le ricerche dietro ogni funzione di LifeMax. */
import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { PRINCIPI } from '../core/scienza';
import type { Principio } from '../core/scienza';
import { useLM } from '../core/store';
import { Card, Tasto } from '../design/Componenti';
import { Segno } from '../design/Segno';
import { F, P, S } from '../design/tema';
import type { Tema } from '../design/tema';

const ETICHETTA: Record<Principio['evidenza'], string> = {
  alta: 'Prove forti',
  media: 'Prove medie',
  euristica: 'Pratica clinica',
};

export function Scienza({ tema }: { tema: Tema }) {
  const { setSubPlancia } = useLM();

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
      <Text style={{ fontSize: F.grande, fontWeight: P.display, color: tema.testo1 }}>Basi scientifiche</Text>
      <Text style={{ fontSize: F.testo, color: tema.testo2 }}>Le ricerche dietro ogni funzione, con le fonti.</Text>

      <Card tema={tema} style={{ gap: S.s1 }}>
        <Text style={{ fontSize: F.voce, color: tema.testo2, lineHeight: 20 }}>
          <Text style={{ fontWeight: P.titolo, color: tema.successoTesto }}>Prove forti</Text> più studi di alta qualità.{'\n'}
          <Text style={{ fontWeight: P.titolo, color: tema.azioneTesto }}>Prove medie</Text> studi solidi, non definitivi.{'\n'}
          <Text style={{ fontWeight: P.titolo, color: tema.testo1 }}>Pratica clinica</Text> usata dagli esperti, non ancora dimostrata.
        </Text>
      </Card>

      {PRINCIPI.map((p) => {
        const bg =
          p.evidenza === 'alta' ? tema.successoTenue : p.evidenza === 'media' ? tema.azioneTenue : tema.superficie2;
        const fg =
          p.evidenza === 'alta' ? tema.successoTesto : p.evidenza === 'media' ? tema.azioneTesto : tema.testo2;
        return (
          <Card key={p.titolo} tema={tema} style={{ gap: S.s2 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: S.s2 }}>
              <Text style={{ flex: 1, fontSize: F.titolo, fontWeight: P.titolo, color: tema.testo1 }}>{p.titolo}</Text>
              <View style={{ backgroundColor: bg, borderRadius: tema.r.tondo, paddingHorizontal: 9, paddingVertical: 3 }}>
                <Text style={{ fontSize: F.micro, fontWeight: P.titolo, color: fg }}>{ETICHETTA[p.evidenza]}</Text>
              </View>
            </View>
            <Text style={{ fontSize: F.testo, color: tema.testo2, lineHeight: 21 }}>{p.claim}</Text>
            <Text style={{ fontSize: F.voce, color: tema.testo1, lineHeight: 19 }}>
              <Text style={{ fontWeight: P.titolo }}>Nell’app: </Text>
              {p.uso}
            </Text>
            <View style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-start', paddingTop: 2 }}>
              <Segno nome="fonte" dim={13} color={tema.testo3} />
              <Text style={{ flex: 1, fontSize: F.nota, color: tema.testo3, lineHeight: 17 }}>{p.fonti}</Text>
            </View>
          </Card>
        );
      })}
    </ScrollView>
  );
}
