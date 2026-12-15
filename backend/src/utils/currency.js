/**
 * Accurate decimal currency helpers using integer paise arithmetic
 * to prevent IEEE-754 floating-point drift.
 */

function toPaise(amount) {
  const num = Number(amount || 0);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

function fromPaise(paise) {
  return Math.round(paise) / 100;
}

function roundCurrency(amount) {
  return fromPaise(toPaise(amount));
}

function addCurrency(...amounts) {
  const totalPaise = amounts.reduce((sum, val) => sum + toPaise(val), 0);
  return fromPaise(totalPaise);
}

function subCurrency(a, b) {
  return fromPaise(toPaise(a) - toPaise(b));
}

function mulCurrency(amount, qty) {
  const a = Number(amount || 0);
  const q = Number(qty || 0);
  if (!Number.isFinite(a) || !Number.isFinite(q)) return 0;
  return Math.round(a * q * 100) / 100;
}

module.exports = {
  toPaise,
  fromPaise,
  roundCurrency,
  addCurrency,
  subCurrency,
  mulCurrency,
};
