const mongoose = require('mongoose');

const clickSchema = new mongoose.Schema({
  linkId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Link',
    required: true,
    index: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
  ip: String,
  referrer: String,
  userAgent: String,
});

clickSchema.index({ linkId: 1, timestamp: -1 });

module.exports = mongoose.model('Click', clickSchema);
