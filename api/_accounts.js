export function envVarForAccount(account) {
  const safe = String(account)
    .toUpperCase()
    .replace(/[^A-Z0-9_]/g, '_');
  return `TOKEN_${safe}`;
}

export function getAccounts() {
  const raw = (process.env.MY_ACCOUNTS || '').trim();
  if (!raw) return [];
  return raw
    .split(',')
    .map((a) => a.trim())
    .filter(Boolean);
}

export function tokenForAccount(account) {
  if (!account) return { envName: null, token: null };
  const envName = envVarForAccount(account);
  return { envName, token: process.env[envName] || null };
}
