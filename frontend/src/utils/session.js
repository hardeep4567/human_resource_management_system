const KEY = 'lumina_session';
export function getSession() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } }
export function saveSession(session) { localStorage.setItem(KEY, JSON.stringify(session)); if (session?.token) localStorage.setItem('token', session.token); }
export function clearSession() { localStorage.removeItem(KEY); localStorage.removeItem('token'); }
