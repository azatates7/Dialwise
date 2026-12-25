import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

// Görüşme ve kişi seçme ekranları (index.js) yalnızca Android'de var.
AppRegistry.registerComponent(appName, () => App);
