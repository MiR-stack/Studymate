# Docker Setup for Studymate

## PostgreSQL Database

This project uses Docker to run PostgreSQL locally.

### Prerequisites

- Docker Desktop installed and running on Windows

### Quick Start

**Start the database:**
```bash
docker-compose up -d
```

**Stop the database:**
```bash
docker-compose down
```

**Stop and remove all data:**
```bash
docker-compose down -v
```

### Useful Commands

**Check if PostgreSQL is running:**
```bash
docker ps
```

**View PostgreSQL logs:**
```bash
docker-compose logs postgres
```

**Follow logs in real-time:**
```bash
docker-compose logs -f postgres
```

**Connect to PostgreSQL CLI:**
```bash
docker exec -it studymate-postgres psql -U postgres -d studymate
```

**Restart PostgreSQL:**
```bash
docker-compose restart postgres
```

### Database Connection Details

The PostgreSQL instance is configured with:
- **Host:** `localhost`
- **Port:** `5432`
- **Database:** `studymate`
- **Username:** `postgres`
- **Password:** `postgres`

This matches your `.env` configuration:
```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/studymate
```

### Troubleshooting

**Port 5432 already in use:**
```bash
# Find what's using the port
netstat -ano | findstr :5432

# Stop the Docker container
docker-compose down

# Or change the port in docker-compose.yml to something like 5433:5432
```

**Database not connecting:**
1. Check if Docker Desktop is running
2. Check if the container is running: `docker ps`
3. Check container logs: `docker-compose logs postgres`
4. Wait for healthcheck to pass (10-30 seconds after start)

**Reset everything:**
```bash
docker-compose down -v
docker-compose up -d
```
