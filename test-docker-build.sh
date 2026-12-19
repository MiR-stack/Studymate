#!/bin/bash

# Test Docker builds locally before deploying
# Usage: ./test-docker-build.sh

set -e

echo "🧪 Testing Docker builds locally..."
echo ""

# Test API build
echo "📦 Building API..."
cd api
docker build -t studymate-api-test .
echo "✅ API build successful!"
echo ""

# Test Client build
echo "📦 Building Client..."
cd ../client
docker build --build-arg VITE_API_URL=http://localhost:3001 -t studymate-client-test .
echo "✅ Client build successful!"
echo ""

echo "🎉 All builds completed successfully!"
echo ""
echo "To test locally:"
echo "  docker run -p 3001:3001 studymate-api-test"
echo "  docker run -p 3000:3000 studymate-client-test"
