#!/usr/bin/env bash
# le prove su un Android già acceso, con l'app col telecomando già costruita.
#   bash nativa/prove/su-android.sh app.apk misure foto parte
# parte: uso | scene | scuro | tablet | vecchio (Android 10: uso e testo ingrandito)
cd "$(dirname "$0")/.." || exit 1
APK="$1"; MIS="$2"; FOTO="$3"; PARTE="$4"; mkdir -p "$FOTO"; guai=0
adb root; sleep 3; adb wait-for-device
# lo stesso schermo del metro: 390 × 844 punti, due pixel per punto. L'immagine «atd» tiene spento il disegno
adb shell "wm size 780x1688; wm density 320; setprop debug.hwui.drawing_enabled 1; settings put global hide_error_dialogs 1; settings put global heads_up_notifications_enabled 0; svc power stayon true; input keyevent KEYCODE_WAKEUP; wm dismiss-keyguard"
adb install -r -g "$APK" || exit 1
adb logcat -G 8M; adb logcat -c; adb logcat -b crash -c
prova() { local nome="$1"; shift; "$@" | tee "$FOTO/$nome.txt"; [ "${PIPESTATUS[0]}" = 0 ] || guai=1; }
case "$PARTE" in
  uso|vecchio) prova dito env FOTO="$FOTO/dito" node --no-warnings prove/dito.ts ;;
esac
case "$PARTE" in
  uso) prova cloud node --no-warnings prove/cloud.ts; prova calendari node --no-warnings prove/calendari.ts ;;
  scene) prova scene node --no-warnings prove/telefono.ts "$MIS" "$FOTO/scene" ;;
  scuro) adb shell cmd uimode night yes; export FORMA=tel-scuro; prova scuro node --no-warnings prove/telefono.ts "$MIS" "$FOTO/scuro" ;;
  tablet) adb shell "wm size 1668x2224"; export FORMA=tab-chiaro; prova tablet node --no-warnings prove/telefono.ts "$MIS" "$FOTO/tablet" ;;
  # il testo ingrandito dalle impostazioni del telefono: solo foto
  vecchio) adb shell settings put system font_scale 1.3; node --no-warnings prove/telefono.ts "$MIS" "$FOTO/grande" '^(oggi|giornata-giorno|giornata-settimana|attivita-dafare|profilo|p-impostazioni|p-scheda|p-ritmo|rituale-sera|andamento|timer-in-corso|avvio-aree|domanda-notte|cattura|avviso-azzera)$' > "$FOTO/grande.txt" ;;
esac
adb logcat -b crash -d > "$FOTO/crash.txt"; grep -q "world.theproject.lifemax" "$FOTO/crash.txt" && { echo "L'APP È CADUTA"; grep -E "signal|FATAL|pid:" "$FOTO/crash.txt" | head -5; guai=1; }
adb logcat -d | grep -E "ReactNativeJS|FATAL|AndroidRuntime" > "$FOTO/registro.txt"
exit $guai
