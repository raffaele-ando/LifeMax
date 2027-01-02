#!/usr/bin/env bash
# L'APP REGGE? Tanti avvii e tanti tocchi a caso sull'app vera, senza telecomando e senza rete.
#   bash nativa/prove/avvii.sh app.apk uscita [avvii] [tocchi]
ID=world.theproject.lifemax; APK="$1"; OUT="$2"; N="${3:-150}"; T="${4:-6000}"; mkdir -p "$OUT"
adb root; sleep 3; adb wait-for-device; adb shell "svc wifi disable; svc data disable; settings put global airplane_mode_on 1; settings put global hide_error_dialogs 1; setprop debug.hwui.drawing_enabled 1; svc power stayon true; input keyevent KEYCODE_WAKEUP; wm dismiss-keyguard"
adb install -r -g "$APK" || exit 1; adb logcat -b all -G 8M; adb logcat -b all -c
vivi=0; for i in $(seq 1 "$N"); do adb shell "am force-stop $ID; am start -n $ID/.MainActivity >/dev/null"; sleep 3.5; [ -n "$(adb shell pidof $ID)" ] && vivi=$((vivi+1)); done
echo "avvii riusciti: $vivi su $N"; adb exec-out screencap -p > "$OUT/dopo-avvii.png"
echo "crash negli avvii: $(adb logcat -b crash -d | grep -c 'pid: .*>>> '$ID)"
# tocchi a caso: il primo giro dall'inizio, poi con dati
for s in 1 2 3; do adb shell "am start -n $ID/.MainActivity >/dev/null"; sleep 4; timeout 600 adb shell "monkey -p $ID -s $s --throttle 60 --pct-touch 70 --pct-motion 22 --pct-nav 0 --pct-majornav 0 --pct-syskeys 0 --pct-appswitch 2 --pct-anyevent 0 --ignore-crashes --ignore-timeouts --ignore-native-crashes -v $((T/3))" | tail -2; adb exec-out screencap -p > "$OUT/tocchi-$s.png"; done
adb logcat -b crash -d > "$OUT/crash.txt"; adb logcat -b main -d | grep -E "E ReactNativeJS" > "$OUT/errori.txt"; adb shell "dumpsys activity exit-info $ID" > "$OUT/uscite.txt"
C=$(grep -c "pid: .*>>> $ID" "$OUT/crash.txt"); J=$(grep -c "FATAL EXCEPTION" "$OUT/crash.txt"); E=$(wc -l < "$OUT/errori.txt"); echo "crash nativi: $C  crash Java: $J  righe d'errore: $E"
grep -E "pid: .*>>> $ID|signal|Abort" "$OUT/crash.txt" | sort | uniq -c | sort -rn | head -12; [ "$C" = 0 ] && [ "$J" = 0 ] && [ "$vivi" = "$N" ]
