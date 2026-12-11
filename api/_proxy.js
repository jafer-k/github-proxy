import { getAccounts, tokenForAccount } from './_accounts.js';

export function makeProxy(buildUrl, shapeResponse = (data) => data) {
  return async function handler(req, res) {
    /* ---- CORS on every response ---- */
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Api-Key, X-Account');
    res.setHeader('Cache-Control', 'no-store');

    if (req.method === 'OPTIONS') return res.status(200).end();
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

    /* ---- Auth gate ---- */
    const expectedKey = process.env.API_KEY;
    if (!expectedKey) return res.status(500).json({ error: 'Server misconfigured: API_KEY is not set' });

    const clientKey = req.headers['x-api-key'] || '';
    if (clientKey !== expectedKey) return res.status(401).json({ error: 'Unauthorized: invalid API key' });

    const account = String(req.headers['x-account'] || '').trim();
    if (!account) return res.status(400).json({ error: 'Missing X-Account header' });
    if (!getAccounts().includes(account)) return res.status(404).json({ error: 'account not found' });

    const { envName, token } = tokenForAccount(account);
    if (!token) return res.status(500).json({ error: `Server misconfigured: ${envName} is not set` });

    /* ---- Query params ---- */
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(req.query || {})) {
      if (v === undefined || v === null || v === '') continue;
      if (Array.isArray(v)) v.forEach((x) => params.append(k, x));
      else params.append(k, v);
    }

    /* ---- URL build (buildUrl validates required params) ---- */
    let url;
    try { url = buildUrl(params); }
    catch (e) { return res.status(400).json({ error: e.message }); }

    /* ---- Upstream call ---- */
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);

    let upstream;
    try {
      upstream = await fetch(url, {
        method: 'GET',
        signal: ctrl.signal,
        redirect: 'follow',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          'User-Agent': 'github-api-suite-proxy',
        },
      });
    } catch (err) {
      clearTimeout(timer);
      if (err.name === 'AbortError') {
        return res.status(504).json({ error: 'GitHub API timeout', detail: 'Request exceeded 20s' });
      }
      console.error('[proxy] fetch failed', { url, err });
      return res.status(502).json({ error: 'Failed to reach GitHub', detail: err.message });
    }
    clearTimeout(timer);

    /* ---- Forward rate-limit headers (only if present) ---- */
    const rl = {
      limit:     upstream.headers.get('x-ratelimit-limit'),
      remaining: upstream.headers.get('x-ratelimit-remaining'),
      reset:     upstream.headers.get('x-ratelimit-reset'),
    };
    if (rl.limit)     res.setHeader('X-RateLimit-Limit', rl.limit);
    if (rl.remaining) res.setHeader('X-RateLimit-Remaining', rl.remaining);
    if (rl.reset)     res.setHeader('X-RateLimit-Reset', rl.reset);

    const link = upstream.headers.get('link');
    const data = await upstream.json().catch(() => null);

    /* ---- Error path: forward GitHub's real error, do NOT shape it ---- */
    if (!upstream.ok) {
      const message = (data && (data.message || data.error)) || `GitHub ${upstream.status}`;
      return res.status(upstream.status).json({
        error: message,
        status: upstream.status,
        github: data,               // full GitHub error body, e.g. { message, documentation_url }
      });
    }

    /* ---- Success path: shape ---- */
    try {
      const body = shapeResponse(data, { link, rateLimit: rl });
      return res.status(upstream.status).json(body);
    } catch (err) {
      console.error('[proxy] shapeResponse failed', err);
      return res.status(500).json({ error: 'Failed to shape response', detail: err.message });
    }
  };
}

export function parseNext(link) {
  if (!link) return null;
  const m = link.match(/<([^>]+)>;\s*rel="next"/);
  return m ? m[1] : null;
}

export function requireParam(params, name) {
  const v = params.get(name);
  if (!v) throw new Error(`Missing required query param: ${name}`);
  return v;
}
