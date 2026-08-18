/**
 * Inventory store — owned exclusively by the inventory service process.
 *
 * Shape:
 *   { version, seq, properties: [Property], calendars: { [propertyId]: { locks: [Lock] } } }
 *   Lock: { lockId, from, to, kind: "hold"|"confirmed"|"blackout", expiresAt? (epoch ms) }
 *
 * Self-seeds the demo catalog on first boot. Path overridable via INVENTORY_DB_PATH.
 */
const JSONDatabase = require("../../shared/json-database");
const config = require("../config");
const seed = require("../config/catalog-seed");

const DEFAULTS = {
  version: 1,
  seq: 0,
  properties: [],
  calendars: {},
};

// Resolve the store lazily and re-target if the configured DB path changes. The
// host app may require this module during an early boot-time restore (before a
// test harness sets INVENTORY_DB_PATH); binding the store at require() time
// would pin it to the wrong file. Reading config.DB_PATH on demand keeps each
// process/harness writing to its own store.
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

function seededData() {
  const properties = seed.map((p) => ({ ...p, amenities: [...p.amenities] }));
  const calendars = {};
  for (const p of properties) calendars[p.id] = { locks: [] };
  return { version: 1, seq: 0, properties, calendars };
}

async function init() {
  const db = store();
  await db.initialize();
  const data = await db.getAll();
  if (!Array.isArray(data.properties) || data.properties.length === 0) {
    await db.replaceAll(seededData());
  }
}

async function getAll() {
  return store().getAll();
}

/** Atomic read-modify-write over the whole store. */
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
