import { makeProxy, parseNext } from './_proxy.js';

function clampInt(v, { min, max, fallback }) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(Math.max(Math.trunc(n), min), max);
}

export default makeProxy(
  (params) => {
    const url = new URL('https://api.github.com/user/repos');

    const allowedTypes = ['all', 'owner', 'public', 'private', 'member'];
    const type = String(params.get('type') || 'owner').toLowerCase();
    url.searchParams.set('type', allowedTypes.includes(type) ? type : 'owner');

    const allowedSorts = ['created', 'updated', 'pushed', 'full_name'];
    const sort = String(params.get('sort') || 'updated').toLowerCase();
    url.searchParams.set('sort', allowedSorts.includes(sort) ? sort : 'updated');

    url.searchParams.set('direction', params.get('direction') === 'asc' ? 'asc' : 'desc');

    url.searchParams.set('per_page', String(clampInt(params.get('per_page'), { min: 1, max: 100, fallback: 30 })));
    url.searchParams.set('page',     String(clampInt(params.get('page'),     { min: 1, max: 1000, fallback: 1 })));

    return url.toString();
  },
  (data, { link }) => {
    const repos = Array.isArray(data) ? data : [];

    // Do NOT expose the raw GitHub URL — cross-origin from the browser.
    // Extract the page number instead so the client can reconstruct a proxy call.
    let nextPage = null;
    const rawNext = parseNext(link);
    if (rawNext) {
      try {
        const p = new URL(rawNext).searchParams.get('page');
        nextPage = p ? Number(p) : null;
      } catch { /* ignore malformed link */ }
    }

    return {
      repos,
      pagination: {
        count: repos.length,
        nextPage,
        hasMore: nextPage !== null,
      },
    };
  }
);
