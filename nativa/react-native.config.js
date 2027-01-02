/* react-native-worklets arriva con expo-modules-core ma non la usa nessuno: se Android la carica, a ogni avvio
   compila codice e una volta su duecento l'app cade lì (prove/avvii.sh) */
module.exports = { dependencies: { 'react-native-worklets': { platforms: { android: null, ios: null } } } };
