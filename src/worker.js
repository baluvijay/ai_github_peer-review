const cron = require('node-cron');
const fs = require('fs').promises;
const path = require('path');
require('dotenv').config();

const { connectDB } = require('./services/database');
const PeerReviewJobStatus = require('./models/PeerReviewJobStatus');
const PeerReviewResult = require('./models/PeerReviewResult');
const GitHubService = require('./services/github');
const OllamaService = require('./services/ollama');

class AIWorker {
  constructor() {
    this.githubService = new GitHubService();
    this.ollamaService = new OllamaService();
    this.isRunning = false;
  }

  async start() {
    try {
      await connectDB();
      console.log('AI Worker started successfully');
      
      // Schedule the job to run every 2 seconds
      cron.schedule(`*/${process.env.POLLING_INTERVAL_SECONDS || 2} * * * * *`, async () => {
        if (!this.isRunning) {
          await this.processNextJob();
        }
      });
    } catch (error) {
      console.error('Failed to start AI Worker:', error);
      process.exit(1);
    }
  }

  async processNextJob() {
    try {
      this.isRunning = true;

      // Find and claim an 'open' job atomically
      const job = await PeerReviewJobStatus.findOneAndUpdate(
        { jobStatus: 'open' },
        { new: true }
      );

      if (!job) {
        this.isRunning = false;
        return; // No jobs to process
      }

      console.log(`Processing job: ${job._id} for PR #${job.prNumber} in ${job.owner}/${job.repo}`);

      try {
        // Process the job
        await this.processJob(job);
        
        // Mark as completed
        await PeerReviewJobStatus.findByIdAndUpdate(job._id, { jobStatus: 'completed' });
        console.log(`Job ${job._id} completed successfully`);
        
      } catch (error) {
        console.error(`Job ${job._id} failed:`, error);
        await PeerReviewJobStatus.findByIdAndUpdate(job._id, { jobStatus: 'failed' });
      }

    } catch (error) {
      console.error('Error in processNextJob:', error);
    } finally {
      this.isRunning = false;
    }
  }

  async processJob(job) {
    try {
      // 1. Fetch PR context from GitHub
      const prContext = await this.githubService.getPullRequest(job.owner, job.repo, job.prNumber);
      
      // 2. Load custom rules
      const customRules = await this.loadCustomRules();
      
      // 3. Prepare LLM prompt
      const prompt = this.buildPrompt(customRules, prContext);
       
      // 4. Analyze code with Ollama
      //can take in a config driven approach here to shuffle between different llms
      const analysisResult = await this.ollamaService.analyzeCodeChunks(prompt, prContext.diff);
      
      // 5. Parse and format results
      const formattedResults = this.parseAndFormatResults(analysisResult, prContext.files);
      
      // 6. Save results to database
      await PeerReviewResult.create({
        trackerId: job._id,
        results: formattedResults
      });

    } catch (error) {
      console.error(`Error processing job ${job._id}:`, error);
      throw error;
    }
  }

  async loadCustomRules() {
    try {
      const rulesPath = path.join(__dirname, '..', 'rules', 'custom-rules.txt');
      const rules = await fs.readFile(rulesPath, 'utf8');
      return rules.trim();
    } catch (error) {
      console.warn('Could not load custom rules file, using default rules');
      return 'Focus on code quality, security, and best practices.';
    }
  }

  buildPrompt(customRules, context) {
    return `You are an expert AI code reviewer. Analyze the provided code diffs based on the following rules and pull request context. Identify potential bugs, style issues, and security vulnerabilities. Provide your response ONLY in a valid JSON format that looks like this example: { "files": [ { "name": "path/to/file.js", "issues": [ { "type": "bug", "line": 42, "description": "Null pointer exception possible here.", "suggestion": "Add a check for 'variable !== null' before using it." } ] } ] }

Custom Rules: ${customRules}

Pull Request Context: 
Title: ${context.title} 
Description: ${context.description}

Now, analyze the following code diff: \`\`\`diff ${context.diff} \`\`\``;
  }

  parseAndFormatResults(analysisResult, files) {
    try {
      // Try to parse the JSON response from Ollama
      const parsed = JSON.parse(analysisResult);
      
      // Calculate summary statistics
      const summary = this.calculateSummary(parsed.files || []);
      
      return {
        files: parsed.files || [],
        summary
      };
    } catch (error) {
      console.warn('Failed to parse Ollama response as JSON, creating fallback result');
      
      // Fallback: create a basic result structure
      const fallbackFiles = files.map(file => ({
        name: file.filename,
        issues: [{
          type: 'analysis',
          line: 1,
          description: 'Code analysis completed',
          suggestion: 'Review the raw analysis output'
        }]
      }));

      return {
        files: fallbackFiles,
        summary: {
          total_files: files.length,
          total_issues: files.length,
          critical_issues: 0
        },
        raw_analysis: analysisResult
      };
    }
  }

  calculateSummary(files) {
    let totalIssues = 0;
    let criticalIssues = 0;

    files.forEach(file => {
      if (file.issues) {
        totalIssues += file.issues.length;
        criticalIssues += file.issues.filter(issue => 
          issue.type === 'bug' || issue.type === 'security'
        ).length;
      }
    });

    return {
      total_files: files.length,
      total_issues: totalIssues,
      critical_issues: criticalIssues
    };
  }
}

module.exports = AIWorker;
