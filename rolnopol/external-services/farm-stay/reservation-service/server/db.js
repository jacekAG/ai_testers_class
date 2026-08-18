/**
 * Reservation store — owned exclusively by the reservation service process.
 * Shape: { version, seq, bookings: [Booking] }. Path via RESERVATIONS_DB_PATH.
 */
const JSONDatabase = require("../../shared/json-database");
const config = require("../config");

const DEFAULTS = { version: 1, seq: 0, bookings: [] };

// Resolve the store lazily and re-target if the configured DB path changes (see
// the inventory-service db for the full rationale — an early require must not
// pin the store to the wrong file before a harness sets RESERVATIONS_DB_PATH).
let _db = null;
let _dbPath = null;
function store() {
  const p = config.DB_PATH;
  if (!_db || _dbPath !== p) {
    _db = new JSONDatabase(p, DEFAULTS);
    _dbPath = p;
  }
  return _db;
}

async function init() {
  await store().initialize();
}

async function getAll() {
  return store().getAll();
}

async function mutate(fn) {
  let captured;
  await store().update((data) => {
    const result = fn(data);
    captured = result?.value;
    return result?.next ?? data;
  });
  return captured;
}

module.exports = {
  get db() {
    return store();
  },
  init,
  getAll,
  mutate,
  get DB_PATH() {
    return config.DB_PATH;
  },
};
