const { Octokit } = require('@octokit/rest');
require('dotenv').config();

class GitHubService {
  constructor() {
    this.octokit = new Octokit({
      auth: process.env.GITHUB_TOKEN,
    });
  }

  async getPullRequest(owner, repo, prNumber) {
    try {
      const [prResponse, filesResponse] = await Promise.all([
        this.octokit.pulls.get({
          owner,
          repo,
          pull_number: prNumber,
        }),
        this.octokit.pulls.listFiles({
          owner,
          repo,
          pull_number: prNumber,
        }),
      ]);

      return {
        title: prResponse.data.title,
        description: prResponse.data.body || '',
        diff: this.generateDiff(filesResponse.data),
        files: filesResponse.data,
      };
    } catch (error) {
      console.error('Error fetching pull request:', error.message);
      throw new Error(`Failed to fetch pull request: ${error.message}`);
    }
  }

  generateDiff(files) {
    let diff = '';
    files.forEach(file => {
      diff += `File: ${file.filename}\n`;
      diff += `Status: ${file.status}\n`;
      if (file.patch) {
        diff += file.patch + '\n\n';
      }
    });
    return diff;
  }
}

module.exports = GitHubService;
