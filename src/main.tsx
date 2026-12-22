import { createRoot } from 'react-dom/client';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/literata/opsz.css';
import './styles.css';
import { App } from './App';
import { init } from './lib/store';

createRoot(document.getElementById('root')!).render(<App />);
void init();
