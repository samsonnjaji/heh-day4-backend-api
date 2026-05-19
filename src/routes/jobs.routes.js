const express = require('express');
const { store, nextId } = require('../data/store');
const { requireRole } = require('../middleware/auth');
const { validateJob, validateProposal, hasErrors } = require('../utils/validation');
const { ok, created, fail } = require('../utils/responses');

const router = express.Router();

function applyJobFilters(jobs, query) {
  let results = [...jobs];

  if (query.search) {
    const term = String(query.search).toLowerCase();
    results = results.filter((job) =>
      job.title.toLowerCase().includes(term) || job.description.toLowerCase().includes(term)
    );
  }

  if (query.category) {
    results = results.filter((job) => job.category.toLowerCase() === String(query.category).toLowerCase());
  }

  if (query.location) {
    results = results.filter((job) => job.location.toLowerCase().includes(String(query.location).toLowerCase()));
  }

  if (query.budget_min) {
    results = results.filter((job) => Number(job.budget) >= Number(query.budget_min));
  }

  if (query.budget_max) {
    results = results.filter((job) => Number(job.budget) <= Number(query.budget_max));
  }

  if (query.sort === 'budget_high') {
    results.sort((a, b) => Number(b.budget) - Number(a.budget));
  } else if (query.sort === 'budget_low') {
    results.sort((a, b) => Number(a.budget) - Number(b.budget));
  } else {
    results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  return results;
}

router.get('/', (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
  const filtered = applyJobFilters(store.jobs, req.query);
  const total = filtered.length;
  const start = (page - 1) * limit;
  const items = filtered.slice(start, start + limit);

  return ok(res, {
    items,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1
    }
  }, 'Jobs retrieved successfully.');
});

router.post('/', ...requireRole('employer'), (req, res) => {
  const errors = validateJob(req.body);
  if (hasErrors(errors)) return fail(res, 400, 'Validation failed.', errors);

  const job = {
    id: nextId('jobs'),
    employerId: req.user.userId,
    title: req.body.title.trim(),
    description: req.body.description.trim(),
    category: req.body.category.trim(),
    location: req.body.location.trim(),
    budget: Number(req.body.budget),
    status: 'open',
    createdAt: new Date().toISOString()
  };

  store.jobs.push(job);
  return created(res, { job }, 'Job created successfully.');
});

router.get('/:id', (req, res) => {
  const job = store.jobs.find((candidate) => candidate.id === Number(req.params.id));
  if (!job) return fail(res, 404, 'Job not found.');

  const proposalCount = store.proposals.filter((proposal) => proposal.jobId === job.id).length;
  return ok(res, { job: { ...job, proposalCount } }, 'Job retrieved successfully.');
});

router.post('/:id/proposals', ...requireRole('freelancer'), (req, res) => {
  const jobId = Number(req.params.id);
  const job = store.jobs.find((candidate) => candidate.id === jobId);
  if (!job) return fail(res, 404, 'Job not found.');

  const errors = validateProposal(req.body);
  if (hasErrors(errors)) return fail(res, 400, 'Validation failed.', errors);

  const duplicate = store.proposals.some(
    (proposal) => proposal.jobId === jobId && proposal.freelancerId === req.user.userId
  );
  if (duplicate) return fail(res, 409, 'You have already submitted a proposal for this job.');

  const proposal = {
    id: nextId('proposals'),
    jobId,
    freelancerId: req.user.userId,
    coverLetter: req.body.cover_letter.trim(),
    proposedBudget: Number(req.body.proposed_budget),
    timelineDays: Number(req.body.timeline_days),
    status: 'pending',
    createdAt: new Date().toISOString()
  };

  store.proposals.push(proposal);
  return created(res, { proposal }, 'Proposal submitted successfully.');
});

router.put('/:id/proposals/:proposalId/accept', ...requireRole('employer'), (req, res) => {
  const jobId = Number(req.params.id);
  const proposalId = Number(req.params.proposalId);
  const job = store.jobs.find((candidate) => candidate.id === jobId);

  if (!job) return fail(res, 404, 'Job not found.');
  if (job.employerId !== req.user.userId) return fail(res, 403, 'You can only accept proposals for your own jobs.');

  const proposal = store.proposals.find((candidate) => candidate.id === proposalId && candidate.jobId === jobId);
  if (!proposal) return fail(res, 404, 'Proposal not found for this job.');

  store.proposals.forEach((candidate) => {
    if (candidate.jobId === jobId) {
      candidate.status = candidate.id === proposalId ? 'accepted' : 'rejected';
    }
  });

  job.status = 'awarded';

  const contract = {
    id: nextId('contracts'),
    jobId,
    proposalId,
    employerId: job.employerId,
    freelancerId: proposal.freelancerId,
    amount: proposal.proposedBudget,
    status: 'approved',
    createdAt: new Date().toISOString(),
    fundedAt: null,
    deliveredAt: null,
    releasedAt: null,
    disputedAt: null
  };

  store.contracts.push(contract);
  return created(res, { proposal, contract }, 'Proposal accepted and contract created.');
});

module.exports = router;
