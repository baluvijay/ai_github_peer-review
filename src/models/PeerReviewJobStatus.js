const mongoose = require('mongoose');

const peerReviewJobStatusSchema = new mongoose.Schema({
  repo: {
    type: String,
    required: true,
    trim: true
  },
  owner: {
    type: String,
    required: true,
    trim: true
  },
  prNumber: {
    type: Number,
    required: true
  },
  jobStatus: {
    type: String,
    enum: ['open', 'processing', 'completed', 'failed'],
    default: 'open'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Create unique index on the combination of repo, owner, and prNumber
peerReviewJobStatusSchema.index({ repo: 1, owner: 1, prNumber: 1 }, { unique: true });

// Update the updatedAt field before saving
peerReviewJobStatusSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('PeerReviewJobStatus', peerReviewJobStatusSchema);
