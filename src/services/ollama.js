const axios = require('axios');
require('dotenv').config();

class OllamaService {
  constructor() {
    this.baseURL = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
    this.model = 'codellama'; // Default model, can be configured
  }

  async analyzeCode(prompt, codeDiff) {
    try {
      const fullPrompt = `${prompt}\n\nCode Diff:\n\`\`\`diff\n${codeDiff}\n\`\`\``;
      
      const response = await axios.post(`${this.baseURL}/api/generate`, {
        model: this.model,
        prompt: fullPrompt,
        stream: false,
        options: {
          temperature: 0.1,
          top_p: 0.9,
        }
      });

      return response.data.response;
    } catch (error) {
      console.error('Error calling Ollama:', error.message);
      throw new Error(`Failed to analyze code with Ollama: ${error.message}`);
    }
  }

  async analyzeCodeChunks(prompt, codeDiff, chunkSize = 1000) {
    try {
      // Split the diff into chunks if it's too large
      const chunks = this.chunkDiff(codeDiff, chunkSize);
      const results = [];

      for (const chunk of chunks) {
        const result = await this.analyzeCode(prompt, chunk);
        results.push(result);
      }

      return this.mergeResults(results);
    } catch (error) {
      console.error('Error analyzing code chunks:', error.message);
      throw error;
    }
  }

  chunkDiff(diff, chunkSize) {
    const lines = diff.split('\n');
    const chunks = [];
    
    for (let i = 0; i < lines.length; i += chunkSize) {
      chunks.push(lines.slice(i, i + chunkSize).join('\n'));
    }
    
    return chunks;
  }

  mergeResults(results) {
    // Simple merging strategy - can be enhanced based on needs
    return results.join('\n\n');
  }
}

module.exports = OllamaService;
