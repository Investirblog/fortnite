/* Fonction Netlify : classement entre amis (voir netlify/lib/board-core.mjs).
   Les données sont gardées dans Netlify Blobs, le stockage intégré au site. */
import { getStore } from '@netlify/blobs';
import { createBoard } from '../lib/board-core.mjs';

const HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
function send(status, json) { return new Response(JSON.stringify(json), { status, headers: HEADERS }); }

export default async (req) => {
  try {
    const url = new URL(req.url);
    let body = null;
    if (req.method === 'POST') {
      const text = await req.text();
      if (text.length > 2000) return send(413, { ok: false, error: 'requete', message: 'Requête trop grande.' });
      try { body = JSON.parse(text); } catch (e) { return send(400, { ok: false, error: 'requete', message: 'Requête invalide.' }); }
    } else if (req.method !== 'GET') {
      return send(405, { ok: false, error: 'requete', message: 'Méthode non permise.' });
    }
    const board = createBoard(getStore({ name: 'dlb-board', consistency: 'strong' }));
    const r = await board.handle({ method: req.method, query: Object.fromEntries(url.searchParams), body });
    return send(r.status, r.json);
  } catch (e) {
    return send(500, { ok: false, error: 'serveur', message: 'Le classement est momentanément indisponible. Réessaie plus tard.' });
  }
};

export const config = { path: '/api/board' };
