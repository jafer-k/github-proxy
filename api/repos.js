import { makeProxy, parseNext } from './_proxy.js';

export default makeProxy(
  (params) => {
    const url = new URL('https://api.github.com/user/repos');
    url.searchParams.set('type', params.get('type') || 'owner');
    url.searchParams.set('sort', params.get('sort') || 'updated');
    url.searchParams.set('per_page', String(Math.min(Number(params.get('per_page')) || 30, 100)));
    url.searchParams.set('page', params.get('page') || '1');
    return url.toString();
  },
  (data, { link }) => ({
    repos: Array.isArray(data) ? data : [],
    pagination: { next: parseNext(link) },
  })
);
