/* LIFEMAX MOBILE — Replica 1:1 di `src/cornice/TestaPorta.tsx` e `src/cornice/Voci.tsx`.
   Niente barra logo fittizia: in cima `TestaPorta` (sezioni della porta + avatar
   Profilo a destra), in fondo `Barra` (3 porte + tasto circolare `+` dentro la barra). */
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
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ApiLM } from './src/core/dati/dati';
import { initCore } from './src/core/poly';
import { LMProvider, useLM } from './src/core/store';
import type { PortaId, SubInbox, SubOggi } from './src/core/store';
import { fmtCrono, timerResta } from './src/core/timer';
import { ritualeDellOra, statoRituale } from './src/core/viste';
import type { NomeSegno } from './src/core/icone';
import { Tasto } from './src/design/Componenti';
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

const PORTE_TRE: { id: PortaId; eti: string; ico: NomeSegno }[] = [
  { id: 'oggi', eti: 'Oggi', ico: 'target' },
  { id: 'inbox', eti: 'Attività', ico: 'lista' },
  { id: 'plancia', eti: 'Andamento', ico: 'dashboard' },
];

function SegPorta<T extends string>({
  tema,
  voci,
  attiva,
  onScelta,
}: {
  tema: ReturnType<typeof useTema>;
  voci: { id: T; eti: string; ico: NomeSegno; badge?: number; punto?: boolean }[];
  attiva: T;
  onScelta: (id: T) => void;
}) {
  return (
    <View
      style={{
        flex: 1,
        flexDirection: 'row',
        backgroundColor: tema.superficie2,
        borderRadius: tema.r.r2,
        padding: 3,
        gap: 2,
      }}
    >
      {voci.map((v) => {
        const on = v.id === attiva;
        return (
          <Pressable
            key={v.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onScelta(v.id)}
            style={{
              flex: 1,
              minHeight: 36,
              borderRadius: Math.max(6, tema.r.r2 - 3),
              backgroundColor: on ? tema.superficie1 : 'transparent',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
              paddingHorizontal: 6,
            }}
          >
            <View>
              <Segno nome={v.ico} dim={13} color={on ? tema.azioneTesto : tema.testo2} acceso={on} />
              {v.punto && !on ? (
                <View
                  style={{
                    position: 'absolute',
                    top: -2,
                    right: -4,
                    width: 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: tema.azione,
                  }}
                />
              ) : null}
            </View>
            <Text
              numberOfLines={1}
              style={{
                fontSize: F.nota,
                fontWeight: on ? P.titolo : P.forte,
                color: on ? tema.testo1 : tema.testo2,
              }}
            >
              {v.eti}
            </Text>
            {v.badge !== undefined && v.badge > 0 ? (
              <View
                style={{
                  minWidth: 16,
                  height: 16,
                  borderRadius: 8,
                  backgroundColor: on ? tema.azioneTenue : tema.superficie3,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingHorizontal: 4,
                }}
              >
                <Text style={{ fontSize: 10, fontWeight: P.titolo, color: on ? tema.azioneTesto : tema.testo2 }}>
                  {v.badge}
                </Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

function AppShell() {
  const insets = useSafeAreaInsets();
  const {
    lm,
    state,
    porta,
    setPorta,
    subOggi,
    setSubOggi,
    subInbox,
    setSubInbox,
    subPlancia,
    setSubPlancia,
    timerVivo,
    nowMs,
    apriConcentrazione,
    concentrazioneAperta,
    apriNotaRapida,
    apriSheet,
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
            }}
          >
            <Text style={{ fontSize: F.voce, fontWeight: P.forte, color: tema.superficie1 }}>{toast.testo}</Text>
          </View>
        ) : null}
      </>
    );
  }

  const mostraBandaDemo = state.demo && !state.demoChiusa;
  const badgeInbox = state.inbox.length;
  const navTutte = state.profilo.nav === 'tutte';
  const ritDaFare = !statoRituale(lm, ritualeDellOra()).fatto;
  const iniziale = (state.profilo.nome || '').trim().charAt(0).toUpperCase() || 'T';
  const inProfilo = porta === 'profilo' || (porta === 'plancia' && subPlancia === 'diario');

  // TestaPorta: visibile su Oggi, Attività e Andamento (non su Profilo / Diario)
  const mostraDiario = porta === 'plancia' && subPlancia === 'diario';
  const mostraTestaPorta = !mostraDiario && porta !== 'profilo';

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

  const contenitore = (
    <View style={{ flex: 1 }}>
      <StatusBar barStyle={tema.scuro ? 'light-content' : 'dark-content'} backgroundColor={tema.paginaAlto} />

      {/* Banda dati di esempio (identica a src/cornice/BandaDemo.tsx) */}
      {mostraBandaDemo ? (
        <View
          style={{
            paddingTop: insets.top + 6,
            paddingBottom: 6,
            paddingHorizontal: S.s4,
            backgroundColor: tema.oroTenue,
            flexDirection: 'row',
            alignItems: 'center',
            gap: S.s2,
          }}
        >
          <Segno nome="sparkles" dim={13} color={tema.oroProfondo} />
          <Text style={{ flex: 1, fontSize: F.nota, fontWeight: P.forte, color: tema.testo1 }}>
            Dati di esempio
          </Text>
          <Pressable
            onPress={() => {
              apriSheet({ tipo: 'esempio' });
            }}
          >
            <Text style={{ fontSize: F.nota, fontWeight: P.titolo, color: tema.azioneTesto }}>Rimuovi</Text>
          </Pressable>
          <Pressable
            hitSlop={8}
            onPress={() => {
              lm.load().demoChiusa = true;
              lm.save();
              refresh();
            }}
          >
            <Segno nome="x" dim={13} color={tema.testo2} />
          </Pressable>
        </View>
      ) : null}

      {/* TestaPorta — identica a src/cornice/TestaPorta.tsx */}
      {mostraTestaPorta ? (
        <View
          style={{
            paddingTop: mostraBandaDemo ? S.s2 : insets.top + S.s2,
            paddingBottom: S.s2,
            paddingHorizontal: S.s3,
            flexDirection: 'row',
            alignItems: 'center',
            gap: S.s2,
          }}
        >
          {porta === 'oggi' ? (
            <SegPorta<SubOggi>
              tema={tema}
              attiva={subOggi}
              onScelta={(s) => {
                vibra('light');
                setSubOggi(s);
              }}
              voci={[
                { id: 'adesso', eti: 'Adesso', ico: 'adesso' },
                { id: 'giornata', eti: 'La giornata', ico: 'giornata' },
                { id: 'rituali', eti: 'Rituali', ico: 'rituali', punto: ritDaFare },
              ]}
            />
          ) : porta === 'inbox' ? (
            <SegPorta<SubInbox>
              tema={tema}
              attiva={subInbox === 'sistemare' && badgeInbox === 0 ? 'dafare' : subInbox}
              onScelta={(s) => {
                vibra('light');
                setSubInbox(s);
              }}
              voci={[
                ...(badgeInbox > 0 ? [{ id: 'sistemare' as const, eti: 'Da sistemare', ico: 'inbox' as const, badge: badgeInbox }] : []),
                { id: 'dafare', eti: 'Da fare', ico: 'daFare', badge: state.backlog.length },
                { id: 'abitudini', eti: 'Abitudini', ico: 'refresh', badge: lm.abitudiniDiOggi().filter((h) => !h.fatti[lm.todayKey()]).length },
              ]}
            />
          ) : (
            <SegPorta<'riepilogo' | 'scoperte' | 'scienza'>
              tema={tema}
              attiva={subPlancia === 'scoperte' ? 'scoperte' : subPlancia === 'scienza' ? 'scienza' : 'riepilogo'}
              onScelta={(s) => {
                vibra('light');
                setSubPlancia(s);
              }}
              voci={[
                { id: 'riepilogo', eti: 'Riepilogo', ico: 'riepilogo' },
                { id: 'scoperte', eti: 'Scoperte', ico: 'scoperte' },
                ...(subPlancia === 'scienza' ? [{ id: 'scienza' as const, eti: 'Scienza', ico: 'atom' as const }] : []),
              ]}
            />
          )}

          {/* Avatar circolare del Profilo (TestaPorta.tsx riga 43) */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Profilo"
            onPress={() => {
              vibra('light');
              setPorta('profilo');
            }}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: tema.azioneTenue,
              borderWidth: 1,
              borderColor: tema.lineaDecor,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: F.voce, fontWeight: P.display, color: tema.azioneTesto }}>{iniziale}</Text>
          </Pressable>
        </View>
      ) : !mostraBandaDemo ? (
        <View style={{ height: insets.top }} />
      ) : null}

      {/* Contenuto della schermata */}
      <View style={{ flex: 1 }}>{corpo}</View>

      {/* Mini-timer flottante quando il timer gira in background */}
      {timerVivo && !concentrazioneAperta ? (
        <Pressable
          onPress={apriConcentrazione}
          style={{
            position: 'absolute',
            left: S.s3,
            right: S.s3,
            bottom: Math.max(insets.bottom, S.s2) + 68,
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

      {/* Toast in basso sopra la barra (con XP e eventuale tasto azione/Annulla) */}
      {toast ? (
        <Pressable
          onPress={nascondiToast}
          style={{
            position: 'absolute',
            left: S.s3,
            right: S.s3,
            bottom: Math.max(insets.bottom, S.s2) + (timerVivo && !concentrazioneAperta ? 120 : 70),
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
          <Text style={{ flex: 1, fontSize: F.voce, fontWeight: P.forte, color: tema.superficie1 }}>
            {toast.testo}
          </Text>
          {toast.xp && toast.xp > 0 ? (
            <View style={{ backgroundColor: tema.oro, borderRadius: tema.r.tondo, paddingHorizontal: 8, paddingVertical: 2 }}>
              <Text style={{ fontSize: F.micro, fontWeight: P.display, color: tema.testoSuOro }}>+{toast.xp}</Text>
            </View>
          ) : null}
          {toast.azioneLabel && toast.onAzione ? (
            <Pressable
              onPress={() => {
                const fn = toast.onAzione;
                nascondiToast();
                fn?.();
              }}
              style={{ paddingLeft: S.s2 }}
            >
              <Text style={{ fontSize: F.voce, fontWeight: P.display, color: tema.timerAnello }}>{toast.azioneLabel}</Text>
            </Pressable>
          ) : null}
        </Pressable>
      ) : null}

      {/* Barra inferiore — identica a src/cornice/Voci.tsx (3 porte + `+` integrato) */}
      <View
        style={{
          backgroundColor: tema.superficie1,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: tema.lineaDecor,
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 6),
          paddingHorizontal: S.s2,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        {navTutte ? (
          <>
            {[
              { id: 'oggi', eti: 'Oggi', ico: 'target' as NomeSegno, on: porta === 'oggi' && subOggi === 'adesso', fn: () => { setPorta('oggi'); setSubOggi('adesso'); } },
              { id: 'plancia', eti: 'Andamento', ico: 'dashboard' as NomeSegno, on: porta === 'plancia' && !inProfilo, fn: () => setPorta('plancia') },
              { id: 'rituali', eti: 'Rituali', ico: 'rituali' as NomeSegno, on: porta === 'oggi' && subOggi === 'rituali', fn: () => { setPorta('oggi'); setSubOggi('rituali'); } },
              { id: 'inbox', eti: 'Attività', ico: 'lista' as NomeSegno, on: porta === 'inbox', badge: badgeInbox, fn: () => setPorta('inbox') },
              { id: 'altro', eti: 'Altro', ico: 'altro' as NomeSegno, on: inProfilo, fn: () => apriSheet({ tipo: 'menu' }) },
            ].map((item) => {
              const col = item.on ? tema.azioneTesto : tema.testo2;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    vibra('light');
                    item.fn();
                  }}
                  style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, minHeight: 46 }}
                >
                  <View>
                    <Segno nome={item.ico} dim={18} color={col} acceso={item.on} />
                    {item.badge && item.badge > 0 ? (
                      <View style={{ position: 'absolute', top: -4, right: -9, minWidth: 15, height: 15, borderRadius: 8, backgroundColor: tema.azione, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}>
                        <Text style={{ fontSize: 9, fontWeight: P.display, color: tema.bianco }}>{item.badge}</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text numberOfLines={1} style={{ fontSize: 10, fontWeight: item.on ? P.titolo : P.forte, color: col }}>{item.eti}</Text>
                </Pressable>
              );
            })}
          </>
        ) : (
          PORTE_TRE.map((item) => {
            const on = !inProfilo && porta === item.id;
            const col = on ? tema.azioneTesto : tema.testo2;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                onPress={() => {
                  vibra('light');
                  if (item.id === 'oggi' && porta === 'oggi') setSubOggi('adesso');
                  else if (item.id === 'plancia' && porta === 'plancia') setSubPlancia('riepilogo');
                  setPorta(item.id);
                }}
                style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 48 }}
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
          })
        )}

        {/* Pulsante circolare blu `+` integrato nella barra (Voci.tsx riga 79) */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Aggiungi una nota"
          onPress={() => {
            vibra('light');
            apriNotaRapida();
          }}
          style={({ pressed }) => ({
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: tema.azione,
            alignItems: 'center',
            justifyContent: 'center',
            marginLeft: S.s1,
            marginRight: S.s1,
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <Segno nome="plus" dim={18} color={tema.bianco} />
        </Pressable>
      </View>

      {/* Modali globali */}
      <ConcentrazioneOverlay tema={tema} />
      <NotaRapidaModal tema={tema} />
      <FogliHost tema={tema} />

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

  if (tema.scuro) {
    return (
      <LinearGradient colors={['#1b1b1b', '#0a0a0a', '#000000']} locations={[0, 0.55, 1]} style={{ flex: 1 }}>
        {contenitore}
      </LinearGradient>
    );
  }
  return <View style={{ flex: 1, backgroundColor: tema.pagina }}>{contenitore}</View>;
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
