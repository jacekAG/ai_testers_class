/**
 * Config for the review-desk REST service (:4312).
 */
const path = require("path");

// Env-derived values are exposed as getters so they reflect the environment at
// access time, not at require() time (see the inventory-service config for the
// full rationale — an early require must not freeze a stale port/DB path).
module.exports = {
  get HOST() {
    return process.env.REVIEW_DESK_HOST || "0.0.0.0";
  },
  get PORT() {
    return process.env.REVIEW_DESK_PORT != null && process.env.REVIEW_DESK_PORT !== "" ? Number(process.env.REVIEW_DESK_PORT) : 4312;
  },
  get DB_PATH() {
    return process.env.REVIEWS_DB_PATH ? path.resolve(process.env.REVIEWS_DB_PATH) : path.join(__dirname, "data", "reviews.json");
  },
};
