import { makeProxy, parseNext, requireParam } from './_proxy.js';

export default makeProxy(
  (params) => {
    const owner = requireParam(params, 'owner');
    const repo  = requireParam(params, 'repo');
    const url = new URL(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits`);
    if (params.get('sha'))    url.searchParams.set('sha', params.get('sha'));
    if (params.get('author')) url.searchParams.set('author', params.get('author'));
    if (params.get('since'))  url.searchParams.set('since', params.get('since'));
    if (params.get('until'))  url.searchParams.set('until', params.get('until'));
    url.searchParams.set('per_page', String(Math.min(Number(params.get('per_page')) || 30, 100)));
    url.searchParams.set('page', params.get('page') || '1');
    return url.toString();
  },
  (data, { link }) => ({
    commits: Array.isArray(data) ? data : [],
    pagination: { next: parseNext(link) },
  })
);
