/* PROFILO — replica 1:1 di `src/schermi/Profilo.tsx`. */
import React, { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { useLM } from '../core/store';
import { Card, Riga } from '../design/Componenti';
import { F, P, S } from '../design/tema';
import type { Tema } from '../design/tema';

export function Profilo({ tema }: { tema: Tema }) {
  const { lm, state, apriSheet, setPorta, setSubPlancia, refresh } = useLM();
  const [nome, setNome] = useState(state.profilo.nome || '');
  const [visione, setVisione] = useState(state.profilo.visione || '');

  useEffect(() => {
    setNome(state.profilo.nome || '');
    setVisione(state.profilo.visione || '');
  }, [state.profilo.nome, state.profilo.visione]);

  const r = state.profilo.ritmo;
  const pasti = (r.pasti || []).length;
  const cal = state.profilo.calendari || {};
  const collegati = ([['google', 'Google'], ['microsoft', 'Outlook']] as const)
    .filter(([k]) => !!cal[k]?.collegato)
    .map((x) => x[1]);

  const bil = lm.bilancio(30);
  const prom = state.profilo.promemoria;
  const promAttivi = prom && (prom.voci.mattina.on || prom.voci.checkin.on || prom.voci.sera.on);
  const iniziale = (nome.trim() || 'Tu').charAt(0).toUpperCase();

  const salva = () => {
    const s = lm.load();
    if (s.profilo.nome !== nome.trim() || s.profilo.visione !== visione.trim()) {
      s.profilo.nome = nome.trim();
      s.profilo.visione = visione.trim();
      lm.save();
      refresh();
    }
  };

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: S.s4, paddingBottom: 96, gap: S.s4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s4, paddingTop: S.s2 }}>
        <View
          style={{
            width: 60,
            height: 60,
            borderRadius: 30,
            backgroundColor: tema.azioneTenue,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontSize: F.grande, fontWeight: P.display, color: tema.azioneTesto }}>{iniziale}</Text>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <TextInput
            value={nome}
            onChangeText={setNome}
            onBlur={salva}
            placeholder="Il tuo nome"
            placeholderTextColor={tema.testo3}
            style={{ fontSize: F.sezione, fontWeight: P.titolo, color: tema.testo1, padding: 0 }}
          />
          <TextInput
            value={visione}
            onChangeText={setVisione}
            onBlur={salva}
            placeholder="Il tuo obiettivo"
            placeholderTextColor={tema.testo3}
            multiline
            style={{ fontSize: F.voce, color: tema.testo2, padding: 0 }}
          />
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: S.s2 }}>
        {[
          { val: String(lm.streak().corrente), eti: 'giorni di fila' },
          { val: String(lm.quanteFatte()), eti: 'attività fatte in tutto' },
          { val: bil.messe ? `${Math.round(bil.tasso * 100)}%` : '—', eti: 'fatte negli ultimi 30 giorni' },
        ].map((k) => (
          <Card key={k.eti} tema={tema} pad={S.s3} style={{ flex: 1, alignItems: 'center', gap: 2 }}>
            <Text style={{ fontSize: F.sezione, fontWeight: P.display, color: tema.testo1 }}>{k.val}</Text>
            <Text style={{ fontSize: F.micro, color: tema.testo2, textAlign: 'center' }}>{k.eti}</Text>
          </Card>
        ))}
      </View>

      <Card tema={tema} pad={0}>
        <Riga tema={tema} ico="aree" titolo="Aree" valore={`${state.areeAttive.length} attive`} onPress={() => apriSheet({ tipo: 'aree' })} />
        <Riga
          tema={tema}
          ico="ritmo"
          titolo="Sonno e pasti"
          valore={`${r.sonno || '—'}–${r.sveglia || '—'}${pasti ? ` · ${pasti} pasti` : ''}`}
          onPress={() => apriSheet({ tipo: 'ritmo' })}
        />
        <Riga tema={tema} ico="campana" titolo="Promemoria" valore={promAttivi ? 'Attivi' : 'Spenti'} onPress={() => apriSheet({ tipo: 'promemoria' })} />
        <Riga tema={tema} ico="calendarioCollegato" titolo="Calendari collegati" valore={collegati.join(', ') || 'Nessuno'} onPress={() => apriSheet({ tipo: 'calendari' })} ultimo />
      </Card>

      <Card tema={tema} pad={0}>
        <Riga
          tema={tema}
          ico="quaderno"
          titolo="Diario"
          onPress={() => {
            setSubPlancia('diario');
            setPorta('plancia');
          }}
        />
        <Riga tema={tema} ico="ingranaggio" titolo="Impostazioni" onPress={() => apriSheet({ tipo: 'impostazioni' })} ultimo />
      </Card>
    </ScrollView>
  );
}
