/* CONCENTRAZIONE — il visore scuro di Kubo a schermo intero. */
import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLM } from '../core/store';
import {
  chiudiESalvaMinuti,
  fmtCrono,
  pausaSaltata,
  riprendiTimer,
  sospendiTimer,
  timerProgresso,
  timerResta,
  tipiTimer,
} from '../core/timer';
import { Tasto } from '../design/Componenti';
import { AnelloProgresso } from '../design/Grafici';
import { Segno } from '../design/Segno';
import { F, P, S, SERIF } from '../design/tema';
import type { Tema } from '../design/tema';

function ConcentrazioneInterno({ tema }: { tema: Tema }) {
  useKeepAwake();
  const insets = useSafeAreaInsets();
  const { lm, state, timerVivo, nowMs, chiudiConcentrazione, apriSheet, mostraToast, vibra, refresh } = useLM();

  if (!timerVivo) return null;
  const T = tipiTimer(lm)[timerVivo.tipo];
  const az = timerVivo.azioneId ? state.azioni.find((x) => x.id === timerVivo.azioneId) : undefined;
  const ferma = !!timerVivo.fermoDa;
  const resta = timerResta(timerVivo, nowMs);
  const prog = timerProgresso(timerVivo, nowMs);
  const coloreAnello = timerVivo.inPausa || ferma ? tema.timerAnelloPausa : tema.timerAnello;

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: tema.timerFondo,
        paddingTop: insets.top + S.s4,
        paddingBottom: Math.max(insets.bottom, S.s5),
        paddingHorizontal: S.s5,
        justifyContent: 'space-between',
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Segno nome={T.ico} dim={13} color={tema.timerTesto2} />
          <Text style={{ fontSize: F.voce, fontWeight: P.titolo, color: tema.timerTesto2 }}>
            {timerVivo.inPausa ? 'Pausa' : ferma ? 'In pausa' : T.nome}
            {timerVivo.tipo === 'pomodoro' && !timerVivo.inPausa ? ` · blocco ${timerVivo.ciclo || 1}` : ''}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Torna all’app"
          onPress={chiudiConcentrazione}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: tema.timerTasto,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Segno nome="x" dim={18} color={tema.timerTesto1} />
        </Pressable>
      </View>

      <View style={{ alignItems: 'center', gap: S.s5 }}>
        <Text
          numberOfLines={2}
          style={{
            fontSize: F.sezione,
            fontWeight: P.titolo,
            color: tema.timerTesto1,
            textAlign: 'center',
          }}
        >
          {az?.testo || timerVivo.testo || 'Concentrazione'}
        </Text>

        <AnelloProgresso dim={248} spessore={10} progresso={prog} colore={coloreAnello} traccia={tema.timerTraccia}>
          <View style={{ alignItems: 'center', gap: 4 }}>
            <Text
              style={{
                fontFamily: SERIF,
                fontSize: 54,
                fontWeight: P.display,
                color: tema.timerTesto1,
                fontVariant: ['tabular-nums'],
              }}
            >
              {fmtCrono(resta)}
            </Text>
            <Text style={{ fontSize: F.voce, color: tema.timerTesto3 }}>
              {timerVivo.tipo === 'libero' ? 'trascorsi' : timerVivo.inPausa ? 'di pausa' : 'restano'}
            </Text>
          </View>
        </AnelloProgresso>
      </View>

      <View style={{ gap: S.s3 }}>
        {timerVivo.inPausa ? (
          <Tasto
            tema={tema}
            tipo="pieno"
            misura="grande"
            ico="play"
            testo="Salta la pausa"
            onPress={() => {
              pausaSaltata(lm);
              vibra('medium');
              refresh();
            }}
          />
        ) : (
          <Tasto
            tema={tema}
            tipo="secondario"
            misura="grande"
            ico={ferma ? 'play' : 'pause'}
            testo={ferma ? 'Riprendi' : 'Pausa'}
            style={{ backgroundColor: tema.timerTasto, borderColor: 'transparent' }}
            onPress={() => {
              if (ferma) riprendiTimer(lm);
              else sospendiTimer(lm);
              vibra('light');
              refresh();
            }}
          >
            <Text style={{ fontSize: F.nome, fontWeight: P.titolo, color: tema.timerTesto1 }}>{ferma ? '' : ''}</Text>
          </Tasto>
        )}

        <Tasto
          tema={tema}
          tipo="chiude"
          misura="grande"
          ico="check"
          testo="Fatto"
          onPress={() => {
            const min = chiudiESalvaMinuti(lm, true);
            chiudiConcentrazione();
            vibra('success');
            mostraToast(min > 0 ? `Attività completata (+${min} min).` : 'Attività completata.', { ico: 'check' });
            refresh();
          }}
        />

        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Pressable
            onPress={() => {
              const min = chiudiESalvaMinuti(lm, false);
              chiudiConcentrazione();
              vibra('light');
              mostraToast(min > 0 ? `Sessione salvata (${min} min).` : 'Timer terminato.', { ico: 'durata' });
              refresh();
            }}
            style={{ padding: S.s2 }}
          >
            <Text style={{ fontSize: F.voce, fontWeight: P.forte, color: tema.timerTesto2 }}>Termina sessione</Text>
          </Pressable>
          <Pressable
            onPress={() =>
              apriSheet({
                tipo: 'timer',
                azioneId: timerVivo.azioneId,
                areaId: timerVivo.areaId,
                testo: timerVivo.testo,
                cambia: true,
              })
            }
            style={{ padding: S.s2 }}
          >
            <Text style={{ fontSize: F.voce, fontWeight: P.forte, color: tema.timerTesto2 }}>Cambia timer</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export function ConcentrazioneOverlay({ tema }: { tema: Tema }) {
  const { concentrazioneAperta, timerVivo, chiudiConcentrazione } = useLM();
  return (
    <Modal visible={concentrazioneAperta && !!timerVivo} animationType="fade" onRequestClose={chiudiConcentrazione}>
      <ConcentrazioneInterno tema={tema} />
    </Modal>
  );
}
