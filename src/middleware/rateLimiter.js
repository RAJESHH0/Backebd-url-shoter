const rateLimit = require('express-rate-limit');

// Limits how many links a client can create in a given window
const createLinkLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // 20 link creations per IP per window
  message: { error: 'Too many links created from this IP, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = { createLinkLimiter };
