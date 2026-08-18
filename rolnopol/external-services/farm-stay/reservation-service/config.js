/**
 * Config for the reservation gRPC service (:50072).
 */
const path = require("path");

// Env-derived values are exposed as getters so they reflect the environment at
// access time, not at require() time (see the inventory-service config for the
// full rationale — an early require must not freeze a stale port/DB path).
function host() {
  return process.env.RESERVATION_GRPC_HOST || "0.0.0.0";
}
function port() {
  return process.env.RESERVATION_GRPC_PORT != null && process.env.RESERVATION_GRPC_PORT !== "" ? Number(process.env.RESERVATION_GRPC_PORT) : 50072;
}

const PROTO_PATH = path.join(__dirname, "protos", "reservation.proto");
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
    return process.env.RESERVATION_GRPC_TARGET || `localhost:${port()}`;
  },
  PROTO_PATH,
  PROTO_LOADER_OPTIONS,
  get DB_PATH() {
    return process.env.RESERVATIONS_DB_PATH ? path.resolve(process.env.RESERVATIONS_DB_PATH) : path.join(__dirname, "data", "reservations.json");
  },
};
