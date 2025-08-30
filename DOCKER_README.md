# 🐳 Docker Setup for AI GitHub Peer Review System

This document provides comprehensive instructions for setting up and running the AI GitHub Peer Review System using Docker.

## 🚀 Quick Start

### Prerequisites

- **Docker** (version 20.10 or higher)
- **Docker Compose** (version 2.0 or higher)
- **GitHub Personal Access Token** (for API access)

### One-Command Setup

```bash
# Clone the repository
git clone <your-repo-url>
cd ai_github_peer_review

# Set your GitHub token
export GITHUB_TOKEN=your_github_token_here

# Run the automated setup
./docker-setup.sh
```

That's it! The script will:
- ✅ Check Docker installation
- ✅ Set up environment variables
- ✅ Build and start all services
- ✅ Wait for services to be healthy
- ✅ Pull the required Ollama model
- ✅ Show service status and URLs

## 🏗️ Manual Setup

If you prefer to set up manually or need to customize:

### 1. Set Environment Variables

```bash
# Create .env file
cat > .env << EOF
GITHUB_TOKEN=your_github_token_here
COMPOSE_PROJECT_NAME=ai-github-review
EOF
```

### 2. Start Services

```bash
# Build and start all services
docker-compose up -d

# Or build without cache
docker-compose up -d --build
```

### 3. Wait for Services

```bash
# Check service status
docker-compose ps

# View logs
docker-compose logs -f
```

### 4. Pull Ollama Model

```bash
# Pull the code analysis model
docker-compose exec ollama ollama pull codellama
```

## 🐳 Services Overview

### MongoDB (Port 27017)
- **Purpose**: Database for storing review jobs and results
- **Image**: `mongo:7.0`
- **Data**: Persisted in `mongodb_data` volume
- **Health Check**: Automatic ping every 30s

### Ollama (Port 11434)
- **Purpose**: Local LLM for code analysis
- **Image**: `ollama/ollama:latest`
- **Models**: Automatically pulls `codellama`
- **GPU Support**: NVIDIA GPU acceleration (if available)
- **Data**: Models stored in `ollama_data` volume

### AI Review App (Port 3000)
- **Purpose**: Main application (API + Worker)
- **Image**: Built from local Dockerfile
- **Dependencies**: Waits for MongoDB and Ollama to be healthy
- **Health Check**: HTTP endpoint at `/health`

## 🔧 Configuration Options

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `GITHUB_TOKEN` | Required | GitHub Personal Access Token |
| `DB_CONNECTION_URL` | Auto | MongoDB connection string |
| `OLLAMA_BASE_URL` | Auto | Ollama service URL |
| `POLLING_INTERVAL_SECONDS` | 2 | Worker polling frequency |
| `PORT` | 3000 | Application port |

### Docker Compose Overrides

#### Development Mode
```bash
# Use development configuration
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d
```

**Development Features:**
- Hot reload for source code changes
- Extended polling interval (5 seconds)
- Additional debug ports
- Volume mounts for live code editing

#### Production Mode
```bash
# Use production configuration (default)
docker-compose up -d
```

## 📊 Monitoring & Health Checks

### Service Health
```bash
# Check all services
docker-compose ps

# View health status
docker-compose exec app curl http://localhost:3000/health
docker-compose exec mongodb mongosh --eval "db.adminCommand('ping')"
curl http://localhost:11434/api/tags
```

### Logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f app
docker-compose logs -f mongodb
docker-compose logs -f ollama
```

### Resource Usage
```bash
# Container resource usage
docker stats

# Volume usage
docker system df
```

## 🚀 Deployment

### Production Deployment

1. **Set Production Environment**
```bash
export NODE_ENV=production
export GITHUB_TOKEN=your_production_token
```

2. **Start Services**
```bash
docker-compose up -d
```

3. **Verify Deployment**
```bash
# Check health
curl http://localhost:3000/health

# Test API
curl -X POST http://localhost:3000/analysePr \
  -H "Content-Type: application/json" \
  -d '{"repo":"test","owner":"user","prNumber":1}'
```

### Scaling

```bash
# Scale the application (if needed)
docker-compose up -d --scale app=3

# Scale specific service
docker-compose up -d --scale app=2
```

## 🔍 Troubleshooting

### Common Issues

#### 1. MongoDB Connection Failed
```bash
# Check MongoDB logs
docker-compose logs mongodb

# Restart MongoDB
docker-compose restart mongodb

# Check if port is available
netstat -an | grep 27017
```

#### 2. Ollama Model Not Found
```bash
# Pull model manually
docker-compose exec ollama ollama pull codellama

# Check available models
docker-compose exec ollama ollama list
```

#### 3. Application Won't Start
```bash
# Check application logs
docker-compose logs app

# Verify environment variables
docker-compose exec app env | grep -E "(GITHUB|DB|OLLAMA)"

# Restart application
docker-compose restart app
```

#### 4. Port Conflicts
```bash
# Check port usage
lsof -i :3000
lsof -i :27017
lsof -i :11434

# Stop conflicting services
sudo lsof -ti:3000 | xargs kill -9
```

### Debug Mode

```bash
# Start with debug logging
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up

# Access container shell
docker-compose exec app sh
docker-compose exec mongodb mongosh
docker-compose exec ollama sh
```

## 🧹 Maintenance

### Regular Tasks

```bash
# Update images
docker-compose pull

# Rebuild application
docker-compose build --no-cache app

# Clean up unused resources
docker system prune -f

# Backup MongoDB data
docker-compose exec mongodb mongodump --out /data/backup
```

### Data Persistence

- **MongoDB**: Data stored in `mongodb_data` volume
- **Ollama**: Models stored in `ollama_data` volume
- **Application**: Stateless, no persistent data

### Backup & Restore

```bash
# Backup
docker run --rm -v ai_github_peer_review_mongodb_data:/data -v $(pwd):/backup mongo:7.0 tar czf /backup/mongodb_backup.tar.gz /data

# Restore
docker run --rm -v ai_github_peer_review_mongodb_data:/data -v $(pwd):/backup mongo:7.0 tar xzf /backup/mongodb_backup.tar.gz -C /
```

## 📚 Useful Commands

### Service Management
```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# Restart specific service
docker-compose restart app

# View service status
docker-compose ps
```

### Development
```bash
# Development mode
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d

# View logs in real-time
docker-compose logs -f app

# Execute commands in container
docker-compose exec app npm test
```

### Monitoring
```bash
# Resource usage
docker stats

# Container inspection
docker-compose exec app sh
docker inspect ai-review-app

# Network inspection
docker network ls
docker network inspect ai_github_peer_review_ai-review-network
```

## 🆘 Support

If you encounter issues:

1. **Check logs**: `docker-compose logs -f`
2. **Verify health**: Check health endpoints
3. **Review configuration**: Verify environment variables
4. **Check resources**: Ensure sufficient CPU/memory
5. **Update images**: Pull latest Docker images

## 📝 Notes

- **GPU Support**: Ollama automatically uses NVIDIA GPUs if available
- **Memory Requirements**: Ollama models can be large (2-8GB+)
- **Network**: All services communicate via internal Docker network
- **Security**: Services run as non-root users
- **Updates**: Use `docker-compose pull` to update base images
