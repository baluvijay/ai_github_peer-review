const express = require('express');
const PeerReviewJobStatus = require('../models/PeerReviewJobStatus');
const PeerReviewResult = require('../models/PeerReviewResult');

const router = express.Router();

// POST /analysePr - Create or find a review job
router.post('/analysePr', async (req, res) => {
  try {
    const { repo, prNumber, owner } = req.body;

    // Validate required fields
    if (!repo || !prNumber || !owner) {
      return res.status(400).json({
        error: 'Missing required fields: repo, prNumber, owner'
      });
    }

    // Find existing job or create new one
    let job = await PeerReviewJobStatus.findOneAndUpdate(
      { repo, owner, prNumber },
      { repo, owner, prNumber, jobStatus: 'open' },
      { upsert: true, new: true }
    );

    res.json({
      taskId: job._id,
      status: job.jobStatus,
      message: 'Review job created/found successfully'
    });

  } catch (error) {
    console.error('Error in /analysePr:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// GET /status/:taskId - Get job status
router.get('/status/:taskId', async (req, res) => {
  try {
    const { taskId } = req.params;

    const job = await PeerReviewJobStatus.findById(taskId);
    
    if (!job) {
      return res.status(404).json({
        error: 'Job not found'
      });
    }

    res.json({
      taskId: job._id,
      status: job.jobStatus,
      createdAt: job.createdAt,
      updatedAt: job.updatedAt
    });

  } catch (error) {
    console.error('Error in /status/:taskId:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// GET /results/:taskId - Get review results
router.get('/results/:taskId', async (req, res) => {
  try {
    const { taskId } = req.params;

    const job = await PeerReviewJobStatus.findById(taskId);
    
    if (!job) {
      return res.status(404).json({
        error: 'Job not found'
      });
    }

    if (job.jobStatus !== 'completed') {
      return res.json({
        taskId: job._id,
        status: job.jobStatus,
        message: 'In Progress'
      });
    }

    // Fetch the results
    const result = await PeerReviewResult.findOne({ trackerId: taskId });
    
    if (!result) {
      return res.status(404).json({
        error: 'Results not found'
      });
    }

    res.json({
      taskId: job._id,
      status: job.jobStatus,
      results: result.results
    });

  } catch (error) {
    console.error('Error in /results/:taskId:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

module.exports = router;
