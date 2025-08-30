# AI GitHub Peer Review System

An intelligent code review system that uses AI to analyze GitHub pull requests and provide detailed feedback on code quality, security, and best practices.

## Features

- **Automated Code Review**: AI-powered analysis of pull request diffs
- **Custom Review Rules**: Configurable guidelines for code quality assessment
- **Real-time Processing**: Background worker processes review jobs asynchronously
- **RESTful API**: Simple HTTP endpoints for job management and result retrieval
- **MongoDB Storage**: Persistent storage of review jobs and results
- **GitHub Integration**: Direct integration with GitHub API for PR data

## Prerequisites

### Option 1: Docker (Recommended)
- **Docker** (version 20.10 or higher)
- **Docker Compose** (version 2.0 or higher)
- **GitHub Personal Access Token**

### Option 2: Local Setup
- **Node.js** (v16 or higher)
- **MongoDB** (running locally or accessible via connection string)
- **Ollama** (with a code analysis model like `codellama`)
- **GitHub Personal Access Token**

## Installation

### Option 1: Docker Setup (Recommended)

1. **Clone the repository:**
```bash
git clone <repository-url>
cd ai_github_peer_review
```

2. **Set your GitHub token:**
```bash
export GITHUB_TOKEN=your_github_token_here
```

3. **Run the automated setup:**
```bash
./docker-setup.sh
```

That's it! The script will automatically:
- Set up MongoDB, Ollama, and the application
- Pull the required AI model
- Start all services
- Verify everything is working

**For detailed Docker instructions, see [DOCKER_README.md](DOCKER_README.md)**

### Option 2: Local Setup

1. **Clone the repository:**
```bash
git clone <repository-url>
cd ai_github_peer_review
```

2. **Install dependencies:**
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.example .env
```

Edit the `.env` file with your configuration:
```env
# Database Configuration
DB_CONNECTION_URL=mongodb://localhost:27017/ai_github_review

# Server Configuration
PORT=3000

# GitHub Configuration
GITHUB_TOKEN=your_github_token_here

# Worker Configuration
POLLING_INTERVAL_SECONDS=2

# Ollama Configuration
OLLAMA_BASE_URL=http://localhost:11434
```

4. Start Ollama and pull a code analysis model:
```bash
# Start Ollama (if not already running)
ollama serve

# Pull a code analysis model
ollama pull codellama
```

## Usage

### Starting the Application

The server and AI worker are now combined and can be started with a single command:

**Production mode:**
```bash
npm start
```

**Development mode (with auto-reload):**
```bash
npm run dev
```

### Alternative: Separate Mode (Legacy)

If you prefer to run the server and worker separately:

**Server only:**
```bash
npm run start:combined
# or for development
npm run dev:combined
```

**Worker only (in separate terminal):**
```bash
npm run worker
# or for development
npm run dev:worker
```

### API Endpoints

#### 1. Create Review Job
**POST** `/analysePr`

Request body:
```json
{
  "repo": "my-repository",
  "owner": "my-username",
  "prNumber": 123
}
```

Response:
```json
{
  "taskId": "507f1f77bcf86cd799439011",
  "status": "open",
  "message": "Review job created/found successfully"
}
```

#### 2. Check Job Status
**GET** `/status/:taskId`

Response:
```json
{
  "taskId": "507f1f77bcf86cd799439011",
  "status": "processing",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

#### 3. Get Review Results
**GET** `/results/:taskId`

Response (if completed):
```json
{
  "taskId": "507f1f77bcf86cd799439011",
  "status": "completed",
  "results": {
    "files": [
      {
        "name": "main.py",
        "issues": [
          {
            "type": "style",
            "line": 15,
            "description": "Line too long",
            "suggestion": "Break line into multiple lines"
          },
          {
            "type": "bug",
            "line": 23,
            "description": "Potential null pointer",
            "suggestion": "Add null check"
          }
        ]
      }
    ],
    "summary": {
      "total_files": 1,
      "total_issues": 2,
      "critical_issues": 1
    }
  }
}
```

Response (if in progress):
```json
{
  "taskId": "507f1f77bcf86cd799439011",
  "status": "processing",
  "message": "In Progress"
}
```

## Custom Rules

You can customize the code review rules by editing the `rules/custom-rules.txt` file. The AI will use these rules when analyzing pull requests.

## Architecture

### Components

1. **Main Application** (`src/server.js`): Combined Express.js server and AI worker
2. **AI Worker** (`src/worker.js`): Background process that polls for jobs and processes them
3. **Models** (`src/models/`): MongoDB schemas for data persistence
4. **Services** (`src/services/`): Business logic for GitHub and Ollama integration
5. **Routes** (`src/api/routes.js`): API endpoint definitions

### Data Flow

1. Client submits PR for review via `/analysePr`
2. Job is created in database with status 'open'
3. Worker polls database every 2 seconds for 'open' jobs
4. Worker claims job and updates status to 'processing'
5. Worker fetches PR data from GitHub
6. Worker sends code diff to Ollama for analysis
7. Results are parsed and stored in database
8. Job status is updated to 'completed'
9. Client can retrieve results via `/results/:taskId`

## Configuration

### Environment Variables

- `DB_CONNECTION_URL`: MongoDB connection string
- `PORT`: Server port (default: 3000)
- `GITHUB_TOKEN`: GitHub Personal Access Token
- `POLLING_INTERVAL_SECONDS`: Worker polling interval (default: 2)
- `OLLAMA_BASE_URL`: Ollama server URL (default: http://localhost:11434)

### Custom Rules

Edit `rules/custom-rules.txt` to customize the AI's review criteria. The file should contain plain text guidelines that will be included in the prompt sent to the LLM.

## Troubleshooting

### Common Issues

1. **MongoDB Connection Error**: Ensure MongoDB is running and the connection URL is correct
2. **GitHub API Errors**: Verify your GitHub token has the necessary permissions
3. **Ollama Connection Error**: Make sure Ollama is running and the model is available
4. **Worker Not Processing Jobs**: Check that the worker is running and can connect to the database

### Logs

The application provides detailed logging for debugging:
- Server logs show API requests and database operations
- Worker logs show job processing status and any errors
- Check the console output for detailed error messages

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.
