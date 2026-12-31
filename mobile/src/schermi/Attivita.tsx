/* ATTIVITÀ — Da sistemare (coda note), Da fare (con progetti e passi), Abitudini. */
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLM } from '../core/store';
import type { SubInbox } from '../core/store';
import type { Attivita as VoceBacklog } from '../core/tipi/stato';
import { Card, Campo, Etichetta, Linguette, Pastiglia, SegnoArea, Spunta, Tasto, Vuoto } from '../design/Componenti';
import { IlloFogli } from '../design/Marchi';
import { Segno } from '../design/Segno';
import { F, P, S, coloreDiArea } from '../design/tema';
import type { Tema } from '../design/tema';

function DaSistemare({ tema }: { tema: Tema }) {
  const { lm, state, setSubInbox, mostraToast, vibra, refresh } = useLM();
  const nota = state.inbox[0];
  const [testo, setTesto] = useState(nota?.testo || '');
  const [areaId, setAreaId] = useState(state.areeAttive[0] ?? state.aree[0]?.id ?? 'studio');

  // Evita il bug documentato in docs/architettura.md: quando la coda avanza,
  // aggiorna sempre il testo al testo della NUOVA nota in testa.
  useEffect(() => {
    setTesto(nota?.testo || '');
  }, [nota?.id]);

  if (!nota) {
    return (
      <Vuoto
        tema={tema}
        illo={<IlloFogli tema={tema} />}
        titolo="Tutto sistemato."
        sotto="Non hai note in attesa."
        azione={<Tasto tema={tema} tipo="tinta" testo="Vai a Da fare" onPress={() => setSubInbox('dafare')} />}
      />
    );
  }

  const smista = (dove: 'oggi' | 'backlog' | 'scarta') => {
    const trimmed = testo.trim();
    if (dove !== 'scarta' && trimmed && trimmed !== nota.testo) {
      lm.modificaInbox(nota.id, trimmed);
    }
    lm.triageInbox(nota.id, dove === 'oggi' ? 'azione' : dove, areaId);
    vibra(dove === 'scarta' ? 'light' : 'success');
    mostraToast(
      dove === 'oggi' ? 'Spostata in Oggi.' : dove === 'backlog' ? 'Spostata in Da fare.' : 'Nota scartata.',
      { ico: dove === 'scarta' ? 'trash' : 'check' },
    );
    if (lm.load().inbox.length === 0) setSubInbox('dafare');
    refresh();
  };

  return (
    <View style={{ gap: S.s3 }}>
      <Text style={{ fontSize: F.voce, color: tema.testo2 }}>
        Nota 1 di {state.inbox.length} · scegli dove metterla.
      </Text>
      <Card tema={tema} style={{ gap: S.s3 }}>
        <Campo key={nota.id} tema={tema} value={testo} onChangeText={setTesto} multiline placeholder="Testo della nota" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.s2 }}>
          {state.aree.filter((a) => state.areeAttive.includes(a.id)).map((a) => (
            <Pastiglia
              key={a.id}
              tema={tema}
              attiva={areaId === a.id}
              testo={a.nome}
              colore={coloreDiArea(tema, a).tinta}
              onPress={() => setAreaId(a.id)}
            />
          ))}
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: S.s2 }}>
          <Tasto tema={tema} tipo="pieno" testo="Oggi" style={{ flex: 1 }} onPress={() => smista('oggi')} />
          <Tasto tema={tema} tipo="tinta" testo="Da fare" style={{ flex: 1 }} onPress={() => smista('backlog')} />
        </View>
        <Tasto tema={tema} tipo="velato" ico="trash" testo="Scarta" onPress={() => smista('scarta')} />
      </Card>
    </View>
  );
}

function RigaBacklog({ tema, b }: { tema: Tema; b: VoceBacklog }) {
  const { lm, state, mostraToast, vibra, refresh } = useLM();
  const [aperto, setAperto] = useState(false);
  const [nuovoPasso, setNuovoPasso] = useState('');
  const area = state.aree.find((a) => a.id === b.areaId) ?? state.aree[0];
  const prog = lm.avanzamentoProgetto(b);
  const passi = b.steps || [];

  return (
    <Card tema={tema} pad={S.s3} style={{ gap: S.s2 }}>
      <Pressable onPress={() => setAperto((v) => !v)} style={{ flexDirection: 'row', alignItems: 'center', gap: S.s2 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontSize: F.testo, fontWeight: P.forte, color: tema.testo1 }}>{b.testo}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s2, flexWrap: 'wrap' }}>
            <SegnoArea tema={tema} area={area} compatta />
            {b.scadenza ? <Text style={{ fontSize: F.micro, color: tema.testo2 }}>Entro {lm.fmtShort(b.scadenza)}</Text> : null}
            {prog ? (
              <Text style={{ fontSize: F.micro, fontWeight: P.titolo, color: tema.azioneTesto }}>
                {prog.fatti}/{prog.tot} passi
              </Text>
            ) : null}
          </View>
        </View>
        <Segno nome="chevronGiu" ruota={aperto ? 0 : -90} dim={13} color={tema.testo3} />
      </Pressable>

      {prog ? (
        <View style={{ height: 5, borderRadius: 3, backgroundColor: tema.superficie2, overflow: 'hidden' }}>
          <View style={{ width: `${Math.round((prog.fatti / Math.max(1, prog.tot)) * 100)}%`, height: '100%', backgroundColor: tema.azione }} />
        </View>
      ) : null}

      {aperto ? (
        <View style={{ gap: S.s2, paddingTop: S.s1 }}>
          {passi.map((p) => (
            <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Spunta
                tema={tema}
                fatto={p.done}
                onPress={() => {
                  lm.togglePasso(b.id, p.id);
                  vibra('success');
                  refresh();
                }}
              />
              <Text style={{ flex: 1, fontSize: F.voce, color: p.done ? tema.testo3 : tema.testo1, textDecorationLine: p.done ? 'line-through' : 'none' }}>
                {p.testo}
              </Text>
            </View>
          ))}
          <View style={{ flexDirection: 'row', gap: S.s2 }}>
            <View style={{ flex: 1 }}>
              <Campo tema={tema} value={nuovoPasso} onChangeText={setNuovoPasso} placeholder="Aggiungi un passo" />
            </View>
            <Tasto
              tema={tema}
              tipo="tinta"
              ico="plus"
              onPress={() => {
                if (!nuovoPasso.trim()) return;
                lm.aggiungiPasso(b.id, nuovoPasso.trim());
                setNuovoPasso('');
                vibra('light');
                refresh();
              }}
            />
          </View>
          <View style={{ flexDirection: 'row', gap: S.s2 }}>
            <Tasto
              tema={tema}
              tipo="pieno"
              misura="mini"
              style={{ flex: 1 }}
              testo={prog ? 'Prossimo passo in Oggi' : 'Porta in Oggi'}
              onPress={() => {
                if (prog) lm.prossimoPassoInOggi(b.id);
                else lm.backlogInOggi(b.id);
                vibra('success');
                mostraToast('Aggiunta a Oggi.', { ico: 'target' });
                refresh();
              }}
            />
            <Tasto
              tema={tema}
              tipo="velato"
              misura="mini"
              ico="trash"
              onPress={() => {
                lm.rimuoviBacklog(b.id);
                vibra('light');
                mostraToast('Attività eliminata.', { ico: 'trash' });
                refresh();
              }}
            />
          </View>
        </View>
      ) : null}
    </Card>
  );
}

function DaFare({ tema }: { tema: Tema }) {
  const { lm, state, vibra, refresh } = useLM();
  const [cerca, setCerca] = useState('');
  const [filtroArea, setFiltroArea] = useState<string>('tutte');
  const [nuova, setNuova] = useState('');

  const filtrati = state.backlog.filter((b) => {
    if (filtroArea !== 'tutte' && b.areaId !== filtroArea) return false;
    if (cerca.trim() && !b.testo.toLowerCase().includes(cerca.trim().toLowerCase())) return false;
    return true;
  });

  const aggiungi = () => {
    const t = nuova.trim();
    if (!t) return;
    const areaId = filtroArea !== 'tutte' ? filtroArea : state.areeAttive[0] ?? state.aree[0]?.id ?? 'studio';
    lm.aggiungiBacklog(t, areaId);
    setNuova('');
    vibra('light');
    refresh();
  };

  return (
    <View style={{ gap: S.s3 }}>
      <View style={{ flexDirection: 'row', gap: S.s2 }}>
        <View style={{ flex: 1 }}>
          <Campo tema={tema} value={nuova} onChangeText={setNuova} placeholder="Nuova attività da fare" onSubmitEditing={aggiungi} />
        </View>
        <Tasto tema={tema} tipo="pieno" ico="plus" onPress={aggiungi} style={{ width: 44, paddingHorizontal: 0 }} />
      </View>

      <Campo tema={tema} value={cerca} onChangeText={setCerca} placeholder="Cerca nelle attività" />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.s2 }}>
        <Pastiglia tema={tema} attiva={filtroArea === 'tutte'} testo="Tutte" conta={state.backlog.length} onPress={() => setFiltroArea('tutte')} />
        {state.aree.filter((a) => state.areeAttive.includes(a.id)).map((a) => {
          const n = state.backlog.filter((b) => b.areaId === a.id).length;
          return (
            <Pastiglia
              key={a.id}
              tema={tema}
              attiva={filtroArea === a.id}
              testo={a.nome}
              colore={coloreDiArea(tema, a).tinta}
              conta={n}
              onPress={() => setFiltroArea(a.id)}
            />
          );
        })}
      </ScrollView>

      {filtrati.length === 0 ? (
        <Vuoto tema={tema} illo={<IlloFogli tema={tema} />} titolo="Nessuna attività qui." sotto="Aggiungine una qui sopra oppure svuota la coda delle note." />
      ) : (
        <View style={{ gap: S.s2 }}>
          {filtrati.map((b) => (
            <RigaBacklog key={b.id} tema={tema} b={b} />
          ))}
        </View>
      )}
    </View>
  );
}

function Abitudini({ tema }: { tema: Tema }) {
  const { lm, state, apriSheet, mostraToast, vibra, refresh } = useLM();
  const oggiKey = lm.todayKey();
  const diOggi = lm.abitudiniDiOggi();
  const altre = state.abitudini.filter((h) => !diOggi.some((x) => x.id === h.id));

  const renderRiga = (h: (typeof state.abitudini)[number]) => {
    const ar = state.aree.find((a) => a.id === h.areaId) ?? state.aree[0];
    const fatta = !!h.fatti[oggiKey];
    const serie = lm.streakAbitudine(h);
    return (
      <Card key={h.id} tema={tema} pad={0}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingRight: S.s3 }}>
          <Spunta
            tema={tema}
            fatto={fatta}
            onPress={() => {
              lm.completaAbitudine(h.id, oggiKey);
              vibra('success');
              mostraToast(fatta ? 'Spunta tolta.' : 'Abitudine completata.', { ico: 'check' });
              refresh();
            }}
          />
          <Pressable
            onPress={() => apriSheet({ tipo: 'abitudine', id: h.id })}
            style={{ flex: 1, paddingVertical: S.s3, gap: 4 }}
          >
            <Text style={{ fontSize: F.testo, fontWeight: P.forte, color: fatta ? tema.testo3 : tema.testo1 }}>{h.testo}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s2 }}>
              <SegnoArea tema={tema} area={ar} compatta />
              {serie > 0 ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                  <Segno nome="flame" dim={11} color={tema.oroProfondo} />
                  <Text style={{ fontSize: F.micro, fontWeight: P.titolo, color: tema.testo2 }}>{serie}</Text>
                </View>
              ) : null}
            </View>
          </Pressable>
        </View>
      </Card>
    );
  };

  return (
    <View style={{ gap: S.s3 }}>
      <Tasto tema={tema} tipo="pieno" ico="plus" testo="Nuova abitudine" onPress={() => apriSheet({ tipo: 'abitudine' })} />
      {state.abitudini.length === 0 ? (
        <Vuoto tema={tema} titolo="Nessuna abitudine." sotto="Crea un’abitudine ricorrente per seguirne la costanza." />
      ) : (
        <>
          {diOggi.length > 0 ? (
            <View style={{ gap: S.s2 }}>
              <Etichetta tema={tema} testo="Previste oggi" conta={diOggi.length} />
              {diOggi.map(renderRiga)}
            </View>
          ) : null}
          {altre.length > 0 ? (
            <View style={{ gap: S.s2 }}>
              <Etichetta tema={tema} testo="Altri giorni" conta={altre.length} />
              {altre.map(renderRiga)}
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}

export function Attivita({ tema }: { tema: Tema }) {
  const { lm, state, subInbox, setSubInbox } = useLM();
  const nInbox = state.inbox.length;
  const attiva: SubInbox = subInbox === 'sistemare' && nInbox === 0 ? 'dafare' : subInbox;

  const voci: { id: SubInbox; eti: string; ico: 'inbox' | 'daFare' | 'refresh'; conta?: number }[] = [
    ...(nInbox > 0 ? [{ id: 'sistemare' as const, eti: 'Da sistemare', ico: 'inbox' as const, conta: nInbox }] : []),
    { id: 'dafare', eti: 'Da fare', ico: 'daFare', conta: state.backlog.length },
    { id: 'abitudini', eti: 'Abitudini', ico: 'refresh', conta: lm.abitudiniDiOggi().filter((h) => !h.fatti[lm.todayKey()]).length },
  ];

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: S.s4, paddingBottom: 110, gap: S.s4 }}>
      <Linguette<SubInbox> tema={tema} compatto voci={voci} attiva={attiva} onScelta={setSubInbox} />
      {attiva === 'sistemare' ? <DaSistemare tema={tema} /> : null}
      {attiva === 'dafare' ? <DaFare tema={tema} /> : null}
      {attiva === 'abitudini' ? <Abitudini tema={tema} /> : null}
    </ScrollView>
  );
}
