const ACCOUNTS = {
  alice: 'GITHUB_TOKEN_ALICE',
  bob:   'GITHUB_TOKEN_BOB',
};

export function getAccounts() {
  return Object.keys(ACCOUNTS);
}

export function tokenForAccount(account) {
  const envName = ACCOUNTS[account];
  if (!envName) return { envName: null, token: null };
  return { envName, token: process.env[envName] || null };
}
