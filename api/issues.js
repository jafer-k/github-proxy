import { makeProxy, parseNext, requireParam } from './_proxy.js';

export default makeProxy(
  (params) => {
    const owner = requireParam(params, 'owner');
    const repo  = requireParam(params, 'repo');
    const url = new URL(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/issues`);
    if (params.get('state'))    url.searchParams.set('state', params.get('state'));
    if (params.get('labels'))   url.searchParams.set('labels', params.get('labels'));
    if (params.get('assignee')) url.searchParams.set('assignee', params.get('assignee'));
    if (params.get('since'))    url.searchParams.set('since', params.get('since'));
    url.searchParams.set('per_page', String(Math.min(Number(params.get('per_page')) || 30, 100)));
    url.searchParams.set('page', params.get('page') || '1');
    return url.toString();
  },
  (data, { link }) => ({
    // GitHub returns PRs here too — keep them; extractor filters them out.
    issues: Array.isArray(data) ? data : [],
    pagination: { next: parseNext(link) },
  })
);
