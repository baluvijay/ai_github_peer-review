// MongoDB initialization script
db = db.getSiblingDB('ai_github_review');

// Create a user for the application
db.createUser({
  user: 'app_user',
  pwd: 'app_password',
  roles: [
    {
      role: 'readWrite',
      db: 'ai_github_review'
    }
  ]
});

// Create collections with proper indexes
db.createCollection('peerreviewjobstatuses');
db.createCollection('peerreviewresults');

// Create indexes for better performance
db.peerreviewjobstatuses.createIndex(
  { repo: 1, owner: 1, prNumber: 1 }, 
  { unique: true, name: "repo_owner_pr_unique" }
);

db.peerreviewjobstatuses.createIndex(
  { jobStatus: 1 }, 
  { name: "job_status_index" }
);

db.peerreviewresults.createIndex(
  { trackerId: 1 }, 
  { unique: true, name: "tracker_id_unique" }
);

print('MongoDB initialization completed successfully!');
print('Database: ai_github_review');
print('Collections: peerreviewjobstatuses, peerreviewresults');
print('Indexes created for optimal performance');
