/**
 * Config for the inventory gRPC service (:50071).
 * Used by the standalone server and the gateway's gRPC client.
 */
const path = require("path");

// Env-derived values are exposed as getters so they reflect the environment at
// access time, not at require() time. This matters when the module is loaded
// early (e.g. the host app's boot-time DB restore) but the actual port/DB path
// is only chosen later (e.g. a test harness that sets env after requiring the
// app). Reading these lazily keeps a stale require-time snapshot from freezing
// the wrong port/path.
function host() {
  return process.env.INVENTORY_GRPC_HOST || "0.0.0.0";
}
function port() {
  return process.env.INVENTORY_GRPC_PORT != null && process.env.INVENTORY_GRPC_PORT !== "" ? Number(process.env.INVENTORY_GRPC_PORT) : 50071;
}

const PROTO_PATH = path.join(__dirname, "protos", "inventory.proto");

const PROTO_LOADER_OPTIONS = {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
};

module.exports = {
  get HOST() {
    return host();
  },
  get PORT() {
    return port();
  },
  get BIND_ADDRESS() {
    return `${host()}:${port()}`;
  },
  get CLIENT_TARGET() {
    return process.env.INVENTORY_GRPC_TARGET || `localhost:${port()}`;
  },
  PROTO_PATH,
  PROTO_LOADER_OPTIONS,
  get DB_PATH() {
    return process.env.INVENTORY_DB_PATH ? path.resolve(process.env.INVENTORY_DB_PATH) : path.join(__dirname, "data", "inventory.json");
  },
  // Default hold TTL when the caller passes 0 (seconds).
  get DEFAULT_HOLD_TTL_SEC() {
    return process.env.FARM_STAY_HOLD_TTL_SEC != null && process.env.FARM_STAY_HOLD_TTL_SEC !== "" ? Number(process.env.FARM_STAY_HOLD_TTL_SEC) : 600;
  },
};
