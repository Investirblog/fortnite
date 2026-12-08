/* Classement entre amis : logique pure, testable sans Netlify.
   Un « groupe » est un nom que les amis se donnent entre eux ; chaque joueur y a un pseudo et un score par saison.
   On ne stocke que : nom du groupe, pseudo, score de la saison, nombre de paris gagnés et perdus.
   Un joueur est reconnu par un jeu de caractères secret généré dans son navigateur (seule son empreinte est gardée). */
import { createHash, timingSafeEqual } from 'node:crypto';

export const MAX_PLAYERS = 40;
const MAX_SEASONS_KEPT = 24;
const SEASON_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const TOKEN_RE = /^[A-Za-z0-9_-]{20,80}$/;

// mots refusés dans un pseudo (liste volontairement courte : le propriétaire du site peut supprimer un joueur à la main).
// Les mots très distinctifs sont refusés même cachés dans un mot plus long ; les autres seulement s'ils sont écrits seuls
// (sinon « unique », « Véronique » ou « Scunthorpe » seraient refusés).
const BAD_ANYWHERE = ['merde', 'putain', 'salope', 'connard', 'connasse', 'encule', 'fuck', 'hitler', 'bougnoul', 'couille', 'nigger', 'nigga',
  'bitch', 'batard', 'shit'];
const BAD_ALONE = ['nique', 'pute', 'cunt', 'negre', 'porn', 'porno', 'nazi', 'pedo', 'ntm', 'fdp', 'pd', 'cul', 'bite', 'sex', 'viol', 'rape', 'fag'];

export function strip(s) {
  return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}
export function normGroup(s) {
  const g = strip(String(s || '').trim()).replace(/\s+/g, '-');
  return /^[a-z0-9_-]{3,24}$/.test(g) ? g : null;
}
export function cleanPseudo(s) {
  const p = String(s || '').trim().replace(/\s+/g, ' ');
  if (!/^[\p{L}\p{N}_ -]{3,16}$/u.test(p)) return null;
  return p;
}
export function pseudoKey(p) {
  return strip(p).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24) || null;
}
function leet(x) { return x.replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/@/g, 'a'); }
export function isBadPseudo(p) {
  const base = strip(p);
  const flat = leet(base.replace(/[^a-z0-9@]/g, ''));
  if (BAD_ANYWHERE.some((w) => flat.includes(w))) return true;
  return base.split(/[^a-z0-9@]+/).filter(Boolean).some((w) => BAD_ALONE.includes(w) || BAD_ALONE.includes(leet(w)));
}
export function seasonOf(ms) {
  const d = new Date(ms);
  return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');
}
function prevSeason(id) {
  const y = +id.slice(0, 4), m = +id.slice(5, 7);
  return m === 1 ? (y - 1) + '-12' : y + '-' + String(m - 1).padStart(2, '0');
}
function hashToken(t) { return createHash('sha256').update(String(t)).digest('hex'); }
function sameHash(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}
function isInt(x, lo, hi) { return Number.isInteger(x) && x >= lo && x <= hi; }

const MSG = {
  groupe: 'Le nom du groupe doit faire 3 à 24 caractères : lettres, chiffres, tiret.',
  pseudo: 'Le pseudo doit faire 3 à 16 caractères : lettres, chiffres, espace, tiret ou _.',
  pseudo_refuse: 'Ce pseudo n\'est pas accepté. Choisis-en un autre.',
  pseudo_pris: 'Ce pseudo est déjà pris dans ce groupe. Choisis-en un autre.',
  groupe_plein: 'Ce groupe est complet (' + MAX_PLAYERS + ' joueurs).',
  jeton: 'Identifiant de joueur invalide.',
  saison: 'Saison invalide.',
  score: 'Score invalide.',
  requete: 'Requête invalide.',
  introuvable: 'Joueur introuvable dans ce groupe.',
  serveur: 'Le classement est momentanément indisponible. Réessaie plus tard.'
};
function fail(status, code) { return { status, json: { ok: false, error: code, message: MSG[code] || MSG.requete } }; }

export function createBoard(store, now = () => Date.now()) {
  async function readAll(group) {
    const { blobs } = await store.list({ prefix: 'g/' + group + '/' });
    const recs = await Promise.all(blobs.map((b) => store.get(b.key, { type: 'json' })));
    return recs.filter(Boolean);
  }

  function view(recs, season, group) {
    const players = recs
      .filter((r) => r.seasons && r.seasons[season])
      .map((r) => ({ pseudo: r.pseudo, score: r.seasons[season].score, won: r.seasons[season].won, lost: r.seasons[season].lost }))
      .sort((a, b) => b.score - a.score || b.won - a.won || a.pseudo.localeCompare(b.pseudo));
    const best = {};
    recs.forEach((r) => {
      Object.keys(r.seasons || {}).forEach((s) => {
        if (s >= season) return;
        const v = r.seasons[s];
        if (!best[s] || v.score > best[s].score) best[s] = { season: s, pseudo: r.pseudo, score: v.score };
      });
    });
    const champions = Object.keys(best).sort().reverse().slice(0, 6).map((s) => best[s]);
    return { ok: true, group, season, players, champions };
  }

  async function handle({ method, query = {}, body = null }) {
    try {
      const cur = seasonOf(now());
      if (method === 'GET') {
        if (query.check) {   // vérifie que le stockage fonctionne
          await store.setJSON('check/ping', { t: now() });
          const back = await store.get('check/ping', { type: 'json' });
          await store.delete('check/ping');
          return { status: 200, json: { ok: !!(back && back.t), check: true } };
        }
        const group = normGroup(query.group);
        if (!group) return fail(400, 'groupe');
        const season = SEASON_RE.test(String(query.season || '')) ? query.season : cur;
        return { status: 200, json: view(await readAll(group), season, group) };
      }
      if (method !== 'POST' || !body || typeof body !== 'object') return fail(400, 'requete');

      const group = normGroup(body.group);
      if (!group) return fail(400, 'groupe');
      const pseudo = cleanPseudo(body.pseudo);
      if (!pseudo) return fail(400, 'pseudo');
      const key = pseudoKey(pseudo);
      if (!key) return fail(400, 'pseudo');
      if (!TOKEN_RE.test(String(body.token || ''))) return fail(400, 'jeton');
      const blobKey = 'g/' + group + '/' + key;
      const rec = await store.get(blobKey, { type: 'json' });
      const th = hashToken(body.token);

      if (body.action === 'leave') {
        if (!rec) return fail(404, 'introuvable');
        if (!sameHash(rec.th, th)) return fail(409, 'pseudo_pris');
        await store.delete(blobKey);
        return { status: 200, json: { ok: true, left: true } };
      }
      if (body.action !== 'sync') return fail(400, 'requete');

      const season = String(body.season || '');
      if (!SEASON_RE.test(season) || (season !== cur && season !== prevSeason(cur))) return fail(400, 'saison');
      const { score, won, lost } = body;
      if (!isInt(score, 0, 1000000) || !isInt(won, 0, 100000) || !isInt(lost, 0, 100000)) return fail(400, 'score');

      let next;
      if (!rec) {
        if (isBadPseudo(pseudo)) return fail(400, 'pseudo_refuse');
        const all = await readAll(group);
        if (all.length >= MAX_PLAYERS) return fail(403, 'groupe_plein');
        next = { pseudo, th, created: now(), updated: now(), seasons: {} };
      } else {
        if (!sameHash(rec.th, th)) return fail(409, 'pseudo_pris');
        next = rec;
      }
      next.seasons[season] = { score, won, lost, t: now() };
      next.updated = now();
      const keep = Object.keys(next.seasons).sort().slice(-MAX_SEASONS_KEPT);
      Object.keys(next.seasons).forEach((s) => { if (!keep.includes(s)) delete next.seasons[s]; });
      await store.setJSON(blobKey, next);
      const recs = (await readAll(group)).filter((r) => r.pseudo !== next.pseudo);
      recs.push(next);
      const out = view(recs, season, group);
      out.pseudo = next.pseudo;
      return { status: 200, json: out };
    } catch (e) {
      return fail(500, 'serveur');
    }
  }
  return { handle };
}
