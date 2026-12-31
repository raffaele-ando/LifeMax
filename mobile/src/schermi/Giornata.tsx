/* LA GIORNATA — 4 orizzonti: Giorno, Settimana, Mese, Anno. */
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLM } from '../core/store';
import type { Giorno as GiornoKey, Ora } from '../core/tipi/stato';
import { Card, Campo, Etichetta, Linguette, SegnoArea, Spunta, Tasto } from '../design/Componenti';
import { Segno } from '../design/Segno';
import { F, P, S, coloreDiArea } from '../design/tema';
import type { Tema } from '../design/tema';

type Orizz = 'giorno' | 'settimana' | 'mese' | 'anno';

const MESI = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];

function parseGiorno(k: string): Date {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

function inizioSettimana(k: string): GiornoKey {
  const dt = parseGiorno(k);
  const diff = (dt.getDay() + 6) % 7;
  dt.setDate(dt.getDate() - diff);
  const pad = (x: number) => (x < 10 ? `0${x}` : `${x}`);
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}` as GiornoKey;
}

export function Giornata({ tema }: { tema: Tema }) {
  const { lm, state, giornataAncora, setGiornataAncora, apriSheet, mostraToast, vibra, refresh } = useLM();
  const [orizz, setOrizz] = useState<Orizz>('giorno');
  const [sonnoAperto, setSonnoAperto] = useState(false);
  const [nuovaTesto, setNuovaTesto] = useState('');
  const [nuovaOra, setNuovaOra] = useState('');

  const oggiKey = lm.todayKey();
  const areaDi = (id: string) => state.aree.find((a) => a.id === id) ?? state.aree[0];
  const ritmo = lm.ritmoDi(giornataAncora);
  const azioni = lm.azioniDelGiorno(giornataAncora);
  const abitudini = state.abitudini.filter((h) => lm.abitudinePrevista(h, giornataAncora));

  const sposta = (dir: number) => {
    if (orizz === 'giorno') setGiornataAncora(lm.addDays(giornataAncora, dir));
    else if (orizz === 'settimana') setGiornataAncora(lm.addDays(giornataAncora, dir * 7));
    else if (orizz === 'mese') {
      const dt = parseGiorno(giornataAncora);
      dt.setMonth(dt.getMonth() + dir);
      setGiornataAncora(lm.dayKey(dt));
    } else {
      const dt = parseGiorno(giornataAncora);
      dt.setFullYear(dt.getFullYear() + dir);
      setGiornataAncora(lm.dayKey(dt));
    }
  };

  const dtAnc = parseGiorno(giornataAncora);
  const titoloPeriodo =
    orizz === 'giorno'
      ? giornataAncora === oggiKey
        ? `Oggi · ${lm.fmtShort(giornataAncora)}`
        : `${lm.weekdayShort(giornataAncora)} ${lm.fmtShort(giornataAncora)}`
      : orizz === 'settimana'
        ? `Settimana del ${lm.fmtShort(inizioSettimana(giornataAncora))}`
        : orizz === 'mese'
          ? `${MESI[dtAnc.getMonth()]} ${dtAnc.getFullYear()}`
          : String(dtAnc.getFullYear());

  const aggiungi = () => {
    const t = nuovaTesto.trim();
    if (!t) return;
    const oraVal = /^\d{1,2}:\d{2}$/.test(nuovaOra.trim()) ? (nuovaOra.trim().padStart(5, '0') as Ora) : null;
    const areaId = state.areeAttive[0] ?? state.aree[0]?.id ?? 'studio';
    lm.aggiungiAzione(t, areaId, { data: giornataAncora, ora: oraVal });
    setNuovaTesto('');
    setNuovaOra('');
    vibra('light');
    refresh();
  };

  const oraCorrente = new Date();
  const minOraCorrente = oraCorrente.getHours() * 60 + oraCorrente.getMinutes();

  // Eventi ordinati per orario nella vista Giorno
  const blocchi = [
    ...azioni.map((a) => ({
      key: `a-${a.id}`,
      id: a.id,
      tipo: 'azione' as const,
      testo: a.testo,
      ora: a.ora || null,
      durata: a.durata || null,
      fatto: a.done,
      areaId: a.areaId,
    })),
    ...abitudini.map((h) => ({
      key: `h-${h.id}`,
      id: h.id,
      tipo: 'abitudine' as const,
      testo: h.testo,
      ora: lm.oraAbitudine(h, giornataAncora) || null,
      durata: h.durata || null,
      fatto: !!h.fatti[giornataAncora],
      areaId: h.areaId,
    })),
  ].sort((x, y) => {
    const mx = x.ora ? lm.minutiDaOra(x.ora) : 9999;
    const my = y.ora ? lm.minutiDaOra(y.ora) : 9999;
    return mx - my;
  });

  // Giorni del mese corrente
  const annoMese = dtAnc.getFullYear();
  const idxMese = dtAnc.getMonth();
  const primoGiorno = new Date(annoMese, idxMese, 1);
  const offsetLun = (primoGiorno.getDay() + 6) % 7;
  const giorniNelMese = new Date(annoMese, idxMese + 1, 0).getDate();
  const celleMese: (GiornoKey | null)[] = [
    ...Array.from({ length: offsetLun }, () => null),
    ...Array.from({ length: giorniNelMese }, (_, i) => lm.dayKey(new Date(annoMese, idxMese, i + 1))),
  ];

  // Settimana corrente
  const lun = inizioSettimana(giornataAncora);
  const giorniSett = Array.from({ length: 7 }, (_, i) => lm.addDays(lun, i));

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: S.s4, paddingBottom: 110, gap: S.s4 }}>
      <Linguette<Orizz>
        tema={tema}
        compatto
        attiva={orizz}
        onScelta={setOrizz}
        voci={[
          { id: 'giorno', eti: 'Giorno' },
          { id: 'settimana', eti: 'Settimana' },
          { id: 'mese', eti: 'Mese' },
          { id: 'anno', eti: 'Anno' },
        ]}
      />

      {/* Navigatore data */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: S.s2 }}>
        <Pressable
          onPress={() => sposta(-1)}
          style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: tema.superficie1, borderWidth: 1, borderColor: tema.lineaDecor, alignItems: 'center', justifyContent: 'center' }}
        >
          <Segno nome="chevronGiu" ruota={90} dim={13} color={tema.testo1} />
        </Pressable>
        <Pressable onPress={() => setGiornataAncora(oggiKey)} style={{ flex: 1, alignItems: 'center' }}>
          <Text style={{ fontSize: F.titolo, fontWeight: P.titolo, color: tema.testo1 }}>{titoloPeriodo}</Text>
          {giornataAncora !== oggiKey ? <Text style={{ fontSize: F.micro, color: tema.azioneTesto }}>Torna a oggi</Text> : null}
        </Pressable>
        <Pressable
          onPress={() => sposta(1)}
          style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: tema.superficie1, borderWidth: 1, borderColor: tema.lineaDecor, alignItems: 'center', justifyContent: 'center' }}
        >
          <Segno nome="chevronGiu" ruota={-90} dim={13} color={tema.testo1} />
        </Pressable>
      </View>

      {orizz === 'giorno' ? (
        <>
          {/* Sonno e pasti riassunto + editor rapido */}
          <Card tema={tema} style={{ gap: S.s3 }}>
            <Pressable
              onPress={() => setSonnoAperto((v) => !v)}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s2 }}>
                <Segno nome="moon" dim={15} color={tema.testo2} />
                <Text style={{ fontSize: F.testo, fontWeight: P.titolo, color: tema.testo1 }}>Sonno e pasti</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s2 }}>
                <Text style={{ fontSize: F.nota, color: tema.testo2 }}>
                  {ritmo.sveglia || '—'} – {ritmo.sonno || '—'}
                </Text>
                <Segno nome="chevronGiu" ruota={sonnoAperto ? 0 : -90} dim={13} color={tema.testo3} />
              </View>
            </Pressable>
            {sonnoAperto ? (
              <View style={{ gap: S.s2 }}>
                <Text style={{ fontSize: F.nota, color: tema.testo2 }}>
                  Pasti previsti: {(ritmo.pasti || []).map((p) => `${p.nome} (${p.ora})`).join(', ') || 'nessuno'}
                </Text>
                <Tasto tema={tema} tipo="tinta" misura="mini" ico="ritmo" testo="Cambia ritmo di base" onPress={() => apriSheet({ tipo: 'ritmo' })} />
              </View>
            ) : null}
          </Card>

          {/* Pasti e blocchi in ordine orario */}
          <View>
            <Etichetta tema={tema} testo="Piano orario" conta={blocchi.length} />
            <Card tema={tema} pad={0}>
              {(ritmo.pasti || []).map((p) => (
                <View
                  key={`pasto-${p.id}`}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: S.s3,
                    paddingHorizontal: S.s4,
                    paddingVertical: S.s2 + 2,
                    backgroundColor: tema.superficie2,
                    borderBottomWidth: 1,
                    borderBottomColor: tema.lineaDecor,
                  }}
                >
                  <Text style={{ width: 46, fontSize: F.nota, fontWeight: P.titolo, color: tema.testo3 }}>{p.ora}</Text>
                  <Segno nome="utensils" dim={13} color={tema.testo3} />
                  <Text style={{ flex: 1, fontSize: F.voce, color: tema.testo2 }}>
                    {p.nome} · {p.durata} min
                  </Text>
                </View>
              ))}
              {blocchi.length === 0 ? (
                <Text style={{ padding: S.s4, fontSize: F.voce, color: tema.testo3 }}>
                  Nessuna attività programmata per questo giorno.
                </Text>
              ) : (
                blocchi.map((b, idx) => {
                  const ar = areaDi(b.areaId);
                  const oraMin = b.ora ? lm.minutiDaOra(b.ora) : null;
                  const oraNow = giornataAncora === oggiKey && oraMin !== null && Math.abs(oraMin - minOraCorrente) <= 30;
                  return (
                    <View
                      key={b.key}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingRight: S.s3,
                        borderBottomWidth: idx === blocchi.length - 1 ? 0 : 1,
                        borderBottomColor: tema.lineaDecor,
                        borderLeftWidth: oraNow ? 3 : 0,
                        borderLeftColor: tema.azione,
                      }}
                    >
                      <Spunta
                        tema={tema}
                        fatto={b.fatto}
                        onPress={() => {
                          if (b.tipo === 'abitudine') lm.completaAbitudine(b.id, giornataAncora);
                          else lm.completaAzione(b.id);
                          vibra('success');
                          mostraToast(b.fatto ? 'Spunta tolta.' : 'Completata.', { ico: 'check' });
                          refresh();
                        }}
                      />
                      <Pressable
                        onPress={() => apriSheet({ tipo: 'scheda', id: b.id, isAbitudine: b.tipo === 'abitudine' })}
                        style={{ flex: 1, paddingVertical: S.s3, gap: 4 }}
                      >
                        <Text style={{ fontSize: F.testo, fontWeight: P.forte, color: b.fatto ? tema.testo3 : tema.testo1, textDecorationLine: b.fatto ? 'line-through' : 'none' }}>
                          {b.testo}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s2, flexWrap: 'wrap' }}>
                          <SegnoArea tema={tema} area={ar} compatta />
                          {b.ora ? <Text style={{ fontSize: F.nota, color: tema.testo2 }}>{b.ora}</Text> : null}
                          {b.durata ? <Text style={{ fontSize: F.nota, color: tema.testo3 }}>{b.durata} min</Text> : null}
                          {b.tipo === 'abitudine' ? <Text style={{ fontSize: F.micro, color: tema.testo3 }}>Abitudine</Text> : null}
                        </View>
                      </Pressable>
                    </View>
                  );
                })
              )}
            </Card>
          </View>

          {/* Aggiunta rapida al giorno scelto */}
          <Card tema={tema} style={{ gap: S.s2 }}>
            <Text style={{ fontSize: F.voce, fontWeight: P.titolo, color: tema.testo2 }}>Aggiungi a questo giorno</Text>
            <Campo tema={tema} value={nuovaTesto} onChangeText={setNuovaTesto} placeholder="Attività" onSubmitEditing={aggiungi} />
            <View style={{ flexDirection: 'row', gap: S.s2 }}>
              <View style={{ width: 110 }}>
                <Campo tema={tema} value={nuovaOra} onChangeText={setNuovaOra} placeholder="09:30" />
              </View>
              <Tasto tema={tema} tipo="tinta" ico="plus" testo="Aggiungi" style={{ flex: 1 }} onPress={aggiungi} />
            </View>
          </Card>
        </>
      ) : null}

      {orizz === 'settimana' ? (
        <View style={{ gap: S.s2 }}>
          {giorniSett.map((gk) => {
            const lista = lm.azioniDelGiorno(gk);
            const fatte = lista.filter((x) => x.done).length;
            const eOggi = gk === oggiKey;
            return (
              <Pressable
                key={gk}
                onPress={() => {
                  setGiornataAncora(gk);
                  setOrizz('giorno');
                }}
              >
                <Card
                  tema={tema}
                  style={{
                    borderColor: eOggi ? tema.azioneLinea : tema.lineaDecor,
                    gap: S.s2,
                  }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ fontSize: F.testo, fontWeight: P.titolo, color: eOggi ? tema.azioneTesto : tema.testo1 }}>
                      {lm.weekdayShort(gk)} {lm.fmtShort(gk)}
                    </Text>
                    <Text style={{ fontSize: F.nota, color: tema.testo2 }}>
                      {fatte}/{lista.length} fatte
                    </Text>
                  </View>
                  {lista.length > 0 ? (
                    <View style={{ gap: 4 }}>
                      {lista.slice(0, 4).map((a) => {
                        const c = coloreDiArea(tema, areaDi(a.areaId));
                        return (
                          <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: a.done ? tema.successoPieno : c.tinta }} />
                            <Text numberOfLines={1} style={{ flex: 1, fontSize: F.voce, color: a.done ? tema.testo3 : tema.testo2 }}>
                              {a.ora ? `${a.ora} · ` : ''}{a.testo}
                            </Text>
                          </View>
                        );
                      })}
                      {lista.length > 4 ? <Text style={{ fontSize: F.micro, color: tema.testo3 }}>Altre {lista.length - 4}</Text> : null}
                    </View>
                  ) : (
                    <Text style={{ fontSize: F.nota, color: tema.testo3 }}>Nessuna attività.</Text>
                  )}
                </Card>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {orizz === 'mese' ? (
        <Card tema={tema} style={{ gap: S.s2 }}>
          <View style={{ flexDirection: 'row' }}>
            {['L', 'M', 'M', 'G', 'V', 'S', 'D'].map((g, i) => (
              <Text key={i} style={{ flex: 1, textAlign: 'center', fontSize: F.micro, fontWeight: P.titolo, color: tema.testo3 }}>
                {g}
              </Text>
            ))}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {celleMese.map((gk, idx) => {
              if (!gk) return <View key={`v-${idx}`} style={{ width: '14.28%', height: 48 }} />;
              const lista = lm.azioniDelGiorno(gk);
              const fatte = lista.filter((x) => x.done).length;
              const lv = fatte >= 4 ? 3 : fatte >= 2 ? 2 : fatte >= 1 ? 1 : 0;
              const bg = lv > 0 ? tema.rampa[lv - 1] : 'transparent';
              const eOggi = gk === oggiKey;
              return (
                <Pressable
                  key={gk}
                  onPress={() => {
                    setGiornataAncora(gk);
                    setOrizz('giorno');
                  }}
                  style={{
                    width: '14.28%',
                    height: 48,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 10,
                    backgroundColor: bg,
                    borderWidth: eOggi ? 2 : 0,
                    borderColor: tema.azione,
                    gap: 2,
                  }}
                >
                  <Text style={{ fontSize: F.nota, fontWeight: eOggi ? P.display : P.forte, color: lv >= 3 && !tema.scuro ? tema.testoSuOro : tema.testo1 }}>
                    {Number(gk.slice(8))}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 2 }}>
                    {lista.slice(0, 3).map((a) => (
                      <View key={a.id} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: coloreDiArea(tema, areaDi(a.areaId)).tinta }} />
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </Card>
      ) : null}

      {orizz === 'anno' ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.s2 }}>
          {MESI.map((nomeMese, mIdx) => {
            const y = dtAnc.getFullYear();
            const prefix = `${y}-${String(mIdx + 1).padStart(2, '0')}`;
            const fatte = state.azioni.filter((a) => a.done && a.data.startsWith(prefix)).length;
            return (
              <Pressable
                key={nomeMese}
                onPress={() => {
                  setGiornataAncora(lm.dayKey(new Date(y, mIdx, 1)));
                  setOrizz('mese');
                }}
                style={{ width: '31.5%' }}
              >
                <Card tema={tema} pad={S.s3} style={{ alignItems: 'center', gap: 4 }}>
                  <Text style={{ fontSize: F.nota, fontWeight: P.titolo, color: tema.testo1 }}>{nomeMese.slice(0, 3)}</Text>
                  <Text style={{ fontSize: F.sezione, fontWeight: P.display, color: fatte > 0 ? tema.azioneTesto : tema.testo3 }}>{fatte}</Text>
                  <Text style={{ fontSize: F.micro, color: tema.testo3 }}>fatte</Text>
                </Card>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </ScrollView>
  );
}
