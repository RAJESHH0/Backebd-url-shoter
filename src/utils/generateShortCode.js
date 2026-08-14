const { nanoid } = require('nanoid');

// URL-safe, collision-resistant short code (e.g. "aZ9kLm2")
const generateShortCode = (length = 7) => nanoid(length);

module.exports = generateShortCode;
