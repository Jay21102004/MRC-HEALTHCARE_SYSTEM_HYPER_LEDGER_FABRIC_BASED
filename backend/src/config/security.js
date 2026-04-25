const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 250,
  standardHeaders: true,
  legacyHeaders: false
});

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false
});

function applySecurity(app) {
  app.use(helmet());
  app.use(apiRateLimiter);
}

module.exports = {
  applySecurity,
  authRateLimiter
};
