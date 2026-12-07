import '../css/app.css';
import { startTransition } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

// The first screen is already painted from the HTML (the intro's first frame), so render the app as a
// transition: React works in short slices and yields to the browser between them instead of one long task.
const root = createRoot(document.getElementById('root'));
startTransition(() => root.render(<App data={window.__PORTFOLIO__} />));
