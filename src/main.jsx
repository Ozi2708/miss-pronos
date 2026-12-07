import './lib/invite.js'; // avant tout : lit le lien /rejoindre/CODE
import { createRoot } from 'react-dom/client';
import '@phosphor-icons/web/regular';
import '@phosphor-icons/web/fill';
import './ds/styles.css';
import './app.css';
import './lib/swUpdate.js';
import './lib/install.js';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(<App />);
