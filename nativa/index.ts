/* L'ordine conta: prima la finestra (con i dati di questo telefono già leggibili), poi il sito. */
import './piattaforma/mondo';
import { registerRootComponent } from 'expo';
import App from './App';
import './avvio';
registerRootComponent(App);
if (process.env.EXPO_PUBLIC_PROVE) require('./piattaforma/telecomando');
