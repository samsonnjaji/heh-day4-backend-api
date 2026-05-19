const express = require('express');
const { store, nextId } = require('../data/store');
const { requireRole, authenticate } = require('../middleware/auth');
const { validateDispute, hasErrors } = require('../utils/validation');
const { ok, created, fail } = require('../utils/responses');
const { mockReceipt, findContract, approveContractInternal, autoReleaseEscrow } = require('../services/escrow.service');

const router = express.Router();

function ensureParty(contract, user) {
  return contract.employerId === user.userId || contract.freelancerId === user.userId;
}

router.post('/:id/fund', ...requireRole('employer'), (req, res) => {
  const contract = findContract(req.params.id);
  if (!contract) return fail(res, 404, 'Contract not found.');
  if (contract.employerId !== req.user.userId) return fail(res, 403, 'You can only fund your own contract.');
  if (!['approved', 'funded'].includes(contract.status)) return fail(res, 400, 'Only approved contracts can be funded.');

  const receipt = mockReceipt();
  const payment = {
    id: nextId('payments'),
    contractId: contract.id,
    type: 'escrow_funding',
    amount: Number(contract.amount),
    receipt,
    createdAt: new Date().toISOString()
  };

  store.payments.push(payment);
  contract.status = 'funded';
  contract.fundedAt = new Date().toISOString();

  return created(res, { contract, payment, receipt }, 'Contract funded successfully.');
});

router.post('/:id/deliver', ...requireRole('freelancer'), (req, res) => {
  const contract = findContract(req.params.id);
  if (!contract) return fail(res, 404, 'Contract not found.');
  if (contract.freelancerId !== req.user.userId) return fail(res, 403, 'You can only deliver your own contract.');
  if (contract.status !== 'funded') return fail(res, 400, 'Only funded contracts can be delivered.');

  contract.status = 'delivered';
  contract.deliveredAt = new Date().toISOString();

  return ok(res, { contract }, 'Delivery submitted successfully.');
});

router.post('/:id/approve', ...requireRole('employer'), (req, res) => {
  const contract = findContract(req.params.id);
  if (!contract) return fail(res, 404, 'Contract not found.');
  if (contract.employerId !== req.user.userId) return fail(res, 403, 'You can only approve your own contract.');
  if (!['funded', 'delivered'].includes(contract.status)) return fail(res, 400, 'Only funded or delivered contracts can be approved.');

  const payments = approveContractInternal(contract);
  return ok(res, { contract, payments }, 'Escrow released successfully.');
});

router.post('/:id/dispute', authenticate, (req, res) => {
  const contract = findContract(req.params.id);
  if (!contract) return fail(res, 404, 'Contract not found.');
  if (!ensureParty(contract, req.user)) return fail(res, 403, 'Only the employer or freelancer can dispute this contract.');

  const errors = validateDispute(req.body);
  if (hasErrors(errors)) return fail(res, 400, 'Validation failed.', errors);

  contract.status = 'disputed';
  contract.disputedAt = new Date().toISOString();

  const dispute = {
    id: nextId('disputes'),
    contractId: contract.id,
    openedBy: req.user.userId,
    reason: req.body.reason.trim(),
    createdAt: new Date().toISOString()
  };

  store.disputes.push(dispute);
  return created(res, { contract, dispute }, 'Contract disputed successfully.');
});

router.post('/auto-release/run', ...requireRole('admin'), (req, res) => {
  const released = autoReleaseEscrow();
  return ok(res, { releasedCount: released.length, released }, 'Auto-release check completed.');
});

module.exports = router;
