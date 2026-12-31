/* ATTIVITÀ — replica 1:1 di `src/schermi/Attivita.tsx` e `src/schermi/attivita/`.
   Le linguette stanno in TestaPorta (App.tsx); qui c'e' il corpo attivo. */
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLM } from '../core/store';
import { GIORNI_ORD, scadInfo } from '../core/viste';
import type { Attivita as VoceBacklog, GiornoSettimana } from '../core/tipi/stato';
import { Card, Campo, Etichetta, Pastiglia, SegnoArea, Spunta, Tasto, Vuoto } from '../design/Componenti';
import { AnelloProgresso } from '../design/Grafici';
import { IlloInbox, IlloLente, IlloSettimana } from '../design/Illustrazioni';
import { Segno } from '../design/Segno';
import { F, P, S, coloreDiArea } from '../design/tema';
import type { Tema } from '../design/tema';

function DaSistemare({ tema }: { tema: Tema }) {
  const { lm, state, setSubInbox, mostraToast, vibra, refresh } = useLM();
  const nota = state.inbox[0];
  const [testo, setTesto] = useState(nota?.testo || '');
  const [areaId, setAreaId] = useState(state.areeAttive[0] ?? state.aree[0]?.id ?? 'studio');

  useEffect(() => {
    setTesto(nota?.testo || '');
  }, [nota?.id]);

  if (!nota) {
    return (
      <Vuoto
        tema={tema}
        illo={<IlloInbox tema={tema} />}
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
  const { lm, state, apriSheet, mostraToast, vibra, refresh } = useLM();
  const [aperto, setAperto] = useState(false);
  const [nuovoPasso, setNuovoPasso] = useState('');
  const area = state.aree.find((a) => a.id === b.areaId) ?? state.aree[0];
  const prog = lm.avanzamentoProgetto(b);
  const passi = b.steps || [];
  const scad = b.scadenza ? scadInfo(lm, b.scadenza) : null;

  return (
    <Card tema={tema} pad={S.s3} style={{ gap: S.s2 }}>
      <Pressable onPress={() => setAperto((v) => !v)} style={{ flexDirection: 'row', alignItems: 'center', gap: S.s3 }}>
        {prog ? (
          <AnelloProgresso
            dim={26}
            spessore={3}
            progresso={prog.fatti / Math.max(1, prog.tot)}
            colore={tema.azione}
            traccia={tema.superficie3}
          >
            <Text style={{ fontSize: 9, fontWeight: P.display, color: tema.testo1 }}>{prog.fatti}</Text>
          </AnelloProgresso>
        ) : (
          <Pressable
            hitSlop={8}
            onPress={(ev) => {
              ev.stopPropagation();
              lm.appuntaBacklog(b.id);
              vibra('light');
              refresh();
            }}
          >
            <Segno nome="pin" dim={15} color={b.pin ? tema.azioneTesto : tema.testo3} />
          </Pressable>
        )}
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontSize: F.testo, fontWeight: P.forte, color: tema.testo1 }}>{b.testo}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s2, flexWrap: 'wrap' }}>
            <SegnoArea tema={tema} area={area} compatta />
            {scad ? (
              <Text style={{ fontSize: F.micro, fontWeight: scad.oggi || scad.ritardo ? P.titolo : P.forte, color: tema.testo2 }}>
                Entro {scad.testo}
              </Text>
            ) : null}
            {prog ? (
              <Text style={{ fontSize: F.micro, fontWeight: P.titolo, color: tema.azioneTesto }}>
                {prog.fatti}/{prog.tot} passi
              </Text>
            ) : null}
          </View>
        </View>
        <Segno nome="chevronGiu" ruota={aperto ? 0 : -90} dim={13} color={tema.testo3} />
      </Pressable>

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
              <Pressable hitSlop={8} onPress={() => apriSheet({ tipo: 'quando-passo', bid: b.id, sid: p.id })}>
                <Segno nome="calendar" dim={13} color={tema.azioneTesto} />
              </Pressable>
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
          <View style={{ flexDirection: 'row', gap: S.s2, flexWrap: 'wrap' }}>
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
              tipo="secondario"
              misura="mini"
              ico="refresh"
              onPress={() => apriSheet({ tipo: 'da-abitudine', id: b.id })}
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
  const { lm, state, filtri, setFiltri, apriSheet, vibra, refresh } = useLM();
  const [cerca, setCerca] = useState('');
  const [nuova, setNuova] = useState('');

  let filtrati = state.backlog.filter((b) => {
    if (filtri.area !== 'tutte' && b.areaId !== filtri.area) return false;
    if (filtri.soloInArrivo && !b.scadenza) return false;
    if (filtri.soloProgetti && (!b.steps || b.steps.length === 0)) return false;
    if (cerca.trim() && !b.testo.toLowerCase().includes(cerca.trim().toLowerCase())) return false;
    return true;
  });

  if (filtri.ordina === 'scadenza') {
    filtrati = filtrati.slice().sort((a, b) => (a.scadenza || '9999').localeCompare(b.scadenza || '9999'));
  } else if (filtri.ordina === 'recenti') {
    filtrati = filtrati.slice().sort((a, b) => (b.creata || 0) - (a.creata || 0));
  } else {
    filtrati = filtrati.slice().sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || (b.creata || 0) - (a.creata || 0));
  }

  const aggiungi = () => {
    const t = nuova.trim();
    if (!t) return;
    const areaId = filtri.area !== 'tutte' ? filtri.area : state.areeAttive[0] ?? state.aree[0]?.id ?? 'studio';
    lm.aggiungiBacklog(t, areaId);
    setNuova('');
    vibra('light');
    refresh();
  };

  const filtriAttivi = (filtri.soloInArrivo ? 1 : 0) + (filtri.soloProgetti ? 1 : 0) + (filtri.ordina !== 'importanza' ? 1 : 0);

  return (
    <View style={{ gap: S.s3 }}>
      <View style={{ flexDirection: 'row', gap: S.s2 }}>
        <View style={{ flex: 1 }}>
          <Campo tema={tema} value={nuova} onChangeText={setNuova} placeholder="Nuova attività da fare" onSubmitEditing={aggiungi} />
        </View>
        <Tasto tema={tema} tipo="pieno" ico="plus" onPress={aggiungi} style={{ width: 44, paddingHorizontal: 0 }} />
      </View>

      <View style={{ flexDirection: 'row', gap: S.s2, alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Campo tema={tema} value={cerca} onChangeText={setCerca} placeholder="Cerca" />
        </View>
        <Tasto
          tema={tema}
          tipo={filtriAttivi > 0 ? 'tinta' : 'secondario'}
          ico="imbuto"
          testo={filtriAttivi > 0 ? String(filtriAttivi) : undefined}
          onPress={() => apriSheet({ tipo: 'filtri' })}
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.s2 }}>
        <Pastiglia tema={tema} attiva={filtri.area === 'tutte'} testo="Tutte" conta={state.backlog.length} onPress={() => setFiltri({ area: 'tutte' })} />
        {state.aree.filter((a) => state.areeAttive.includes(a.id)).map((a) => (
          <Pastiglia
            key={a.id}
            tema={tema}
            attiva={filtri.area === a.id}
            testo={a.nome}
            colore={coloreDiArea(tema, a).tinta}
            conta={state.backlog.filter((b) => b.areaId === a.id).length}
            onPress={() => setFiltri({ area: a.id })}
          />
        ))}
      </ScrollView>

      {filtrati.length === 0 ? (
        <Vuoto
          tema={tema}
          illo={cerca.trim() ? <IlloLente tema={tema} /> : <IlloInbox tema={tema} />}
          titolo={cerca.trim() ? 'Nessun risultato.' : 'Nessuna attività qui.'}
          sotto={cerca.trim() ? 'Prova con un’altra parola.' : 'Aggiungine una qui sopra oppure svuota la coda delle note.'}
        />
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
  const oggiGiorno = new Date().getDay() as GiornoSettimana;
  const diOggi = lm.abitudiniDiOggi();
  const altre = state.abitudini.filter((h) => !diOggi.some((x) => x.id === h.id));

  const renderRiga = (h: (typeof state.abitudini)[number]) => {
    const ar = state.aree.find((a) => a.id === h.areaId) ?? state.aree[0];
    const fatta = !!h.fatti[oggiKey];
    const serie = lm.streakAbitudine(h);
    const gg = h.giorni && h.giorni.length ? h.giorni : GIORNI_ORD;
    return (
      <Card key={h.id} tema={tema} pad={0}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingRight: S.s3 }}>
          <Spunta
            tema={tema}
            fatto={fatta}
            onPress={() => {
              const xp = lm.completaAbitudine(h.id, oggiKey);
              vibra('success');
              mostraToast(fatta ? 'Spunta tolta.' : 'Abitudine completata.', { xp, ico: 'refresh' });
              refresh();
            }}
          />
          <Pressable onPress={() => apriSheet({ tipo: 'abitudine', id: h.id })} style={{ flex: 1, paddingVertical: S.s3, gap: 5 }}>
            <Text style={{ fontSize: F.testo, fontWeight: P.forte, color: fatta ? tema.testo3 : tema.testo1 }}>{h.testo}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s2, flexWrap: 'wrap' }}>
              <SegnoArea tema={tema} area={ar} compatta />
              <View style={{ flexDirection: 'row', gap: 3 }}>
                {GIORNI_ORD.map((gd) => (
                  <View
                    key={gd}
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: 3.5,
                      backgroundColor: gg.includes(gd) ? (gd === oggiGiorno ? tema.azione : tema.lineaControllo) : tema.superficie3,
                    }}
                  />
                ))}
              </View>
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
        <Vuoto tema={tema} illo={<IlloSettimana tema={tema} />} titolo="Nessuna abitudine." sotto="Crea un’abitudine ricorrente per seguirne la costanza." />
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
  const { state, subInbox } = useLM();
  const attiva = subInbox === 'sistemare' && state.inbox.length === 0 ? 'dafare' : subInbox;

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: S.s4, paddingBottom: 96, gap: S.s3 }}>
      {attiva === 'sistemare' ? <DaSistemare tema={tema} /> : null}
      {attiva === 'dafare' ? <DaFare tema={tema} /> : null}
      {attiva === 'abitudini' ? <Abitudini tema={tema} /> : null}
    </ScrollView>
  );
}
