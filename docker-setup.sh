#!/bin/bash

# AI GitHub Peer Review System - Docker Setup Script
set -e

echo "🚀 Setting up AI GitHub Peer Review System with Docker..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Docker is installed
check_docker() {
    if ! command -v docker &> /dev/null; then
        print_error "Docker is not installed. Please install Docker first."
        exit 1
    fi
    
    if ! command -v docker-compose &> /dev/null; then
        print_error "Docker Compose is not installed. Please install Docker Compose first."
        exit 1
    fi
    
    print_success "Docker and Docker Compose are installed"
}

# Check if GitHub token is set
check_github_token() {
    if [ -z "$GITHUB_TOKEN" ]; then
        print_warning "GITHUB_TOKEN environment variable is not set"
        echo "Please set your GitHub Personal Access Token:"
        echo "export GITHUB_TOKEN=your_token_here"
        echo ""
        echo "Or create a .env file with:"
        echo "GITHUB_TOKEN=your_token_here"
        echo ""
        read -p "Do you want to continue without setting the token? (y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            exit 1
        fi
    else
        print_success "GitHub token is set"
    fi
}

# Create .env file if it doesn't exist
create_env_file() {
    if [ ! -f .env ]; then
        print_status "Creating .env file..."
        cat > .env << EOF
# GitHub Configuration
GITHUB_TOKEN=${GITHUB_TOKEN:-your_github_token_here}

# Docker Configuration
COMPOSE_PROJECT_NAME=ai-github-review
EOF
        print_success ".env file created"
    else
        print_status ".env file already exists"
    fi
}

# Build and start services
start_services() {
    print_status "Building and starting services..."
    
    # Pull latest images
    docker-compose pull
    
    # Build the application
    docker-compose build --no-cache
    
    # Start services
    docker-compose up -d
    
    print_success "Services started successfully"
}

# Wait for services to be healthy
wait_for_services() {
    print_status "Waiting for services to be healthy..."
    
    # Wait for MongoDB
    print_status "Waiting for MongoDB..."
    timeout=120
    while [ $timeout -gt 0 ]; do
        if docker-compose exec -T mongodb mongosh --eval "db.adminCommand('ping')" > /dev/null 2>&1; then
            print_success "MongoDB is healthy"
            break
        fi
        sleep 5
        timeout=$((timeout - 5))
    done
    
    if [ $timeout -le 0 ]; then
        print_error "MongoDB failed to become healthy"
        exit 1
    fi
    
    # Wait for Ollama
    print_status "Waiting for Ollama..."
    timeout=120
    while [ $timeout -gt 0 ]; do
        if curl -f http://localhost:11434/api/tags > /dev/null 2>&1; then
            print_success "Ollama is healthy"
            break
        fi
        sleep 5
        timeout=$((timeout - 5))
    done
    
    if [ $timeout -le 0 ]; then
        print_error "Ollama failed to become healthy"
        exit 1
    fi
    
    # Wait for application
    print_status "Waiting for application..."
    timeout=120
    while [ $timeout -gt 0 ]; do
        if curl -f http://localhost:3000/health > /dev/null 2>&1; then
            print_success "Application is healthy"
            break
        fi
        sleep 5
        timeout=$((timeout - 5))
    done
    
    if [ $timeout -le 0 ]; then
        print_error "Application failed to become healthy"
        exit 1
    fi
}

# Pull Ollama model
pull_ollama_model() {
    print_status "Pulling Ollama model (codellama)..."
    
    # Wait a bit for Ollama to be fully ready
    sleep 10
    
    # Pull the model
    if docker-compose exec ollama ollama pull codellama; then
        print_success "Model pulled successfully"
    else
        print_warning "Failed to pull model automatically. You may need to pull it manually:"
        echo "docker-compose exec ollama ollama pull codellama"
    fi
}

# Show service status
show_status() {
    print_status "Service Status:"
    docker-compose ps
    
    echo ""
    print_status "Service URLs:"
    echo "  Application: http://localhost:3000"
    echo "  Health Check: http://localhost:3000/health"
    echo "  MongoDB: localhost:27017"
    echo "  Ollama: http://localhost:11434"
    
    echo ""
    print_status "Useful Commands:"
    echo "  View logs: docker-compose logs -f"
    echo "  Stop services: docker-compose down"
    echo "  Restart services: docker-compose restart"
    echo "  View specific service logs: docker-compose logs -f app"
}

# Main execution
main() {
    echo "=========================================="
    echo "  AI GitHub Peer Review System Setup"
    echo "=========================================="
    echo ""
    
    check_docker
    check_github_token
    create_env_file
    start_services
    wait_for_services
    pull_ollama_model
    show_status
    
    echo ""
    print_success "Setup completed successfully! 🎉"
    echo ""
    echo "Your AI GitHub Peer Review System is now running!"
    echo "You can start submitting pull requests for review at: http://localhost:3000"
}

# Run main function
main "$@"
