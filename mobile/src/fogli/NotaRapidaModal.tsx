/* NOTA RAPIDA — cattura istantanea accessibile da ogni schermata con «+». */
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useLM } from '../core/store';
import { Campo, FoglioModal, Tasto } from '../design/Componenti';
import { F, S } from '../design/tema';
import type { Tema } from '../design/tema';

export function NotaRapidaModal({ tema }: { tema: Tema }) {
  const { lm, notaRapidaAperta, chiudiNotaRapida, mostraToast, vibra, refresh } = useLM();
  const [testo, setTesto] = useState('');

  const salva = () => {
    const t = testo.trim();
    if (!t) return;
    lm.cattura(t);
    setTesto('');
    chiudiNotaRapida();
    vibra('success');
    mostraToast('Nota salvata (+1 punto).', { ico: 'inbox' });
    refresh();
  };

  return (
    <FoglioModal tema={tema} visibile={notaRapidaAperta} titolo="Nota rapida" onChiudi={chiudiNotaRapida} scrollabile={false}>
      <View style={{ gap: S.s3 }}>
        <Text style={{ fontSize: F.voce, color: tema.testo2 }}>
          Scrivi quello che ti passa per la testa. Decidi dopo dove metterlo, in «Da sistemare».
        </Text>
        <Campo
          tema={tema}
          value={testo}
          onChangeText={setTesto}
          placeholder="Es. chiamare il dentista"
          autoFocus
          multiline
          onSubmitEditing={salva}
        />
        <Tasto tema={tema} tipo="pieno" misura="grande" testo="Salva nota" disabled={!testo.trim()} onPress={salva} />
      </View>
    </FoglioModal>
  );
}
