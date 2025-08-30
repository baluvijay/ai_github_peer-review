const mongoose = require('mongoose');
const { Schema } = mongoose;
const { Mixed } = Schema.Types;


const peerReviewResultSchema = new mongoose.Schema({
  trackerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PeerReviewJobStatus',
    required: true,
  },
  results: Mixed,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('PeerReviewResult', peerReviewResultSchema);
