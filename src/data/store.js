let counters = {
  users: 1,
  jobs: 1,
  proposals: 1,
  contracts: 1,
  payments: 1,
  disputes: 1
};

const store = {
  users: [],
  refreshTokens: [],
  jobs: [],
  proposals: [],
  contracts: [],
  payments: [],
  disputes: []
};

function nextId(collectionName) {
  const id = counters[collectionName];
  counters[collectionName] += 1;
  return id;
}

function resetStore() {
  counters = {
    users: 1,
    jobs: 1,
    proposals: 1,
    contracts: 1,
    payments: 1,
    disputes: 1
  };

  store.users = [];
  store.refreshTokens = [];
  store.jobs = [];
  store.proposals = [];
  store.contracts = [];
  store.payments = [];
  store.disputes = [];
}

function publicUser(user) {
  if (!user) return null;
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

module.exports = {
  store,
  nextId,
  resetStore,
  publicUser
};
