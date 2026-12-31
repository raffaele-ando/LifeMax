/* PROFILO — tu, i tuoi numeri, e le impostazioni in righe. */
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

  const bil = lm.bilancio(30);
  const r = state.profilo.ritmo;
  const pasti = (r.pasti || []).length;
  const prom = state.profilo.promemoria;
  const promOn = prom && (prom.voci.mattina.on || prom.voci.checkin.on || prom.voci.sera.on) ? 'Attivi' : 'Spenti';
  const iniziale = (nome.trim() || 'Tu').charAt(0).toUpperCase();

  const salvaProfilo = () => {
    const s = lm.load();
    if (s.profilo.nome !== nome.trim() || s.profilo.visione !== visione.trim()) {
      s.profilo.nome = nome.trim();
      s.profilo.visione = visione.trim();
      lm.save();
      refresh();
    }
  };

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: S.s4, paddingBottom: 110, gap: S.s4 }}>
      <Card tema={tema} style={{ flexDirection: 'row', alignItems: 'center', gap: S.s4 }}>
        <View
          style={{
            width: 58,
            height: 58,
            borderRadius: 29,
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
            onBlur={salvaProfilo}
            placeholder="Il tuo nome"
            placeholderTextColor={tema.testo3}
            style={{ fontSize: F.sezione, fontWeight: P.titolo, color: tema.testo1, padding: 0 }}
          />
          <TextInput
            value={visione}
            onChangeText={setVisione}
            onBlur={salvaProfilo}
            placeholder="Il tuo obiettivo"
            placeholderTextColor={tema.testo3}
            multiline
            style={{ fontSize: F.voce, color: tema.testo2, padding: 0 }}
          />
        </View>
      </Card>

      <View style={{ flexDirection: 'row', gap: S.s2 }}>
        {[
          { val: String(lm.streak().corrente), eti: 'Giorni di fila' },
          { val: String(lm.quanteFatte()), eti: 'Attività fatte' },
          { val: bil.messe ? `${Math.round(bil.tasso * 100)}%` : '—', eti: 'Ultimi 30 gg' },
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
        <Riga tema={tema} ico="campana" titolo="Promemoria" valore={promOn} onPress={() => apriSheet({ tipo: 'promemoria' })} />
        <Riga
          tema={tema}
          ico="palette"
          titolo="Aspetto e suoni"
          valore={state.profilo.modo === 'dark' ? 'Scuro' : state.profilo.modo === 'light' ? 'Chiaro' : 'Auto'}
          onPress={() => apriSheet({ tipo: 'aspetto' })}
          ultimo
        />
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
        <Riga tema={tema} ico="save" titolo="Backup e ripristino" onPress={() => apriSheet({ tipo: 'backup' })} />
        <Riga tema={tema} ico="sparkles" titolo="Dati di esempio" valore={state.demo ? 'Attivi' : 'Assenti'} onPress={() => apriSheet({ tipo: 'esempio' })} />
        <Riga
          tema={tema}
          ico="atom"
          titolo="Basi scientifiche"
          onPress={() => {
            setSubPlancia('scienza');
            setPorta('plancia');
          }}
        />
        <Riga tema={tema} ico="aiuto" titolo="Come si usa" onPress={() => apriSheet({ tipo: 'guida' })} />
        <Riga tema={tema} ico="terminale" titolo="Diagnostica" onPress={() => apriSheet({ tipo: 'diagnostica' })} ultimo />
      </Card>
    </ScrollView>
  );
}
