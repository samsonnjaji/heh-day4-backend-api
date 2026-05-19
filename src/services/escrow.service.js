const { store, nextId } = require('../data/store');

function mockReceipt() {
  return 'MOCK' + Date.now().toString().slice(-8) + Math.floor(Math.random() * 900 + 100);
}

function findContract(contractId) {
  return store.contracts.find((contract) => contract.id === Number(contractId));
}

function approveContractInternal(contract) {
  const freelancerAmount = Number((Number(contract.amount) * 0.92).toFixed(2));
  const platformFee = Number((Number(contract.amount) * 0.08).toFixed(2));

  const freelancerPayment = {
    id: nextId('payments'),
    contractId: contract.id,
    type: 'freelancer_release',
    amount: freelancerAmount,
    percentage: 92,
    createdAt: new Date().toISOString()
  };

  const platformPayment = {
    id: nextId('payments'),
    contractId: contract.id,
    type: 'platform_fee',
    amount: platformFee,
    percentage: 8,
    createdAt: new Date().toISOString()
  };

  store.payments.push(freelancerPayment, platformPayment);
  contract.status = 'released';
  contract.releasedAt = new Date().toISOString();

  return { freelancerPayment, platformPayment };
}

function autoReleaseEscrow() {
  const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
  const now = Date.now();
  const releasedContracts = [];

  store.contracts.forEach((contract) => {
    if (contract.status !== 'delivered' || !contract.deliveredAt) return;

    const deliveredAt = new Date(contract.deliveredAt).getTime();
    if (now - deliveredAt > threeDaysMs) {
      const payments = approveContractInternal(contract);
      releasedContracts.push({ contract, payments });
    }
  });

  return releasedContracts;
}

module.exports = {
  mockReceipt,
  findContract,
  approveContractInternal,
  autoReleaseEscrow
};
