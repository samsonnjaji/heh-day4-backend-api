function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());
}

function isKenyanPhone(value) {
  return /^(07\d{8}|2547\d{8})$/.test(String(value || '').trim());
}

function isStrongPassword(value) {
  return /^(?=.*[A-Z])(?=.*\d).{8,}$/.test(String(value || ''));
}

function validateRegister(body) {
  const errors = {};

  if (!body.name || body.name.trim().length < 2) {
    errors.name = 'Name is required and must be at least 2 characters.';
  }

  if (!isEmail(body.email)) {
    errors.email = 'A valid email address is required.';
  }

  if (!isKenyanPhone(body.phone)) {
    errors.phone = 'Phone must be Kenyan format: 07XXXXXXXX or 2547XXXXXXXX.';
  }

  if (!isStrongPassword(body.password)) {
    errors.password = 'Password must be at least 8 characters with 1 uppercase letter and 1 number.';
  }

  if (!['freelancer', 'employer'].includes(body.role)) {
    errors.role = 'Role must be either freelancer or employer.';
  }

  return errors;
}

function validateLogin(body) {
  const errors = {};
  if (!isEmail(body.email)) errors.email = 'A valid email address is required.';
  if (!body.password) errors.password = 'Password is required.';
  return errors;
}

function validateJob(body) {
  const errors = {};

  if (!body.title || body.title.trim().length < 3) errors.title = 'Title is required.';
  if (!body.description || body.description.trim().length < 20) errors.description = 'Description must be at least 20 characters.';
  if (!body.category) errors.category = 'Category is required.';
  if (!body.location) errors.location = 'Location is required.';

  const budget = Number(body.budget);
  if (!Number.isFinite(budget) || budget <= 0) errors.budget = 'Budget must be a positive number.';

  return errors;
}

function validateProposal(body) {
  const errors = {};

  if (!body.cover_letter || body.cover_letter.trim().length < 50) {
    errors.cover_letter = 'Cover letter must be at least 50 characters.';
  }

  const proposedBudget = Number(body.proposed_budget);
  if (!Number.isFinite(proposedBudget) || proposedBudget <= 0) {
    errors.proposed_budget = 'Proposed budget must be a positive number.';
  }

  const timelineDays = Number(body.timeline_days);
  if (!Number.isInteger(timelineDays) || timelineDays <= 0) {
    errors.timeline_days = 'Timeline must be a positive number of days.';
  }

  return errors;
}

function validateDispute(body) {
  const errors = {};
  if (!body.reason || body.reason.trim().length < 20) {
    errors.reason = 'Dispute reason must be at least 20 characters.';
  }
  return errors;
}

function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}

module.exports = {
  validateRegister,
  validateLogin,
  validateJob,
  validateProposal,
  validateDispute,
  hasErrors
};
