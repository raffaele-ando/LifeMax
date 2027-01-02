#!/usr/bin/env bash
# tutte le prove su un Android già acceso, con l'app col telecomando già costruita.
#   bash nativa/prove/su-android.sh misure foto
cd "$(dirname "$0")/.." || exit 1
MIS="$1"; FOTO="$2"; mkdir -p "$FOTO"; guai=0
adb root; sleep 3; adb wait-for-device
# lo stesso schermo del metro: 390 × 844 punti, due pixel per punto. L'immagine «atd» tiene spento il disegno
adb shell "wm size 780x1688; wm density 320; setprop debug.hwui.drawing_enabled 1; settings put global hide_error_dialogs 1; settings put global heads_up_notifications_enabled 0; svc power stayon true; input keyevent KEYCODE_WAKEUP; wm dismiss-keyguard"
adb install -r -g android/app/build/outputs/apk/release/app-release.apk || exit 1
adb logcat -c
FOTO="$FOTO/dito" node --no-warnings prove/dito.ts | tee "$FOTO/dito.txt"; [ "${PIPESTATUS[0]}" = 0 ] || guai=1
node --no-warnings prove/telefono.ts "$MIS" "$FOTO/scene" | tee "$FOTO/scene.txt"; [ "${PIPESTATUS[0]}" = 0 ] || guai=1
node --no-warnings prove/cloud.ts | tee "$FOTO/cloud.txt"; [ "${PIPESTATUS[0]}" = 0 ] || guai=1
node --no-warnings prove/calendari.ts | tee "$FOTO/calendari.txt"; [ "${PIPESTATUS[0]}" = 0 ] || guai=1
# tema scuro, tablet, e il testo ingrandito dalle impostazioni del telefono (solo foto)
adb shell cmd uimode night yes; FORMA=tel-scuro node --no-warnings prove/telefono.ts "$MIS" "$FOTO/scuro" | tee "$FOTO/scuro.txt"; [ "${PIPESTATUS[0]}" = 0 ] || guai=1; adb shell cmd uimode night no
adb shell "wm size 1668x2224"; FORMA=tab-chiaro node --no-warnings prove/telefono.ts "$MIS" "$FOTO/tablet" | tee "$FOTO/tablet.txt"; [ "${PIPESTATUS[0]}" = 0 ] || guai=1; adb shell "wm size 780x1688"
adb shell settings put system font_scale 1.3; node --no-warnings prove/telefono.ts "$MIS" "$FOTO/grande" '^(oggi|giornata-giorno|giornata-settimana|attivita-dafare|profilo|p-impostazioni|p-scheda|p-ritmo|rituale-sera|andamento|timer-in-corso|avvio-aree|domanda-notte)$' > "$FOTO/grande.txt"; adb shell settings put system font_scale 1.0
adb logcat -b crash -d > "$FOTO/crash.txt"
adb logcat -d | grep -E "ReactNativeJS|FATAL|AndroidRuntime" > "$FOTO/registro.txt"
exit $guai
