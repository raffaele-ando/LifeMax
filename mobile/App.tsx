/* LIFEMAX MOBILE — React Native + Expo SDK 52.
   Shell principale: caricamento asincrono del core con AsyncStorage idratato,
   onboarding, 3 porte (Oggi / Attività / Andamento) + Profilo, mini-timer,
   nota rapida globale, fogli modali e notifiche locali. */
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ApiLM } from './src/core/dati/dati';
import { initCore } from './src/core/poly';
import { LMProvider, useLM } from './src/core/store';
import type { PortaId, SubOggi } from './src/core/store';
import { fmtCrono, timerResta } from './src/core/timer';
import type { NomeSegno } from './src/core/icone';
import { Linguette, Tasto } from './src/design/Componenti';
import { Marchio } from './src/design/Marchi';
import { Segno } from './src/design/Segno';
import { F, P, S, useTema } from './src/design/tema';
import { Benvenuto } from './src/schermi/Benvenuto';
import { Adesso } from './src/schermi/Adesso';
import { Giornata } from './src/schermi/Giornata';
import { Rituali } from './src/schermi/Rituali';
import { Attivita } from './src/schermi/Attivita';
import { Panoramica } from './src/schermi/Panoramica';
import { Scoperte } from './src/schermi/Scoperte';
import { Profilo } from './src/schermi/Profilo';
import { Scienza } from './src/schermi/Scienza';
import { ConcentrazioneOverlay } from './src/schermi/Concentrazione';
import { FogliHost } from './src/fogli/FogliHost';
import { NotaRapidaModal } from './src/fogli/NotaRapidaModal';

const PORTE_BARRA: { id: PortaId; eti: string; ico: NomeSegno }[] = [
  { id: 'oggi', eti: 'Oggi', ico: 'target' },
  { id: 'inbox', eti: 'Attività', ico: 'lista' },
  { id: 'plancia', eti: 'Andamento', ico: 'dashboard' },
  { id: 'profilo', eti: 'Profilo', ico: 'user' },
];

function AppShell() {
  const insets = useSafeAreaInsets();
  const {
    lm,
    state,
    porta,
    setPorta,
    subOggi,
    setSubOggi,
    subPlancia,
    setSubPlancia,
    timerVivo,
    nowMs,
    apriConcentrazione,
    concentrazioneAperta,
    apriNotaRapida,
    toast,
    nascondiToast,
    confirm,
    chiudiConferma,
    vibra,
    refresh,
  } = useLM();
  const tema = useTema(state.profilo.modo, state.profilo.skin);

  if (!state.onboarded) {
    return (
      <>
        <StatusBar barStyle={tema.scuro ? 'light-content' : 'dark-content'} backgroundColor={tema.pagina} />
        <Benvenuto tema={tema} />
        {toast ? (
          <View
            style={{
              position: 'absolute',
              left: S.s4,
              right: S.s4,
              bottom: Math.max(insets.bottom, S.s4) + S.s2,
              backgroundColor: tema.testo1,
              borderRadius: tema.r.r2,
              paddingHorizontal: S.s4,
              paddingVertical: S.s3,
              flexDirection: 'row',
              alignItems: 'center',
              gap: S.s2,
            }}
          >
            <Text style={{ flex: 1, fontSize: F.voce, fontWeight: P.forte, color: tema.superficie1 }}>{toast.testo}</Text>
          </View>
        ) : null}
      </>
    );
  }

  const mostraBandaDemo = state.demo && !state.demoChiusa;
  const titoloPorta =
    porta === 'oggi' ? 'Oggi' : porta === 'inbox' ? 'Attività' : porta === 'plancia' ? 'Andamento' : 'Profilo';
  const badgeInbox = state.inbox.length;

  let corpo: React.ReactNode = null;
  if (porta === 'oggi') {
    corpo = subOggi === 'adesso' ? <Adesso tema={tema} /> : subOggi === 'giornata' ? <Giornata tema={tema} /> : <Rituali tema={tema} />;
  } else if (porta === 'inbox') {
    corpo = <Attivita tema={tema} />;
  } else if (porta === 'plancia') {
    if (subPlancia === 'scoperte') corpo = <Scoperte tema={tema} />;
    else if (subPlancia === 'scienza') corpo = <Scienza tema={tema} />;
    else corpo = <Panoramica tema={tema} />;
  } else {
    corpo = <Profilo tema={tema} />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: tema.pagina }}>
      <StatusBar barStyle={tema.scuro ? 'light-content' : 'dark-content'} backgroundColor={tema.superficie1} />

      {/* Banda dati di esempio */}
      {mostraBandaDemo ? (
        <View
          style={{
            paddingTop: insets.top + 6,
            paddingBottom: 6,
            paddingHorizontal: S.s4,
            backgroundColor: tema.oroTenue,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: S.s2,
          }}
        >
          <Text style={{ flex: 1, fontSize: F.nota, fontWeight: P.forte, color: tema.testo1 }}>
            Stai vedendo dati di esempio.
          </Text>
          <Pressable
            onPress={() => {
              lm.togliEsempio();
              vibra('light');
              refresh();
            }}
          >
            <Text style={{ fontSize: F.nota, fontWeight: P.titolo, color: tema.azioneTesto }}>Rimuovi</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Header con titolo porta + nota rapida + sottolinguette */}
      <View
        style={{
          backgroundColor: tema.superficie1,
          paddingTop: mostraBandaDemo ? S.s2 : insets.top + S.s2,
          paddingBottom: S.s3,
          paddingHorizontal: S.s4,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: tema.lineaDecor,
          gap: S.s3,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s2 }}>
            <Marchio dim={24} color={tema.azione} />
            <Text style={{ fontSize: F.sezione, fontWeight: P.display, color: tema.testo1 }}>{titoloPorta}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Nuova nota rapida"
            onPress={() => {
              vibra('light');
              apriNotaRapida();
            }}
            style={{
              width: 38,
              height: 38,
              borderRadius: 19,
              backgroundColor: tema.azioneTenue,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Segno nome="plus" dim={18} color={tema.azioneTesto} />
          </Pressable>
        </View>

        {porta === 'oggi' ? (
          <Linguette<SubOggi>
            tema={tema}
            compatto
            attiva={subOggi}
            onScelta={setSubOggi}
            voci={[
              { id: 'adesso', eti: 'Adesso', ico: 'adesso' },
              { id: 'giornata', eti: 'La giornata', ico: 'giornata' },
              { id: 'rituali', eti: 'Rituali', ico: 'rituali' },
            ]}
          />
        ) : null}

        {porta === 'plancia' && subPlancia !== 'diario' && subPlancia !== 'scienza' ? (
          <Linguette<'riepilogo' | 'scoperte'>
            tema={tema}
            compatto
            attiva={subPlancia === 'scoperte' ? 'scoperte' : 'riepilogo'}
            onScelta={(s) => setSubPlancia(s)}
            voci={[
              { id: 'riepilogo', eti: 'Riepilogo', ico: 'riepilogo' },
              { id: 'scoperte', eti: 'Scoperte', ico: 'scoperte' },
            ]}
          />
        ) : null}
      </View>

      {/* Contenuto */}
      <View style={{ flex: 1 }}>{corpo}</View>

      {/* Mini-timer flottante quando il timer gira in background */}
      {timerVivo && !concentrazioneAperta ? (
        <Pressable
          onPress={apriConcentrazione}
          style={{
            position: 'absolute',
            left: S.s4,
            right: S.s4,
            bottom: Math.max(insets.bottom, S.s2) + 70,
            backgroundColor: tema.timerFondo,
            borderRadius: tema.r.tondo,
            paddingHorizontal: S.s4,
            paddingVertical: S.s2 + 2,
            flexDirection: 'row',
            alignItems: 'center',
            gap: S.s3,
          }}
        >
          <Segno nome="durata" dim={15} color={tema.timerAnello} />
          <Text numberOfLines={1} style={{ flex: 1, fontSize: F.voce, fontWeight: P.forte, color: tema.timerTesto1 }}>
            {timerVivo.testo || 'Concentrazione'}
          </Text>
          <Text style={{ fontSize: F.testo, fontWeight: P.display, color: tema.timerAnello, fontVariant: ['tabular-nums'] }}>
            {fmtCrono(timerResta(timerVivo, nowMs))}
          </Text>
        </Pressable>
      ) : null}

      {/* Toast in basso sopra la barra */}
      {toast ? (
        <Pressable
          onPress={nascondiToast}
          style={{
            position: 'absolute',
            left: S.s4,
            right: S.s4,
            bottom: Math.max(insets.bottom, S.s2) + (timerVivo ? 124 : 72),
            backgroundColor: tema.testo1,
            borderRadius: tema.r.r2,
            paddingHorizontal: S.s4,
            paddingVertical: S.s3,
            flexDirection: 'row',
            alignItems: 'center',
            gap: S.s2,
          }}
        >
          {toast.ico ? <Segno nome={toast.ico} dim={15} color={tema.superficie1} /> : null}
          <Text style={{ flex: 1, fontSize: F.voce, fontWeight: P.forte, color: tema.superficie1 }}>{toast.testo}</Text>
        </Pressable>
      ) : null}

      {/* Tab Bar inferiore (3 porte + Profilo) */}
      <View
        style={{
          backgroundColor: tema.superficie1,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: tema.lineaDecor,
          paddingTop: S.s2,
          paddingBottom: Math.max(insets.bottom, S.s2),
          flexDirection: 'row',
        }}
      >
        {PORTE_BARRA.map((item) => {
          const on = porta === item.id;
          const col = on ? tema.azioneTesto : tema.testo2;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => {
                vibra('light');
                setPorta(item.id);
              }}
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 46 }}
            >
              <View>
                <Segno nome={item.ico} dim={18} color={col} acceso={on} />
                {item.id === 'inbox' && badgeInbox > 0 ? (
                  <View
                    style={{
                      position: 'absolute',
                      top: -5,
                      right: -10,
                      minWidth: 16,
                      height: 16,
                      borderRadius: 8,
                      backgroundColor: tema.azione,
                      alignItems: 'center',
                      justifyContent: 'center',
                      paddingHorizontal: 3,
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: P.display, color: tema.bianco }}>{badgeInbox}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={{ fontSize: F.micro, fontWeight: on ? P.titolo : P.forte, color: col }}>{item.eti}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Modali globali */}
      <ConcentrazioneOverlay tema={tema} />
      <NotaRapidaModal tema={tema} />
      <FogliHost tema={tema} />

      {/* Conferma distruttiva */}
      <Modal visible={!!confirm} transparent animationType="fade" onRequestClose={chiudiConferma}>
        <View style={{ flex: 1, backgroundColor: tema.velo, justifyContent: 'center', padding: S.s5 }}>
          <View style={{ backgroundColor: tema.superficie1, borderRadius: tema.r.r3, padding: S.s5, gap: S.s3 }}>
            <Text style={{ fontSize: F.titolo, fontWeight: P.titolo, color: tema.testo1 }}>{confirm?.titolo}</Text>
            <Text style={{ fontSize: F.testo, color: tema.testo2, lineHeight: 22 }}>{confirm?.messaggio}</Text>
            <View style={{ flexDirection: 'row', gap: S.s2, paddingTop: S.s2 }}>
              <Tasto tema={tema} tipo="secondario" testo="Annulla" style={{ flex: 1 }} onPress={chiudiConferma} />
              <Tasto
                tema={tema}
                tipo={confirm?.pericolo ? 'pericolo' : 'pieno'}
                testo={confirm?.confermaLabel || 'Conferma'}
                style={{ flex: 1 }}
                onPress={() => {
                  const fn = confirm?.onConferma;
                  chiudiConferma();
                  fn?.();
                }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

export default function App() {
  const [lm, setLm] = useState<ApiLM | null>(null);

  useEffect(() => {
    let attivo = true;
    void initCore().then((api) => {
      if (attivo) setLm(api);
    });
    return () => {
      attivo = false;
    };
  }, []);

  if (!lm) {
    return (
      <View style={{ flex: 1, backgroundColor: '#f6f6f6', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <Marchio dim={48} color="#0151e3" />
        <ActivityIndicator size="small" color="#0151e3" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <LMProvider lm={lm}>
        <AppShell />
      </LMProvider>
    </SafeAreaProvider>
  );
}
