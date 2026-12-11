import { getAccounts, tokenForAccount } from './_accounts.js';

/**
 * Build a Vercel handler that:
 *  - sets CORS on every response (success + all error branches)
 *  - validates X-Api-Key
 *  - resolves per-account GitHub token
 *  - forwards whitelisted query params to a GitHub URL builder
 *  - parses GitHub's Link header into pagination.next
 *
 * @param {(params: URLSearchParams) => string} buildUrl
 * @param {(data: any, meta: { link: string|null }) => any} shapeResponse
 */
export function makeProxy(buildUrl, shapeResponse = (data) => data) {
  return async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Api-Key, X-Account');
    res.setHeader('Cache-Control', 'no-store');

    if (req.method === 'OPTIONS') return res.status(200).end();
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

    const expectedKey = process.env.API_KEY;
    if (!expectedKey) return res.status(500).json({ error: 'Server misconfigured: API_KEY is not set' });

    const clientKey = req.headers['x-api-key'] || '';
    if (clientKey !== expectedKey) return res.status(401).json({ error: 'Unauthorized: invalid API key' });

    const account = String(req.headers['x-account'] || '').trim();
    if (!account) return res.status(400).json({ error: 'Missing X-Account header' });
    if (!getAccounts().includes(account)) return res.status(404).json({ error: 'account not found' });

    const { envName, token } = tokenForAccount(account);
    if (!token) return res.status(500).json({ error: `Server misconfigured: ${envName} is not set` });

    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(req.query || {})) {
      if (v === undefined || v === null || v === '') continue;
      if (Array.isArray(v)) v.forEach((x) => params.append(k, x));
      else params.append(k, v);
    }

    let url;
    try { url = buildUrl(params); }
    catch (e) { return res.status(400).json({ error: e.message }); }

    try {
      const upstream = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          'User-Agent': 'github-api-suite-proxy',
        },
      });

      const link = upstream.headers.get('link');
      const rateLimit = {
        limit: upstream.headers.get('x-ratelimit-limit'),
        remaining: upstream.headers.get('x-ratelimit-remaining'),
        reset: upstream.headers.get('x-ratelimit-reset'),
      };
      res.setHeader('X-RateLimit-Limit', rateLimit.limit || '');
      res.setHeader('X-RateLimit-Remaining', rateLimit.remaining || '');

      const data = await upstream.json();
      const body = shapeResponse(data, { link, rateLimit });
      return res.status(upstream.status).json(body);
    } catch (err) {
      console.error('GitHub proxy error:', err);
      return res.status(502).json({ error: 'Failed to reach GitHub', detail: err.message });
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
