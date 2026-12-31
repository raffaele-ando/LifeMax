/* IL BENVENUTO — Porta + percorso in 5 passi + «Prova con dati di esempio». */
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLM } from '../core/store';
import { segnoNoto } from '../core/icone';
import type { NomeSegno } from '../core/icone';
import { Card, Campo, Tasto } from '../design/Componenti';
import { Marchio } from '../design/Marchi';
import { Segno } from '../design/Segno';
import { F, P, S, coloreDiArea } from '../design/tema';
import type { Tema } from '../design/tema';

type Difficolta = 'cominciare' | 'concentrazione' | 'costanza' | 'ricordare' | 'capire';

const DIFFICOLTA: { id: Difficolta; ico: NomeSegno; nome: string; desc: string; parti: 'oggi' | 'rituali' | 'inbox' | 'plancia'; consiglio: string }[] = [
  { id: 'cominciare', ico: 'play', nome: 'Iniziare', desc: 'So cosa fare, ma non inizio.', parti: 'oggi', consiglio: 'Se fai fatica a iniziare, tocca «Timer». Dopo cinque minuti decidi se continuare.' },
  { id: 'concentrazione', ico: 'mirino', nome: 'Mantenere la concentrazione', desc: 'Inizio e mi distraggo a metà.', parti: 'oggi', consiglio: 'Il timer alterna 25 minuti di lavoro e 5 di pausa.' },
  { id: 'costanza', ico: 'flame', nome: 'Essere costante', desc: 'Inizio bene, poi smetto dopo qualche giorno.', parti: 'rituali', consiglio: 'Inizia dai rituali: un minuto al mattino e due la sera, ogni giorno.' },
  { id: 'ricordare', ico: 'nota', nome: 'Ricordarmi le cose', desc: 'Idee e impegni mi sfuggono.', parti: 'inbox', consiglio: 'Quando ti viene in mente qualcosa, tocca «+» e scrivi una nota. La sistemi dopo.' },
  { id: 'capire', ico: 'flask', nome: 'Capire cosa funziona', desc: 'Non so cosa mi aiuta davvero.', parti: 'plancia', consiglio: 'In Andamento vedi come vanno le tue aree. Dopo qualche giorno puoi provare un esperimento.' },
];

const NOME_PARTENZA: Record<string, string> = { oggi: 'Oggi', rituali: 'Rituali', inbox: 'Attività', plancia: 'Andamento' };
const IDEE = ['Finire gli studi', 'Stare meglio', 'Lanciare il mio progetto', 'Essere più presente con gli altri'];
const PASSI = ['nome', 'aree', 'difficolta', 'obiettivo', 'pronto'] as const;

export function Benvenuto({ tema }: { tema: Tema }) {
  const insets = useSafeAreaInsets();
  const { lm, setPorta, setSubOggi, mostraToast, vibra, refresh } = useLM();
  const [passo, setPasso] = useState(-1);
  const [nome, setNome] = useState('');
  const [visione, setVisione] = useState('');
  const [aree, setAree] = useState<string[]>([]);
  const [diff, setDiff] = useState<Difficolta | ''>('');

  const fine = (conDemo: boolean) => {
    if (conDemo) lm.seedDemo();
    const s = lm.load();
    s.onboarded = true;
    if (nome.trim()) s.profilo.nome = nome.trim();
    if (visione.trim()) s.profilo.visione = visione.trim();
    if (aree.length > 0) s.areeAttive = aree.slice();
    const d = DIFFICOLTA.find((x) => x.id === diff);
    if (d) {
      s.profilo.difficolta = d.id;
      if (d.id === 'cominciare' || d.id === 'concentrazione') {
        s.profilo.timer = { ...s.profilo.timer, predefinito: d.id === 'cominciare' ? 'avvio' : 'pomodoro' };
      }
    }
    lm.save();
    vibra('success');
    if (d?.parti === 'rituali') {
      setPorta('oggi');
      setSubOggi('rituali');
    } else if (d?.parti === 'inbox') {
      setPorta('inbox');
    } else if (d?.parti === 'plancia') {
      setPorta('plancia');
    } else {
      setPorta('oggi');
      setSubOggi('adesso');
    }
    refresh();
    mostraToast(
      conDemo
        ? 'Questi sono dati di esempio. Per rimuoverli, tocca «Rimuovi» in alto.'
        : nome.trim()
          ? `Tutto pronto, ${nome.trim()}.`
          : 'Tutto pronto.',
      { ico: 'sparkles', durataMs: 4200 },
    );
  };

  if (passo < 0) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: tema.pagina }}
        contentContainerStyle={{
          paddingTop: insets.top + S.s4,
          paddingBottom: insets.bottom + S.s6,
          paddingHorizontal: S.s4,
          gap: S.s5,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s2 }}>
          <Marchio dim={32} color={tema.azione} />
          <Text style={{ fontSize: F.sezione, fontWeight: P.display, color: tema.testo1 }}>LifeMax</Text>
        </View>

        <Card tema={tema} style={{ gap: S.s3 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: tema.area[1].tinta }} />
            <Text style={{ fontSize: F.nota, fontWeight: P.titolo, color: tema.testo2 }}>Studio · Adesso</Text>
          </View>
          <Text style={{ fontSize: F.sezione, fontWeight: P.titolo, color: tema.testo1 }}>Ripasso capitolo 4</Text>
          <View style={{ flexDirection: 'row', gap: S.s2 }}>
            <View style={{ flex: 1, height: 38, borderRadius: tema.r.r2, backgroundColor: tema.azione, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <Segno nome="check" dim={13} color={tema.bianco} />
              <Text style={{ color: tema.bianco, fontWeight: P.titolo, fontSize: F.voce }}>Fatto</Text>
            </View>
            <View style={{ flex: 1, height: 38, borderRadius: tema.r.r2, backgroundColor: tema.azioneTenue, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <Segno nome="durata" dim={13} color={tema.azioneTesto} />
              <Text style={{ color: tema.azioneTesto, fontWeight: P.titolo, fontSize: F.voce }}>Timer</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: S.s1 }}>
            <Segno nome="flame" dim={13} color={tema.oroProfondo} />
            <Text style={{ fontSize: F.nota, fontWeight: P.forte, color: tema.testo2 }}>7 giorni di fila</Text>
          </View>
        </Card>

        <View style={{ gap: S.s2 }}>
          <Text style={{ fontSize: F.voce, fontWeight: P.titolo, color: tema.azioneTesto }}>Pianifica. Completa. Misura.</Text>
          <Text style={{ fontSize: F.display, fontWeight: P.display, color: tema.testo1, lineHeight: 40 }}>
            La tua giornata, un’attività alla volta.
          </Text>
          <Text style={{ fontSize: F.testo, color: tema.testo2, lineHeight: 22 }}>
            LifeMax ti mostra l’attività da fare adesso e conserva le altre per dopo. È pensata per chi fatica con costanza e concentrazione.
          </Text>
        </View>

        <View style={{ gap: S.s3 }}>
          <Tasto tema={tema} tipo="pieno" misura="grande" testo="Inizia" onPress={() => setPasso(0)} />
          <Tasto tema={tema} tipo="secondario" misura="grande" testo="Prova con dati di esempio" onPress={() => fine(true)} />
          <Text style={{ fontSize: F.nota, color: tema.testo3, textAlign: 'center' }}>
            Gratis, locale e offline. Tutti i dati restano sul dispositivo.
          </Text>
        </View>

        <View style={{ gap: S.s3, paddingTop: S.s2 }}>
          {[
            { ico: 'nota' as NomeSegno, tit: 'Aggiungi note in un secondo', testo: 'Salvi una nota con un tocco. Decidi dopo cosa farne.' },
            { ico: 'target' as NomeSegno, tit: 'Un’attività alla volta', testo: 'Vedi la prossima attività, non un elenco lungo.' },
            { ico: 'flask' as NomeSegno, tit: 'Scopri cosa ti aiuta', testo: 'Piccoli esperimenti sui tuoi dati, non sulle medie degli altri.' },
          ].map((item) => (
            <View key={item.tit} style={{ flexDirection: 'row', gap: S.s3, alignItems: 'flex-start' }}>
              <View style={{ width: 38, height: 38, borderRadius: tema.r.r2, backgroundColor: tema.superficie2, alignItems: 'center', justifyContent: 'center' }}>
                <Segno nome={item.ico} dim={18} color={tema.azioneTesto} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: F.testo, fontWeight: P.titolo, color: tema.testo1 }}>{item.tit}</Text>
                <Text style={{ fontSize: F.voce, color: tema.testo2, marginTop: 2 }}>{item.testo}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    );
  }

  const q = PASSI[passo] ?? 'pronto';
  const pct = Math.round(((passo + 1) / PASSI.length) * 100);
  const valida = q === 'aree' ? aree.length > 0 : q === 'difficolta' ? !!diff : true;
  const dScelta = DIFFICOLTA.find((x) => x.id === diff) ?? DIFFICOLTA[0]!;

  return (
    <View style={{ flex: 1, backgroundColor: tema.pagina, paddingTop: insets.top + S.s2, paddingBottom: Math.max(insets.bottom, S.s4) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.s3, paddingHorizontal: S.s4, paddingVertical: S.s2 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Indietro"
          onPress={() => setPasso((p) => p - 1)}
          style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: tema.superficie2, alignItems: 'center', justifyContent: 'center' }}
        >
          <Segno nome="chevronGiu" ruota={90} dim={15} color={tema.testo1} />
        </Pressable>
        <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: tema.superficie3, overflow: 'hidden' }}>
          <View style={{ width: `${pct}%`, height: '100%', backgroundColor: tema.azione, borderRadius: 3 }} />
        </View>
        {q === 'nome' || q === 'obiettivo' ? (
          <Pressable onPress={() => setPasso((p) => Math.min(PASSI.length - 1, p + 1))} style={{ minWidth: 44, alignItems: 'flex-end' }}>
            <Text style={{ fontSize: F.voce, fontWeight: P.forte, color: tema.testo2 }}>Salta</Text>
          </Pressable>
        ) : (
          <View style={{ width: 44 }} />
        )}
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: S.s4, gap: S.s4 }}>
        {q === 'nome' ? (
          <>
            <View style={{ gap: S.s1 }}>
              <Text style={{ fontSize: F.grande, fontWeight: P.display, color: tema.testo1 }}>Come ti chiami?</Text>
              <Text style={{ fontSize: F.testo, color: tema.testo2 }}>Il nome serve solo per salutarti.</Text>
            </View>
            <Campo
              tema={tema}
              value={nome}
              onChangeText={setNome}
              placeholder="Il tuo nome"
              maxLength={40}
              onSubmitEditing={() => setPasso(1)}
            />
          </>
        ) : null}

        {q === 'aree' ? (
          <>
            <View style={{ gap: S.s1 }}>
              <Text style={{ fontSize: F.grande, fontWeight: P.display, color: tema.testo1 }}>
                {nome.trim() ? `Ciao, ${nome.trim()}. ` : ''}Quali aree vuoi seguire?
              </Text>
              <Text style={{ fontSize: F.testo, color: tema.testo2 }}>Scegli una o più aree. Puoi modificarle in seguito.</Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.s2 }}>
              {lm.AREE_DEFAULT.map((a) => {
                const on = aree.includes(a.id);
                const c = coloreDiArea(tema, a);
                return (
                  <Pressable
                    key={a.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    onPress={() => {
                      vibra('light');
                      setAree((prev) => (on ? prev.filter((x) => x !== a.id) : [...prev, a.id]));
                    }}
                    style={{
                      width: '48%',
                      minHeight: 74,
                      borderRadius: tema.r.r3,
                      borderWidth: on ? 2 : 1,
                      borderColor: on ? c.tinta : tema.lineaDecor,
                      backgroundColor: on ? c.tenue : tema.superficie1,
                      padding: S.s3,
                      justifyContent: 'space-between',
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Segno nome={segnoNoto(a.icona)} dim={20} color={c.tinta} />
                      {on ? <Segno nome="check" dim={13} color={c.testo} /> : null}
                    </View>
                    <Text style={{ fontSize: F.testo, fontWeight: P.titolo, color: on ? c.testo : tema.testo1 }}>{a.nome}</Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}

        {q === 'difficolta' ? (
          <>
            <View style={{ gap: S.s1 }}>
              <Text style={{ fontSize: F.grande, fontWeight: P.display, color: tema.testo1 }}>Cosa ti mette più in difficoltà?</Text>
              <Text style={{ fontSize: F.testo, color: tema.testo2 }}>La schermata iniziale dipende da questa scelta.</Text>
            </View>
            <View style={{ gap: S.s2 }}>
              {DIFFICOLTA.map((d) => {
                const on = diff === d.id;
                return (
                  <Pressable
                    key={d.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    onPress={() => {
                      vibra('light');
                      setDiff(d.id);
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: S.s3,
                      padding: S.s4,
                      borderRadius: tema.r.r3,
                      borderWidth: on ? 2 : 1,
                      borderColor: on ? tema.azioneLinea : tema.lineaDecor,
                      backgroundColor: on ? tema.azioneTenue : tema.superficie1,
                    }}
                  >
                    <Segno nome={d.ico} dim={18} color={on ? tema.azioneTesto : tema.testo2} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: F.testo, fontWeight: P.titolo, color: on ? tema.azioneTesto : tema.testo1 }}>{d.nome}</Text>
                      <Text style={{ fontSize: F.nota, color: tema.testo2, marginTop: 2 }}>{d.desc}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}

        {q === 'obiettivo' ? (
          <>
            <View style={{ gap: S.s1 }}>
              <Text style={{ fontSize: F.grande, fontWeight: P.display, color: tema.testo1 }}>Qual è il tuo obiettivo?</Text>
              <Text style={{ fontSize: F.testo, color: tema.testo2 }}>Lo trovi nel Profilo.</Text>
            </View>
            <Campo
              tema={tema}
              value={visione}
              onChangeText={setVisione}
              placeholder="Per esempio: finire gli esami"
              multiline
              maxLength={140}
            />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.s2 }}>
              {IDEE.map((t) => (
                <Pressable
                  key={t}
                  onPress={() => setVisione(t)}
                  style={{
                    paddingHorizontal: S.s3,
                    paddingVertical: S.s2,
                    borderRadius: tema.r.tondo,
                    backgroundColor: visione === t ? tema.azioneTenue : tema.superficie1,
                    borderWidth: 1,
                    borderColor: visione === t ? tema.azioneLinea : tema.lineaDecorForte,
                  }}
                >
                  <Text style={{ fontSize: F.voce, fontWeight: P.forte, color: visione === t ? tema.azioneTesto : tema.testo2 }}>{t}</Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}

        {q === 'pronto' ? (
          <>
            <View style={{ alignItems: 'center', gap: S.s2, paddingVertical: S.s3 }}>
              <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: tema.successoPieno, alignItems: 'center', justifyContent: 'center' }}>
                <Segno nome="check" dim={26} color={tema.bianco} />
              </View>
              <Text style={{ fontSize: F.grande, fontWeight: P.display, color: tema.testo1, textAlign: 'center' }}>
                {nome.trim() ? `LifeMax è pronta, ${nome.trim()}.` : 'LifeMax è pronta.'}
              </Text>
              <Text style={{ fontSize: F.testo, color: tema.testo2, textAlign: 'center' }}>Ecco le tue scelte.</Text>
            </View>
            <Card tema={tema} style={{ gap: S.s3 }}>
              <View style={{ flexDirection: 'row', gap: S.s3, alignItems: 'flex-start' }}>
                <Segno nome={dScelta.ico} dim={18} color={tema.azioneTesto} />
                <Text style={{ flex: 1, fontSize: F.testo, color: tema.testo1, lineHeight: 22 }}>
                  Inizia da <Text style={{ fontWeight: P.titolo }}>{NOME_PARTENZA[dScelta.parti]}</Text>. {dScelta.consiglio}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: S.s3, alignItems: 'flex-start' }}>
                <Segno nome="aree" dim={18} color={tema.azioneTesto} />
                <Text style={{ flex: 1, fontSize: F.testo, color: tema.testo1, lineHeight: 22 }}>
                  {aree.length} {aree.length === 1 ? 'area' : 'aree'}:{' '}
                  {aree.map((id) => lm.AREE_DEFAULT.find((x) => x.id === id)?.nome || id).join(', ')}.
                </Text>
              </View>
              {visione.trim() ? (
                <View style={{ flexDirection: 'row', gap: S.s3, alignItems: 'flex-start' }}>
                  <Segno nome="star" dim={18} color={tema.oroProfondo} />
                  <Text style={{ flex: 1, fontSize: F.testo, color: tema.testo1, lineHeight: 22 }}>{visione.trim()}</Text>
                </View>
              ) : null}
            </Card>
          </>
        ) : null}
      </ScrollView>

      <View style={{ paddingHorizontal: S.s4, paddingTop: S.s2, gap: S.s2 }}>
        <Tasto
          tema={tema}
          tipo="pieno"
          misura="grande"
          disabled={!valida}
          testo={q === 'pronto' ? 'Inizia' : 'Continua'}
          onPress={() => {
            if (q === 'pronto') fine(false);
            else setPasso((p) => p + 1);
          }}
        />
        {q === 'pronto' ? (
          <Tasto tema={tema} tipo="velato" testo="Prova con dati di esempio" onPress={() => fine(true)} />
        ) : null}
      </View>
    </View>
  );
}
