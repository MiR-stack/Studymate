# Test Docker builds locally before deploying
# Usage: .\test-docker-build.ps1

Write-Host "🧪 Testing Docker builds locally..." -ForegroundColor Cyan
Write-Host ""

# Check if Docker is running
try {
    docker info | Out-Null
} catch {
    Write-Host "❌ Docker is not running. Please start Docker Desktop first." -ForegroundColor Red
    exit 1
}

# Test API build
Write-Host "📦 Building API..." -ForegroundColor Yellow
Push-Location api
try {
    docker build -t studymate-api-test .
    Write-Host "✅ API build successful!" -ForegroundColor Green
    Write-Host ""
} catch {
    Write-Host "❌ API build failed!" -ForegroundColor Red
    Pop-Location
    exit 1
}
Pop-Location

# Test Client build
Write-Host "📦 Building Client..." -ForegroundColor Yellow
Push-Location client
try {
    docker build --build-arg VITE_API_URL=http://localhost:3001 -t studymate-client-test .
    Write-Host "✅ Client build successful!" -ForegroundColor Green
    Write-Host ""
} catch {
    Write-Host "❌ Client build failed!" -ForegroundColor Red
    Pop-Location
    exit 1
}
Pop-Location

Write-Host "🎉 All builds completed successfully!" -ForegroundColor Green
Write-Host ""
Write-Host "📋 Next steps:" -ForegroundColor Cyan
Write-Host ""
Write-Host "To test the API locally:" -ForegroundColor White
Write-Host "  docker run -p 3001:3001 --env-file api/.env studymate-api-test" -ForegroundColor Gray
Write-Host ""
Write-Host "To test the Client locally:" -ForegroundColor White
Write-Host "  docker run -p 3000:3000 studymate-client-test" -ForegroundColor Gray
Write-Host ""
Write-Host "To run full stack with docker-compose:" -ForegroundColor White
Write-Host "  docker-compose -f docker-compose.production.yml up" -ForegroundColor Gray
Write-Host ""
Write-Host "To view running containers:" -ForegroundColor White
Write-Host "  docker ps" -ForegroundColor Gray
Write-Host ""
Write-Host "To stop and remove test containers:" -ForegroundColor White
Write-Host "  docker stop studymate-api-test studymate-client-test" -ForegroundColor Gray
Write-Host "  docker rm studymate-api-test studymate-client-test" -ForegroundColor Gray
