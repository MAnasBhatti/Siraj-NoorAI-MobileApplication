/**
 * Central API base URL for the Express backend.
 *
 * Resolution order:
 *   1. VITE_API_BASE_URL  (preferred — set this in client/.env)
 *   2. VITE_API_URL       (legacy name, still honoured for existing setups)
 *   3. 'http://localhost:5000' (current local-dev default)
 *
 * Every module must import the backend base URL from here.
 * Never hardcode `http://localhost:5000` (or a LAN IP) in source files —
 * for phone/LAN testing, set VITE_API_BASE_URL in client/.env instead.
 * (The fetch/media interceptor in main.jsx additionally rewrites any
 * backend URLs that arrive inside server JSON payloads.)
 */
const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000';

export default API_BASE;
