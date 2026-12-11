import { makeProxy, parseNext, requireParam } from './_proxy.js';

export default makeProxy(
  (params) => {
    const owner = requireParam(params, 'owner');
    const repo  = requireParam(params, 'repo');
    const url = new URL(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/branches`);
    url.searchParams.set('per_page', String(Math.min(Number(params.get('per_page')) || 30, 100)));
    url.searchParams.set('page', params.get('page') || '1');
    return url.toString();
  },
  (data, { link }) => ({
    branches: Array.isArray(data) ? data : [],
    pagination: { next: parseNext(link) },
  })
);
