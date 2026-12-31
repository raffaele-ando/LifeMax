/* LA GIORNATA — replica 1:1 di `src/schermi/Giornata.tsx`, `giornata/Giorno.tsx`,
   `Griglia.tsx` (griglia oraria proporzionale con blocchi affiancati, zone sonno,
   linea "adesso"), `SonnoEPasti.tsx`, `Settimana.tsx`, `Mese.tsx`, `Anno.tsx`. */
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLM } from '../core/store';
import type { Giorno as GiornoKey, Ora } from '../core/tipi/stato';
import {
  GIORNI_ORD,
  MESI_NOMI,
  asseDi,
  disponiBlocchi,
  fmtMin,
  nodiGiorno,
} from '../core/viste';
import type { Disposto, NodiDelGiorno } from '../core/viste';
import { Card, Campo, Etichetta, Linguette, SegnoArea, Spunta, Tasto } from '../design/Componenti';
import { Segno } from '../design/Segno';
import { F, P, S, coloreDiArea } from '../design/tema';
import type { Tema } from '../design/tema';

type Orizz = 'giorno' | 'settimana' | 'mese' | 'anno';

function parseGiorno(k: string): Date {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

function inizioSettimana(k: string): GiornoKey {
  const dt = parseGiorno(k);
  dt.setDate(dt.getDate() - ((dt.getDay() + 6) % 7));
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}` as GiornoKey;
}

function GrigliaOre({
  tema,
  d,
  pxh,
  mini = false,
  adesso,
  onBlocco,
  onSpunta,
}: {
  tema: Tema;
  d: NodiDelGiorno;
  pxh: number;
  mini?: boolean;
  adesso: number | null;
  onBlocco?: (it: Disposto) => void;
  onSpunta?: (it: Disposto) => void;
}) {
  const asse = asseDi(d, pxh);
  const blocchi = disponiBlocchi(d.placed);
  const ore: number[] = [];
  for (let h = asse.gs; h <= asse.ge; h += 60) ore.push(h);
  const oraEff = adesso == null ? null : asse.effettivo(adesso);
  const railW = mini ? 0 : 44;
  const { state } = useLM();
  const areaDi = (id?: string) => state.aree.find((a) => a.id === id) ?? state.aree[0];

  return (
    <View style={{ height: asse.alto, flexDirection: 'row' }}>
      {!mini ? (
        <View style={{ width: railW }}>
          {ore.map((h) => (
            <Text
              key={h}
              style={{
                position: 'absolute',
                top: Math.max(0, asse.y(h) - 7),
                left: 0,
                fontSize: F.micro,
                color: tema.testo3,
              }}
            >
              {fmtMin(h)}
            </Text>
          ))}
        </View>
      ) : null}

      <View style={{ flex: 1, position: 'relative' }}>
        {/* Linee orarie */}
        {ore.map((h) => (
          <View
            key={h}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: asse.y(h),
              height: 1,
              backgroundColor: tema.lineaDecor,
            }}
          />
        ))}

        {/* Fasce di sonno */}
        {asse.wake > asse.gs ? (
          <View
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              height: asse.y(asse.wake),
              backgroundColor: tema.superficie2,
              opacity: 0.7,
            }}
          />
        ) : null}
        {asse.bed < asse.ge ? (
          <View
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: asse.y(asse.bed),
              height: Math.max(0, asse.alto - asse.y(asse.bed)),
              backgroundColor: tema.superficie2,
              opacity: 0.7,
            }}
          />
        ) : null}

        {/* Blocchi proporzionali affiancati */}
        {blocchi.map((it, idx) => {
          const e = it.e;
          const dur = e.dur || 30;
          const alto = Math.max(mini ? 14 : 24, (dur / 60) * pxh - 2);
          const top = asse.y(asse.effettivo(e.min ?? 0));
          const leftPct = (it.col / it.ncols) * 100;
          const widthPct = 100 / it.ncols;

          if (e.tipo === 'pasto') {
            return (
              <View
                key={`p-${e.pastoId || idx}`}
                style={{
                  position: 'absolute',
                  top,
                  height: alto,
                  left: `${leftPct}%`,
                  width: `${widthPct}%`,
                  paddingHorizontal: 1,
                }}
              >
                <View
                  style={{
                    flex: 1,
                    borderRadius: 6,
                    backgroundColor: tema.superficie2,
                    borderWidth: 1,
                    borderColor: tema.lineaDecorForte,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: mini ? 2 : 6,
                  }}
                >
                  {!mini ? <Segno nome={e.icona || 'utensils'} dim={11} color={tema.testo2} /> : null}
                  {!mini ? (
                    <Text numberOfLines={1} style={{ fontSize: F.micro, color: tema.testo2, fontWeight: P.forte }}>
                      {e.nome}
                    </Text>
                  ) : null}
                </View>
              </View>
            );
          }

          const c = coloreDiArea(tema, areaDi(e.areaId));
          const fatto = !!(e.tipo === 'azione' ? e.done : e.fatto);
          const corto = alto < 38;
          return (
            <Pressable
              key={`${e.tipo}-${e.id || idx}`}
              onPress={mini ? undefined : () => onBlocco?.(it)}
              style={{
                position: 'absolute',
                top,
                height: alto,
                left: `${leftPct}%`,
                width: `${widthPct}%`,
                paddingHorizontal: 1,
              }}
            >
              <View
                style={{
                  flex: 1,
                  borderRadius: mini ? 4 : 8,
                  backgroundColor: fatto ? tema.superficie2 : c.tenue,
                  borderLeftWidth: mini ? 2 : 3,
                  borderLeftColor: fatto ? tema.successoPieno : c.tinta,
                  borderWidth: mini ? 0 : 1,
                  borderColor: fatto ? tema.lineaDecor : c.tinta,
                  paddingHorizontal: mini ? 2 : 6,
                  paddingVertical: mini ? 1 : 3,
                  flexDirection: 'row',
                  alignItems: corto ? 'center' : 'flex-start',
                  gap: 4,
                  overflow: 'hidden',
                }}
              >
                {!mini && alto >= 44 && onSpunta ? (
                  <Pressable
                    hitSlop={6}
                    onPress={(ev) => {
                      ev.stopPropagation();
                      onSpunta(it);
                    }}
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: 9,
                      borderWidth: fatto ? 0 : 1.5,
                      borderColor: c.tinta,
                      backgroundColor: fatto ? tema.successoPieno : 'transparent',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginTop: 2,
                    }}
                  >
                    {fatto ? <Segno nome="check" dim={11} color={tema.bianco} /> : null}
                  </Pressable>
                ) : null}
                <View style={{ flex: 1 }}>
                  <Text
                    numberOfLines={mini ? 1 : corto ? 1 : 2}
                    style={{
                      fontSize: mini ? 9 : F.nota,
                      fontWeight: P.titolo,
                      color: fatto ? tema.testo3 : c.testo,
                      textDecorationLine: fatto ? 'line-through' : 'none',
                    }}
                  >
                    {e.testo}
                  </Text>
                  {!mini && !corto ? (
                    <Text style={{ fontSize: 10, color: tema.testo2 }}>
                      {e.ora}–{fmtMin((e.min ?? 0) + dur)}
                    </Text>
                  ) : null}
                </View>
              </View>
            </Pressable>
          );
        })}

        {/* Linea blu "adesso" */}
        {oraEff != null && adesso != null && oraEff >= asse.gs && oraEff <= asse.ge ? (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: asse.y(oraEff),
              height: 2,
              backgroundColor: tema.azione,
            }}
          >
            {!mini ? (
              <View
                style={{
                  position: 'absolute',
                  left: -42,
                  top: -8,
                  backgroundColor: tema.azione,
                  borderRadius: 4,
                  paddingHorizontal: 4,
                  paddingVertical: 1,
                }}
              >
                <Text style={{ fontSize: 9, fontWeight: P.display, color: tema.bianco }}>{fmtMin(adesso)}</Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}

export function Giornata({ tema }: { tema: Tema }) {
  const { lm, state, giornataAncora, setGiornataAncora, apriSheet, mostraToast, vibra, refresh } = useLM();
  const [orizz, setOrizz] = useState<Orizz>('giorno');
  const [sonnoAperto, setSonnoAperto] = useState(false);
  const [nuovaTesto, setNuovaTesto] = useState('');
  const [nuovaOra, setNuovaOra] = useState('');

  const oggiKey = lm.todayKey();
  const d = nodiGiorno(lm, giornataAncora);
  const areaDi = (id?: string) => state.aree.find((a) => a.id === id) ?? state.aree[0];
  const minSonno = lm.minutiSonno(giornataAncora);
  const oraAdesso = new Date().getHours() * 60 + new Date().getMinutes();

  const sposta = (dir: number) => {
    const dt = parseGiorno(giornataAncora);
    if (orizz === 'giorno') setGiornataAncora(lm.addDays(giornataAncora, dir));
    else if (orizz === 'settimana') setGiornataAncora(lm.addDays(giornataAncora, dir * 7));
    else if (orizz === 'mese') {
      dt.setMonth(dt.getMonth() + dir);
      setGiornataAncora(lm.dayKey(dt));
    } else {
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
          ? `${MESI_NOMI[dtAnc.getMonth()]} ${dtAnc.getFullYear()}`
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

  const lun = inizioSettimana(giornataAncora);
  const giorniSett = Array.from({ length: 7 }, (_, i) => lm.addDays(lun, i));

  const annoMese = dtAnc.getFullYear();
  const idxMese = dtAnc.getMonth();
  const offsetLun = (new Date(annoMese, idxMese, 1).getDay() + 6) % 7;
  const giorniNelMese = new Date(annoMese, idxMese + 1, 0).getDate();
  const celleMese: (GiornoKey | null)[] = [
    ...Array.from({ length: offsetLun }, () => null),
    ...Array.from({ length: giorniNelMese }, (_, i) => lm.dayKey(new Date(annoMese, idxMese, i + 1))),
  ];

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: S.s4, paddingBottom: 96, gap: S.s3 }}>
      <Linguette<Orizz>
        tema={tema}
        compatto
        attiva={orizz}
        onScelta={setOrizz}
        voci={[
          { id: 'giorno', eti: 'Giorno', ico: 'unGiorno' },
          { id: 'settimana', eti: 'Settimana', ico: 'unaSettimana' },
          { id: 'mese', eti: 'Mese', ico: 'unMese' },
          { id: 'anno', eti: 'Anno', ico: 'unAnno' },
        ]}
      />

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: S.s2 }}>
        <Pressable
          onPress={() => sposta(-1)}
          style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: tema.superficie1, borderWidth: 1, borderColor: tema.lineaDecor, alignItems: 'center', justifyContent: 'center' }}
        >
          <Segno nome="chevronGiu" ruota={90} dim={13} color={tema.testo1} />
        </Pressable>
        <Pressable onPress={() => setGiornataAncora(oggiKey)} style={{ flex: 1, alignItems: 'center' }}>
          <Text style={{ fontSize: F.titolo, fontWeight: P.titolo, color: tema.testo1 }}>{titoloPeriodo}</Text>
          {giornataAncora !== oggiKey ? <Text style={{ fontSize: F.micro, color: tema.azioneTesto }}>Torna a oggi</Text> : null}
        </Pressable>
        <Pressable
          onPress={() => sposta(1)}
          style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: tema.superficie1, borderWidth: 1, borderColor: tema.lineaDecor, alignItems: 'center', justifyContent: 'center' }}
        >
          <Segno nome="chevronGiu" ruota={-90} dim={13} color={tema.testo1} />
        </Pressable>
      </View>

      {orizz === 'giorno' ? (
        <>
          {/* Pannello Sonno e pasti (src/schermi/giornata/SonnoEPasti.tsx) */}
          <Card tema={tema} style={{ gap: S.s2 }}>
            <Pressable
              onPress={() => setSonnoAperto((v) => !v)}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s2 }}>
                <Segno nome="ritmo" dim={15} color={tema.testo2} />
                <Text style={{ fontSize: F.testo, fontWeight: P.titolo, color: tema.testo1 }}>Sonno e pasti</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s2 }}>
                <Text style={{ fontSize: F.nota, color: tema.testo2 }}>
                  {d.sonno}–{d.sveglia}
                  {minSonno ? ` (${Math.floor(minSonno / 60)}h${minSonno % 60 ? ` ${minSonno % 60}m` : ''})` : ''}
                </Text>
                <Segno nome="chevronGiu" ruota={sonnoAperto ? 0 : -90} dim={13} color={tema.testo3} />
              </View>
            </Pressable>
            {sonnoAperto ? (
              <View style={{ gap: S.s2, paddingTop: S.s1 }}>
                {d.pasti.map((p) => (
                  <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Text style={{ fontSize: F.voce, color: p.fatto === false ? tema.testo3 : tema.testo1, textDecorationLine: p.fatto === false ? 'line-through' : 'none' }}>
                      {p.nome} · {p.ora} ({p.durata} min)
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      <Pressable
                        onPress={() => {
                          lm.registraPasto(giornataAncora, p.id, { fatto: true, prec: 'preciso' });
                          refresh();
                        }}
                      >
                        <Text style={{ fontSize: F.micro, fontWeight: P.titolo, color: p.fatto === true ? tema.successoTesto : tema.testo3 }}>Fatto</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          lm.registraPasto(giornataAncora, p.id, { fatto: false, prec: 'preciso' });
                          refresh();
                        }}
                      >
                        <Text style={{ fontSize: F.micro, fontWeight: P.titolo, color: p.fatto === false ? tema.erroreTesto : tema.testo3 }}>Saltato</Text>
                      </Pressable>
                    </View>
                  </View>
                ))}
                <Tasto tema={tema} tipo="tinta" misura="mini" ico="ritmo" testo="Cambia il ritmo di base" onPress={() => apriSheet({ tipo: 'ritmo' })} />
              </View>
            ) : null}
          </Card>

          {/* Griglia oraria proporzionale 24h */}
          <Card tema={tema} pad={S.s3}>
            <GrigliaOre
              tema={tema}
              d={d}
              pxh={52}
              adesso={d.isToday ? oraAdesso : null}
              onBlocco={(it) => {
                if (it.e.id && (it.e.tipo === 'azione' || it.e.tipo === 'abitudine')) {
                  apriSheet({
                    tipo: 'voce-giornata',
                    k: giornataAncora,
                    id: it.e.id,
                    voceTipo: it.e.tipo,
                    spuntabile: true,
                  });
                }
              }}
              onSpunta={(it) => {
                if (!it.e.id) return;
                if (it.e.tipo === 'azione') lm.completaAzione(it.e.id);
                else lm.completaAbitudine(it.e.id, giornataAncora);
                vibra('success');
                mostraToast('Completata.', { ico: 'check' });
                refresh();
              }}
            />
          </Card>

          {/* Attività senza orario (vassoio) */}
          {d.tray.length > 0 ? (
            <View>
              <Etichetta tema={tema} testo="Senza orario" conta={d.tray.length} />
              <Card tema={tema} pad={0}>
                {d.tray.map((e, idx) => {
                  const fatto = !!(e.tipo === 'azione' ? e.done : e.fatto);
                  return (
                    <View
                      key={`${e.tipo}-${e.id}`}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingRight: S.s3,
                        borderBottomWidth: idx === d.tray.length - 1 ? 0 : 1,
                        borderBottomColor: tema.lineaDecor,
                      }}
                    >
                      <Spunta
                        tema={tema}
                        fatto={fatto}
                        onPress={() => {
                          if (!e.id) return;
                          if (e.tipo === 'azione') lm.completaAzione(e.id);
                          else lm.completaAbitudine(e.id, giornataAncora);
                          vibra('success');
                          refresh();
                        }}
                      />
                      <Pressable
                        onPress={() => {
                          if (e.id && (e.tipo === 'azione' || e.tipo === 'abitudine')) {
                            apriSheet({ tipo: 'voce-giornata', k: giornataAncora, id: e.id, voceTipo: e.tipo, spuntabile: true });
                          }
                        }}
                        style={{ flex: 1, paddingVertical: S.s3, gap: 4 }}
                      >
                        <Text style={{ fontSize: F.testo, fontWeight: P.forte, color: fatto ? tema.testo3 : tema.testo1 }}>{e.testo}</Text>
                        <SegnoArea tema={tema} area={areaDi(e.areaId)} compatta />
                      </Pressable>
                    </View>
                  );
                })}
              </Card>
            </View>
          ) : null}

          <Card tema={tema} style={{ gap: S.s2 }}>
            <Text style={{ fontSize: F.voce, fontWeight: P.titolo, color: tema.testo2 }}>Aggiungi a questo giorno</Text>
            <Campo tema={tema} value={nuovaTesto} onChangeText={setNuovaTesto} placeholder="Attività" onSubmitEditing={aggiungi} />
            <View style={{ flexDirection: 'row', gap: S.s2 }}>
              <View style={{ width: 100 }}>
                <Campo tema={tema} value={nuovaOra} onChangeText={setNuovaOra} placeholder="09:30" />
              </View>
              <Tasto tema={tema} tipo="tinta" ico="plus" testo="Aggiungi" style={{ flex: 1 }} onPress={aggiungi} />
            </View>
          </Card>
        </>
      ) : null}

      {orizz === 'settimana' ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', gap: S.s2 }}>
            {giorniSett.map((gk) => {
              const gd = nodiGiorno(lm, gk);
              const eOggi = gk === oggiKey;
              return (
                <Pressable
                  key={gk}
                  onPress={() => {
                    setGiornataAncora(gk);
                    setOrizz('giorno');
                  }}
                  style={{ width: 92 }}
                >
                  <Card tema={tema} pad={6} style={{ borderColor: eOggi ? tema.azioneLinea : tema.lineaDecor, gap: 6 }}>
                    <Text style={{ fontSize: F.micro, fontWeight: P.titolo, color: eOggi ? tema.azioneTesto : tema.testo1, textAlign: 'center' }}>
                      {lm.weekdayShort(gk)} {Number(gk.slice(8))}
                    </Text>
                    <GrigliaOre tema={tema} d={gd} pxh={22} mini adesso={gd.isToday ? oraAdesso : null} />
                  </Card>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      ) : null}

      {orizz === 'mese' ? (
        <Card tema={tema} style={{ gap: S.s2 }}>
          <View style={{ flexDirection: 'row' }}>
            {GIORNI_ORD.map((_, i) => (
              <Text key={i} style={{ flex: 1, textAlign: 'center', fontSize: F.micro, fontWeight: P.titolo, color: tema.testo3 }}>
                {['L', 'M', 'M', 'G', 'V', 'S', 'D'][i]}
              </Text>
            ))}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {celleMese.map((gk, idx) => {
              if (!gk) return <View key={`v-${idx}`} style={{ width: '14.28%', height: 52 }} />;
              const lista = lm.azioniDelGiorno(gk);
              const fatte = lista.filter((x) => x.done).length;
              const futuro = gk > oggiKey;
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
                    height: 52,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 10,
                    backgroundColor: bg,
                    borderWidth: eOggi ? 2 : futuro ? 1 : 0,
                    borderStyle: futuro && !eOggi ? 'dashed' : 'solid',
                    borderColor: eOggi ? tema.azione : tema.lineaDecor,
                    gap: 3,
                  }}
                >
                  <Text style={{ fontSize: F.nota, fontWeight: eOggi ? P.display : P.forte, color: lv >= 3 && !tema.scuro ? tema.testoSuOro : tema.testo1 }}>
                    {Number(gk.slice(8))}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 2, flexWrap: 'wrap', justifyContent: 'center' }}>
                    {lista.slice(0, 4).map((a) => (
                      <View key={a.id} style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: coloreDiArea(tema, areaDi(a.areaId)).tinta }} />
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
          {MESI_NOMI.map((nomeMese, mIdx) => {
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
                  <Text style={{ fontSize: F.nota, fontWeight: P.titolo, color: tema.testo1, textTransform: 'capitalize' }}>
                    {nomeMese.slice(0, 3)}
                  </Text>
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
