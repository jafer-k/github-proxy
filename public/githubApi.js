/* ============================================================
   githubApi.js — browser ESM. No Node dependencies.
   ============================================================ */

function num(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function bool(v) {
  return v === true || v === 1 || v === 'true';
}

function first(arr) {
  return Array.isArray(arr) && arr.length ? arr[0] : null;
}

/* ============================================================
   REPOS
   ============================================================ */

export function extractRepos(root) {
  const list = Array.isArray(root) ? root : root?.repos;
  if (!Array.isArray(list)) throw new TypeError('Expected { repos: [] }');
  return list.map((r) => ({
    repoId:        r.id ?? null,
    owner:         r.owner?.login ?? null,
    name:          r.name ?? null,
    fullName:      r.full_name ?? null,
    private:       Boolean(r.private),
    fork:          Boolean(r.fork),
    description:   r.description ?? null,
    defaultBranch: r.default_branch ?? null,
    language:      r.language ?? null,
    stars:         num(r.stargazers_count),
    forks:         num(r.forks_count),
    openIssues:    num(r.open_issues_count),
    createdAt:     r.created_at ?? null,
    updatedAt:     r.updated_at ?? null,
    pushedAt:      r.pushed_at ?? null,
    htmlUrl:       r.html_url ?? null,
  }));
}

export function flattenRepo(r) {
  if (!r || typeof r !== 'object') return null;
  const owner = r.owner?.login ?? r.owner ?? null;
  const name  = r.name ?? null;
  return {
    repoId:        r.repoId ?? r.id ?? null,
    owner,
    name,
    fullName:      r.fullName ?? r.full_name ?? (owner && name ? `${owner}/${name}` : null),
    private:       bool(r.private) ? 1 : 0,
    fork:          bool(r.fork) ? 1 : 0,
    language:      r.language ?? null,
    stars:         num(r.stars ?? r.stargazers_count),
    forks:         num(r.forks ?? r.forks_count),
    openIssues:    num(r.openIssues ?? r.open_issues_count),
    defaultBranch: r.defaultBranch ?? r.default_branch ?? null,
    createdAt:     r.createdAt ?? r.created_at ?? null,
    updatedAt:     r.updatedAt ?? r.updated_at ?? null,
    pushedAt:      r.pushedAt ?? r.pushed_at ?? null,
    htmlUrl:       r.htmlUrl ?? r.html_url ?? null,
  };
}

export function flattenRepos(root) {
  return extractRepos(root).map(flattenRepo);
}

/* ============================================================
   COMMITS
   ============================================================ */

export function extractCommits(root) {
  const list = Array.isArray(root) ? root : root?.commits;
  if (!Array.isArray(list)) throw new TypeError('Expected { commits: [] }');
  return list.map((c) => ({
    sha:           c.sha ?? null,
    message:       c.commit?.message ?? null,
    authorName:    c.commit?.author?.name ?? null,
    authorEmail:   c.commit?.author?.email ?? null,
    authorDate:    c.commit?.author?.date ?? null,
    committerName: c.commit?.committer?.name ?? null,
    committerDate: c.commit?.committer?.date ?? null,
    ghUser:        c.author?.login ?? null,
    htmlUrl:       c.html_url ?? null,
  }));
}

export function flattenCommit(c) {
  if (!c || typeof c !== 'object') return null;
  return {
    sha:           c.sha ?? null,
    message:       c.message ?? c.commit?.message ?? null,
    authorName:    c.authorName ?? c.commit?.author?.name ?? null,
    authorEmail:   c.authorEmail ?? c.commit?.author?.email ?? null,
    authorDate:    c.authorDate ?? c.commit?.author?.date ?? null,
    committerName: c.committerName ?? c.commit?.committer?.name ?? null,
    committerDate: c.committerDate ?? c.commit?.committer?.date ?? null,
    ghUser:        c.ghUser ?? c.author?.login ?? null,
    htmlUrl:       c.htmlUrl ?? c.html_url ?? null,
  };
}

export function flattenCommits(root) {
  return extractCommits(root).map(flattenCommit);
}

/* ============================================================
   ISSUES  (filters out pull requests returned by /issues)
   ============================================================ */

export function extractIssues(root) {
  const list = Array.isArray(root) ? root : root?.issues;
  if (!Array.isArray(list)) throw new TypeError('Expected { issues: [] }');
  return list
    .filter((i) => !i.pull_request)
    .map((i) => ({
      issueId:   i.id ?? null,
      number:    i.number ?? null,
      title:     i.title ?? null,
      state:     i.state ?? null,
      user:      i.user?.login ?? null,
      labels:    Array.isArray(i.labels) ? i.labels.map((l) => l.name) : [],
      assignee:  i.assignee?.login ?? null,
      comments:  num(i.comments),
      createdAt: i.created_at ?? null,
      updatedAt: i.updated_at ?? null,
      closedAt:  i.closed_at ?? null,
      htmlUrl:   i.html_url ?? null,
    }));
}

export function flattenIssue(i) {
  if (!i || typeof i !== 'object') return null;
  const labels = Array.isArray(i.labels) ? i.labels : [];
  return {
    issueId:   i.issueId ?? i.id ?? null,
    number:    i.number ?? null,
    title:     i.title ?? null,
    state:     i.state ?? null,
    user:      i.user ?? i.user?.login ?? null,
    labels:    JSON.stringify(labels.map((l) => (typeof l === 'string' ? l : l.name))),
    assignee:  i.assignee ?? i.assignee?.login ?? null,
    comments:  num(i.comments),
    createdAt: i.createdAt ?? i.created_at ?? null,
    updatedAt: i.updatedAt ?? i.updated_at ?? null,
    closedAt:  i.closedAt ?? i.closed_at ?? null,
    htmlUrl:   i.htmlUrl ?? i.html_url ?? null,
  };
}

export function flattenIssues(root) {
  return extractIssues(root).map(flattenIssue);
}

/* ============================================================
   PULL REQUESTS
   ============================================================ */

export function extractPullRequests(root) {
  const list = Array.isArray(root) ? root : root?.pullRequests;
  if (!Array.isArray(list)) throw new TypeError('Expected { pullRequests: [] }');
  return list.map((p) => ({
    prId:      p.id ?? null,
    number:    p.number ?? null,
    title:     p.title ?? null,
    state:     p.state ?? null,
    draft:     Boolean(p.draft),
    user:      p.user?.login ?? null,
    headRef:   p.head?.ref ?? null,
    headSha:   p.head?.sha ?? null,
    baseRef:   p.base?.ref ?? null,
    merged:    Boolean(p.merged),
    mergedAt:  p.merged_at ?? null,
    createdAt: p.created_at ?? null,
    updatedAt: p.updated_at ?? null,
    htmlUrl:   p.html_url ?? null,
  }));
}

export function flattenPullRequest(p) {
  if (!p || typeof p !== 'object') return null;
  return {
    prId:      p.prId ?? p.id ?? null,
    number:    p.number ?? null,
    title:     p.title ?? null,
    state:     p.state ?? null,
    draft:     bool(p.draft) ? 1 : 0,
    user:      p.user ?? p.user?.login ?? null,
    headRef:   p.headRef ?? p.head?.ref ?? null,
    headSha:   p.headSha ?? p.head?.sha ?? null,
    baseRef:   p.baseRef ?? p.base?.ref ?? null,
    merged:    bool(p.merged) ? 1 : 0,
    mergedAt:  p.mergedAt ?? p.merged_at ?? null,
    createdAt: p.createdAt ?? p.created_at ?? null,
    updatedAt: p.updatedAt ?? p.updated_at ?? null,
    htmlUrl:   p.htmlUrl ?? p.html_url ?? null,
  };
}

export function flattenPullRequests(root) {
  return extractPullRequests(root).map(flattenPullRequest);
}

/* ============================================================
   SQLite binding
   ============================================================ */

export function toSqliteRow(flat) {
  if (!flat || typeof flat !== 'object') return null;
  return { ...flat };
}

export function toSqliteRows(flats) {
  return (flats || []).map(toSqliteRow).filter(Boolean);
}
