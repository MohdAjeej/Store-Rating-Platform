import { httpError } from './utils/httpError.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordPattern = /^(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,16}$/;

export function validateName(name) {
  return typeof name === 'string' && name.trim().length >= 20 && name.trim().length <= 60;
}

export function validateAddress(address) {
  return typeof address === 'string' && address.trim().length > 0 && address.trim().length <= 400;
}

export function validateEmail(email) {
  return typeof email === 'string' && emailPattern.test(email.trim());
}

export function validatePassword(password) {
  return typeof password === 'string' && passwordPattern.test(password);
}

export function validateRating(rating) {
  const numericRating = Number(rating);
  return Number.isInteger(numericRating) && numericRating >= 1 && numericRating <= 5;
}

export function assertUserPayload(body, { requirePassword = true, allowRoles = ['admin', 'user', 'owner'] } = {}) {
  if (!validateName(body.name)) throw httpError(400, 'Name must be 20 to 60 characters.');
  if (!validateEmail(body.email)) throw httpError(400, 'Email is invalid.');
  if (!validateAddress(body.address)) throw httpError(400, 'Address is required and must be 400 characters or less.');
  if (requirePassword && !validatePassword(body.password)) {
    throw httpError(400, 'Password must be 8-16 characters and include one uppercase letter and one special character.');
  }
  if (!allowRoles.includes(body.role)) throw httpError(400, 'Role is invalid.');
}

export function assertSignupPayload(body) {
  assertUserPayload({ ...body, role: 'user' }, { allowRoles: ['user'] });
}

export function assertStorePayload(body) {
  if (!body.name || String(body.name).trim().length < 2) throw httpError(400, 'Store name is required.');
  if (!validateEmail(body.email)) throw httpError(400, 'Store email is invalid.');
  if (!validateAddress(body.address)) throw httpError(400, 'Store address is required and must be 400 characters or less.');
}
