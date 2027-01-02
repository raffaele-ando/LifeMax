/* L'ordine conta: prima la finestra (con i dati di questo telefono già leggibili), poi il sito. */
import './piattaforma/mondo';
import { registerRootComponent } from 'expo';
import * as Coperta from 'expo-splash-screen';
import App from './App';
import './avvio';
void Coperta.preventAutoHideAsync();
registerRootComponent(App);
if (process.env.EXPO_PUBLIC_PROVE) require('./piattaforma/telecomando');
