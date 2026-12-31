/* COMPONENTI RIUTILIZZABILI KUBO — una forma sola per ogni elemento che si ripete. */
import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { segnoNoto } from '../core/icone';
import type { NomeSegno } from '../core/icone';
import type { Area } from '../core/tipi/stato';
import { Segno } from './Segno';
import { F, P, S, coloreDiArea } from './tema';
import type { Tema } from './tema';

export type TipoTasto = 'pieno' | 'tinta' | 'chiude' | 'pericolo' | 'velato' | 'secondario';

export function Tasto({
  tema,
  tipo = 'secondario',
  misura = 'normale',
  testo,
  ico,
  onPress,
  disabled,
  style,
  children,
}: {
  tema: Tema;
  tipo?: TipoTasto;
  misura?: 'mini' | 'normale' | 'grande';
  testo?: string;
  ico?: NomeSegno;
  onPress: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}) {
  const bg =
    tipo === 'pieno'
      ? tema.azione
      : tipo === 'tinta'
        ? tema.azioneTenue
        : tipo === 'chiude'
          ? tema.successoPieno
          : tipo === 'pericolo'
            ? tema.errorePieno
            : tipo === 'velato'
              ? 'transparent'
              : tema.superficie1;
  const fg =
    tipo === 'pieno' || tipo === 'chiude' || tipo === 'pericolo'
      ? tema.testoSuPieno
      : tipo === 'tinta'
        ? tema.azioneTesto
        : tipo === 'velato'
          ? tema.testo2
          : tema.testo1;
  const borderColor = tipo === 'secondario' ? tema.lineaDecorForte : 'transparent';
  const minH = misura === 'grande' ? 50 : misura === 'mini' ? 38 : 44;
  const padH = misura === 'grande' ? S.s5 : misura === 'mini' ? S.s3 : S.s4;
  const fontSize = misura === 'grande' ? F.nome : misura === 'mini' ? F.voce : F.testo;
  const icoDim = misura === 'grande' ? 18 : misura === 'mini' ? 13 : 15;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: minH,
          paddingHorizontal: padH,
          borderRadius: tema.r.r2,
          backgroundColor: disabled ? tema.superficie3 : bg,
          borderWidth: tipo === 'secondario' ? 1 : 0,
          borderColor,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: S.s2,
          opacity: pressed ? 0.78 : disabled ? 0.6 : 1,
        },
        style,
      ]}
    >
      {ico ? <Segno nome={ico} dim={icoDim} color={disabled ? tema.testoDisattivo : fg} /> : null}
      {testo ? (
        <Text
          style={{
            color: disabled ? tema.testoDisattivo : fg,
            fontSize,
            fontWeight: tipo === 'velato' ? P.forte : P.titolo,
          }}
        >
          {testo}
        </Text>
      ) : null}
      {children}
    </Pressable>
  );
}

export function Spunta({
  tema,
  fatto,
  onPress,
  label = 'Segna come fatta',
}: {
  tema: Tema;
  fatto: boolean;
  onPress: () => void;
  label?: string;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: fatto }}
      accessibilityLabel={label}
      hitSlop={6}
      onPress={onPress}
      style={{
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: 24,
          height: 24,
          borderRadius: 12,
          borderWidth: fatto ? 0 : 2,
          borderColor: tema.lineaControllo,
          backgroundColor: fatto ? tema.successoPieno : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {fatto ? <Segno nome="check" dim={13} color={tema.testoSuPieno} /> : null}
      </View>
    </Pressable>
  );
}

export function Pastiglia({
  tema,
  attiva,
  testo,
  ico,
  colore,
  conta,
  onPress,
}: {
  tema: Tema;
  attiva: boolean;
  testo: string;
  ico?: NomeSegno;
  colore?: string;
  conta?: number;
  onPress: () => void;
}) {
  const fg = attiva ? tema.azioneTesto : tema.testo2;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: attiva }}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 34,
        paddingHorizontal: S.s3,
        borderRadius: tema.r.tondo,
        backgroundColor: attiva ? tema.azioneTenue : tema.superficie1,
        borderWidth: 1,
        borderColor: attiva ? tema.azioneLinea : tema.lineaDecorForte,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      {colore ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colore }} /> : null}
      {ico ? <Segno nome={ico} dim={13} color={fg} /> : null}
      <Text style={{ fontSize: F.voce, fontWeight: attiva ? P.titolo : P.forte, color: fg }}>{testo}</Text>
      {conta !== undefined && conta > 0 ? (
        <Text style={{ fontSize: F.micro, fontWeight: P.titolo, color: attiva ? tema.azioneTesto : tema.testo3 }}>
          {conta}
        </Text>
      ) : null}
    </Pressable>
  );
}

export interface VoceLinguetta<T extends string> {
  id: T;
  eti: string;
  ico?: NomeSegno;
  conta?: number;
}

export function Linguette<T extends string>({
  tema,
  voci,
  attiva,
  onScelta,
  compatto = false,
}: {
  tema: Tema;
  voci: VoceLinguetta<T>[];
  attiva: T;
  onScelta: (id: T) => void;
  compatto?: boolean;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: tema.superficie2,
        borderRadius: tema.r.r2,
        padding: 3,
        gap: 3,
      }}
    >
      {voci.map((v) => {
        const on = v.id === attiva;
        const fg = on ? tema.testo1 : tema.testo2;
        return (
          <Pressable
            key={v.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onScelta(v.id)}
            style={{
              flex: 1,
              minHeight: compatto ? 34 : 38,
              borderRadius: Math.max(6, tema.r.r2 - 3),
              backgroundColor: on ? tema.superficie1 : 'transparent',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
              paddingHorizontal: 6,
            }}
          >
            {v.ico ? <Segno nome={v.ico} dim={13} color={on ? tema.azioneTesto : tema.testo2} acceso={on} /> : null}
            <Text
              numberOfLines={1}
              style={{
                fontSize: compatto ? F.nota : F.voce,
                fontWeight: on ? P.titolo : P.forte,
                color: fg,
              }}
            >
              {v.eti}
            </Text>
            {v.conta !== undefined && v.conta > 0 ? (
              <View
                style={{
                  minWidth: 18,
                  height: 18,
                  borderRadius: 9,
                  backgroundColor: on ? tema.azioneTenue : tema.superficie3,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingHorizontal: 4,
                }}
              >
                <Text style={{ fontSize: F.micro, fontWeight: P.titolo, color: on ? tema.azioneTesto : tema.testo2 }}>
                  {v.conta}
                </Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function Card({
  tema,
  children,
  style,
  pad = S.s4,
}: {
  tema: Tema;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  pad?: number;
}) {
  return (
    <View
      style={[
        {
          backgroundColor: tema.superficie1,
          borderRadius: tema.r.r3,
          borderWidth: 1,
          borderColor: tema.lineaDecor,
          padding: pad,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Riga({
  tema,
  ico,
  titolo,
  sotto,
  valore,
  onPress,
  destra,
  pericolo,
  ultimo,
}: {
  tema: Tema;
  ico?: NomeSegno;
  titolo: string;
  sotto?: string;
  valore?: string;
  onPress?: () => void;
  destra?: React.ReactNode;
  pericolo?: boolean;
  ultimo?: boolean;
}) {
  const contenuto = (
    <View
      style={{
        minHeight: 50,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: S.s4,
        paddingVertical: S.s3,
        gap: S.s3,
        borderBottomWidth: ultimo ? 0 : StyleSheet.hairlineWidth,
        borderBottomColor: tema.lineaDecor,
      }}
    >
      {ico ? <Segno nome={ico} dim={15} color={pericolo ? tema.erroreTesto : tema.testo2} /> : null}
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: F.testo, fontWeight: P.forte, color: pericolo ? tema.erroreTesto : tema.testo1 }}>
          {titolo}
        </Text>
        {sotto ? <Text style={{ fontSize: F.nota, color: tema.testo2, marginTop: 2 }}>{sotto}</Text> : null}
      </View>
      {valore ? (
        <Text numberOfLines={1} style={{ fontSize: F.voce, color: tema.testo3, maxWidth: 135 }}>
          {valore}
        </Text>
      ) : null}
      {destra}
      {onPress && !destra ? <Segno nome="chevronGiu" ruota={-90} dim={13} color={tema.testo3} /> : null}
    </View>
  );
  if (!onPress) return contenuto;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.72 : 1 })}>
      {contenuto}
    </Pressable>
  );
}

export function Interruttore({
  tema,
  valore,
  onCambia,
}: {
  tema: Tema;
  valore: boolean;
  onCambia: (v: boolean) => void;
}) {
  return (
    <Switch
      value={valore}
      onValueChange={onCambia}
      trackColor={{ false: tema.lineaControllo, true: tema.azione }}
      thumbColor={tema.bianco}
    />
  );
}

export function SegnoArea({
  tema,
  area,
  compatta,
}: {
  tema: Tema;
  area: Area | undefined;
  compatta?: boolean;
}) {
  const c = coloreDiArea(tema, area);
  const nome = area?.nome || 'Altro';
  const ico = segnoNoto(area?.icona);
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: c.tenue,
        borderRadius: tema.r.tondo,
        paddingHorizontal: compatta ? 7 : 9,
        paddingVertical: compatta ? 2 : 4,
        alignSelf: 'flex-start',
      }}
    >
      {ico ? <Segno nome={ico} dim={13} color={c.tinta} /> : <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c.tinta }} />}
      <Text style={{ fontSize: compatta ? F.micro : F.nota, fontWeight: P.titolo, color: c.testo }}>{nome}</Text>
    </View>
  );
}

export function Etichetta({
  tema,
  testo,
  ico,
  conta,
}: {
  tema: Tema;
  testo: string;
  ico?: NomeSegno;
  conta?: number;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: S.s4, marginBottom: S.s2 }}>
      {ico ? <Segno nome={ico} dim={13} color={tema.testo2} /> : null}
      <Text style={{ fontSize: F.voce, fontWeight: P.titolo, color: tema.testo2 }}>{testo}</Text>
      {conta !== undefined ? (
        <Text style={{ fontSize: F.nota, fontWeight: P.forte, color: tema.testo3 }}>{conta}</Text>
      ) : null}
    </View>
  );
}

export function Vuoto({
  tema,
  illo,
  titolo,
  sotto,
  azione,
}: {
  tema: Tema;
  illo?: React.ReactNode;
  titolo: string;
  sotto?: string;
  azione?: React.ReactNode;
}) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: S.s6, paddingHorizontal: S.s4, gap: S.s3 }}>
      {illo}
      <Text style={{ fontSize: F.sezione, fontWeight: P.titolo, color: tema.testo1, textAlign: 'center' }}>{titolo}</Text>
      {sotto ? (
        <Text style={{ fontSize: F.testo, color: tema.testo2, textAlign: 'center', maxWidth: 320, lineHeight: 22 }}>
          {sotto}
        </Text>
      ) : null}
      {azione ? <View style={{ marginTop: S.s2 }}>{azione}</View> : null}
    </View>
  );
}

export function Campo({
  tema,
  value,
  onChangeText,
  placeholder,
  multiline,
  autoFocus,
  maxLength,
  keyboardType,
  onSubmitEditing,
}: {
  tema: Tema;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
  autoFocus?: boolean;
  maxLength?: number;
  keyboardType?: 'default' | 'numeric' | 'number-pad' | 'url';
  onSubmitEditing?: () => void;
}) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={tema.testo3}
      multiline={multiline}
      autoFocus={autoFocus}
      maxLength={maxLength}
      keyboardType={keyboardType}
      onSubmitEditing={onSubmitEditing}
      returnKeyType={multiline ? 'default' : 'done'}
      style={{
        minHeight: multiline ? 88 : 44,
        borderWidth: 1,
        borderColor: tema.lineaControllo,
        borderRadius: tema.r.r2,
        backgroundColor: tema.superficie1,
        color: tema.testo1,
        fontSize: F.nome,
        paddingHorizontal: S.s3,
        paddingVertical: multiline ? S.s3 : S.s2,
        textAlignVertical: multiline ? 'top' : 'center',
      }}
    />
  );
}

export function FoglioModal({
  tema,
  visibile,
  titolo,
  onChiudi,
  children,
  scrollabile = true,
}: {
  tema: Tema;
  visibile: boolean;
  titolo: string;
  onChiudi: () => void;
  children: React.ReactNode;
  scrollabile?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visibile} animationType="slide" transparent onRequestClose={onChiudi}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: tema.velo }}
      >
        <Pressable style={{ flex: 1 }} onPress={onChiudi} />
        <View
          style={{
            maxHeight: '88%',
            backgroundColor: tema.superficie1,
            borderTopLeftRadius: 22,
            borderTopRightRadius: 22,
            borderTopWidth: 1,
            borderColor: tema.lineaDecor,
            paddingBottom: Math.max(insets.bottom, S.s4),
          }}
        >
          <View style={{ alignItems: 'center', paddingTop: 10, paddingBottom: 4 }}>
            <View style={{ width: 38, height: 4, borderRadius: 2, backgroundColor: tema.lineaDecorForte }} />
          </View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: S.s4,
              paddingBottom: S.s3,
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: tema.lineaDecor,
            }}
          >
            <Text style={{ fontSize: F.titolo, fontWeight: P.titolo, color: tema.testo1, flex: 1 }}>{titolo}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Chiudi"
              onPress={onChiudi}
              hitSlop={8}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: tema.superficie2,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Segno nome="x" dim={15} color={tema.testo1} />
            </Pressable>
          </View>
          {scrollabile ? (
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ padding: S.s4, gap: S.s3 }}
            >
              {children}
            </ScrollView>
          ) : (
            <View style={{ padding: S.s4 }}>{children}</View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
