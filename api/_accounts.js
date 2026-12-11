const ACCOUNTS = {
  alice: 'GITHUB_TOKEN_ALICE',
  bob:   'GITHUB_TOKEN_BOB',
  kulex711:   'TOKEN_KULEX711',
};

export function getAccounts() {
  return Object.keys(ACCOUNTS);
}

export function tokenForAccount(account) {
  const envName = ACCOUNTS[account];
  if (!envName) return { envName: null, token: null };
  return { envName, token: process.env[envName] || null };
}
