#!/bin/bash

# Studymate Production Deployment Script
# Usage: ./deploy.sh

set -e

echo "🚀 Starting Studymate Deployment..."

# Check if .env.production exists
if [ ! -f .env.production ]; then
    echo "❌ Error: .env.production file not found!"
    echo "Please copy .env.production.example to .env.production and fill in your values."
    exit 1
fi

# Load environment variables
export $(cat .env.production | xargs)

# Check required environment variables
required_vars=("POSTGRES_PASSWORD" "JWT_SECRET" "FRONTEND_URL" "GOOGLE_CLIENT_ID" "GOOGLE_CLIENT_SECRET")
for var in "${required_vars[@]}"; do
    if [ -z "${!var}" ]; then
        echo "❌ Error: $var is not set in .env.production"
        exit 1
    fi
done

echo "✅ Environment variables validated"

# Pull latest code
echo "📥 Pulling latest code..."
git pull origin main

# Stop existing containers
echo "🛑 Stopping existing containers..."
docker compose -f docker-compose.production.yml down

# Build and start services
echo "🏗️  Building and starting services..."
docker compose -f docker-compose.production.yml up -d --build

# Wait for database to be ready
echo "⏳ Waiting for database to be ready..."
sleep 10

# Check service health
echo "🏥 Checking service health..."
docker compose -f docker-compose.production.yml ps

# Show logs
echo "📋 Recent logs:"
docker compose -f docker-compose.production.yml logs --tail=50

echo "✅ Deployment complete!"
echo ""
echo "🌐 Services:"
echo "   - Client: http://localhost"
echo "   - API: http://localhost:3001"
echo ""
echo "📊 To view logs: docker compose -f docker-compose.production.yml logs -f"
echo "🛑 To stop: docker compose -f docker-compose.production.yml down"
