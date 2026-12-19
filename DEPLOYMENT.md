# Deploying Studymate to Oracle Cloud with Coolify

This guide walks you through deploying your Studymate application (API + Client + Database) to Oracle Cloud using Coolify.

## Prerequisites

1. **Oracle Cloud Account** with a compute instance running
2. **Coolify installed** on your Oracle instance ([Installation Guide](https://coolify.io/docs/installation))
3. **Domain name** (optional but recommended) pointed to your Oracle instance IP
4. **Git repository** (GitHub, GitLab, etc.) with your code
5. **OAuth credentials** (Google and/or Facebook)

## Architecture

Your deployment will consist of:

- **PostgreSQL Database** (managed by Coolify)
- **API Service** (Bun + Hono backend on port 3001)
- **Client Service** (TanStack Start SSR frontend on port 3000)

## Step 1: Prepare Your Oracle Cloud Instance

### 1.1 Set up the instance

```bash
# SSH into your Oracle instance
ssh ubuntu@<your-oracle-ip>

# Update system
sudo apt update && sudo apt upgrade -y

# Configure firewall rules in Oracle Cloud Console:
# - Open port 80 (HTTP) - for reverse proxy
# - Open port 443 (HTTPS) - for reverse proxy
# - Open port 3000 (Client SSR server)
# - Open port 3001 (API - optional, can be internal only)
# - Open port 8000 (Coolify dashboard)
```

### 1.2 Install Coolify

```bash
curl -fsSL https://cdn.coolify.io/install.sh | bash
```

After installation, access Coolify at: `http://<your-oracle-ip>:8000`

## Step 2: Push Code to Git Repository

Make sure your code is pushed to a Git repository with the Dockerfiles included:

```bash
# In your project root
git add .
git commit -m "Add Docker configuration for deployment"
git push origin main
```

## Step 3: Deploy Database in Coolify

1. **Log into Coolify** dashboard
2. Click **+ Add Resource** → **Database** → **PostgreSQL**
3. Configure:
   - **Name**: `studymate-postgres`
   - **Version**: `16-alpine`
   - **Database Name**: `studymate`
   - **Username**: `postgres`
   - **Password**: Generate a strong password (save this!)
4. Click **Deploy**
5. **Save the connection details** - you'll need the internal hostname

The database will be accessible internally as: `postgresql://postgres:<password>@studymate-postgres:5432/studymate`

## Step 4: Deploy API Service

1. Click **+ Add Resource** → **Application** → **Public Repository**
2. Configure:
   - **Git Repository**: `https://github.com/yourusername/studymate.git`
   - **Branch**: `main`
   - **Build Pack**: `Dockerfile`
   - **Dockerfile Location**: `api/Dockerfile`
   - **Port**: `3001`
   - **Name**: `studymate-api`

3. **Environment Variables** - Add these in the Environment tab:

   ```env
   PORT=3001
   NODE_ENV=production
   DATABASE_URL=postgresql://postgres:<your-db-password>@studymate-postgres:5432/studymate
   JWT_SECRET=<generate-32-char-random-string>
   JWT_EXPIRES_IN=7d
   FRONTEND_URL=https://yourdomain.com
   API_URL=https://api.yourdomain.com
   GOOGLE_CLIENT_ID=<your-production-google-client-id>
   GOOGLE_CLIENT_SECRET=<your-production-google-client-secret>
   FACEBOOK_APP_ID=<your-facebook-app-id>
   FACEBOOK_APP_SECRET=<your-facebook-app-secret>
   ```

4. **Post-deployment Commands** - Add database migration:
   - In the Scripts section, add a **Post-deployment Command**:
     ```bash
     cd /app && bun run db:migrate
     ```

5. Click **Deploy**

## Step 5: Deploy Client Service

1. Click **+ Add Resource** → **Application** → **Public Repository**
2. Configure:
   - **Git Repository**: Same repository
   - **Branch**: `main`
   - **Build Pack**: `Dockerfile`
   - **Base Directory**: `client` (required so Docker copies `client/package.json`, not the repo root)
   - **Dockerfile Location**: `Dockerfile` (inside the base directory)
   - **Port**: `3000`
   - **Name**: `studymate-client`
   - Do **not** enable **Is it a static site?** — this is an SSR server, not a `dist/` SPA

3. **Environment Variables** — mark `VITE_API_URL` as **available at build time** (Vite inlines it during `bun run build`):

   ```env
   VITE_API_URL=https://api.yourdomain.com
   PORT=3000
   NODE_ENV=production
   HOST=0.0.0.0
   NITRO_PRESET=node-server
   ```

4. **Domain Configuration**:
   - Add your domain (e.g., `studymate.yourdomain.com`)
   - Enable **SSL/TLS** (Coolify auto-provisions Let's Encrypt)

5. Click **Deploy**

## Step 6: Configure OAuth Callback URLs

Update your OAuth provider settings with production URLs:

### Google OAuth Console

Create a **Web application** OAuth client (not iOS/Android/Desktop) for production. Do not reuse the local client's ID/secret.

1. Go to [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials)
2. Open the **production** OAuth 2.0 Client
3. **Authorized JavaScript origins** (no path, no trailing slash):
   ```
   https://yourdomain.com
   https://api.yourdomain.com
   ```
4. **Authorized redirect URIs** — this must be the **API** callback, not the React `/auth/callback` page:
   ```
   https://api.yourdomain.com/api/auth/google/callback
   ```
   Match exactly: `https` (not `http`), no trailing slash, no `:3001` port unless that is really in the public URL.
5. Put this client's ID and secret in the **API** Coolify env vars, then restart the API.
6. Confirm Coolify API logs contain: `[oauth] Google redirect_uri: https://api.yourdomain.com/api/auth/google/callback`

### Facebook Developers

1. Go to [Facebook Developers](https://developers.facebook.com/)
2. Navigate to your app settings → Facebook Login
3. Add OAuth redirect URI:
   ```
   https://api.yourdomain.com/api/auth/facebook/callback
   ```

## Step 7: Configure Domains (Optional but Recommended)

For better organization, use subdomains:

- **Client**: `https://studymate.yourdomain.com` (or just `yourdomain.com`)
- **API**: `https://api.studymate.yourdomain.com`

In Coolify:

1. Go to each service
2. Click **Domains** tab
3. Add your domain
4. Enable **Generate SSL Certificate**
5. Update your DNS records to point to your Oracle instance IP

## Step 8: Verify Deployment

### Check API

```bash
curl https://api.yourdomain.com/api/health
```

### Check Client

Visit `https://studymate.yourdomain.com` in your browser

### Check Database Connection

Coolify provides logs for each service. Check API logs to ensure database connection is successful.

## Coolify-Specific Tips

### 1. Using Private Git Repositories

If your repo is private:

1. In Coolify, go to **Sources** → **Add Source**
2. Connect your GitHub/GitLab account
3. Coolify will have access to private repos

### 2. Auto-Deploy on Git Push

Enable **Automatic Deployment**:

1. Go to service settings
2. Enable **Watch Git Repository**
3. Coolify will auto-deploy on new commits

### 3. Environment Variable Management

- Store secrets in Coolify's environment variable manager
- Use different values for staging/production
- Never commit secrets to Git

### 4. Database Backups

Coolify provides automatic PostgreSQL backups:

1. Go to database settings
2. Enable **Scheduled Backups**
3. Configure frequency and retention

### 5. Monitoring & Logs

- Access real-time logs in Coolify dashboard
- Set up health checks for auto-restart
- Configure notifications (email, Discord, Slack)

### 6. Resource Management

Oracle Cloud free tier provides:

- 2 VM instances (ARM-based)
- 24GB RAM total
- 200GB storage

Allocate resources appropriately:

- Database: 2GB RAM
- API: 1GB RAM
- Client: 512MB RAM

### 7. Scaling

For production traffic:

1. Upgrade Oracle instance size
2. Use Coolify's **Horizontal Scaling** (multiple containers)
3. Add load balancer in Coolify

## Troubleshooting

### API can't connect to database

- Check `DATABASE_URL` environment variable
- Ensure database service name matches connection string
- Verify database is running in Coolify dashboard

### OAuth redirects failing (`Error 400: redirect_uri_mismatch`)

Google compares the `redirect_uri` the API sends with the list on **that** OAuth client. Local works because localhost is registered on the local client.

- Set **API** env `API_URL` to the public API origin (same host the browser uses), no trailing slash
- Put the **production** `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` on the API service (not the local ones)
- In Google Console, add exactly `{API_URL}/api/auth/google/callback` — not the frontend URL
- `FRONTEND_URL` is only where users return after Google; it is not the Google redirect URI
- After saving Google Console URIs, wait a few minutes, then restart the API
- Check CORS if the browser never reaches Google; that is a separate issue from `redirect_uri_mismatch`

### Build failures

- Check Coolify build logs
- Verify Dockerfiles work locally first:
  ```bash
  cd api
  docker build -t studymate-api .
  docker run -p 3001:3001 studymate-api
  ```

### Client not connecting to API

- Check `VITE_API_URL` build-time variable
- Verify CORS is configured for your domain in API
- Check browser console for errors

### Client loads but CSS/JS is missing (unstyled page)

This is usually a hashed stylesheet 404, not a Tailwind bug.

- Confirm **Base Directory** is `client` and the app is **not** marked as a static site
- Redeploy after the `node-server` Nitro preset change so `/assets/*.css` is served from `.output/public`
- In DevTools → Network, a `/assets/styles-*.css` request should be `200` with `content-type: text/css`. `404` or `text/html` means the proxy is falling back to the HTML shell
- `VITE_API_URL` must be a **build-time** env/arg in Coolify, not runtime-only

## Production Checklist

- [ ] Strong `JWT_SECRET` (min 32 characters)
- [ ] Database password is secure
- [ ] SSL/TLS enabled for all services
- [ ] OAuth callback URLs updated for production
- [ ] Environment variables set correctly
- [ ] Database backups configured
- [ ] Health checks enabled
- [ ] Monitoring/alerts configured
- [ ] Domain DNS records pointing to Oracle IP
- [ ] Firewall rules configured in Oracle Cloud
- [ ] Rate limiting enabled (consider adding to API)

## Alternative: Docker Compose Deployment

If you prefer to manage Docker yourself instead of using Coolify's interface, see `docker-compose.production.yml` in the project root.

## Need Help?

- **Coolify Docs**: https://coolify.io/docs
- **Oracle Cloud Docs**: https://docs.oracle.com/en-us/iaas/
- **Bun Deployment**: https://bun.sh/guides/runtime/docker

---

## Quick Reference: Environment Variables

### API (.env)

```env
PORT=3001
NODE_ENV=production
DATABASE_URL=postgresql://postgres:<password>@studymate-postgres:5432/studymate
JWT_SECRET=<min-32-chars>
JWT_EXPIRES_IN=7d
FRONTEND_URL=https://yourdomain.com
API_URL=https://api.yourdomain.com
GOOGLE_CLIENT_ID=xxx
GOOGLE_CLIENT_SECRET=xxx
FACEBOOK_APP_ID=xxx
FACEBOOK_APP_SECRET=xxx
```

### Client (.env)

```env
VITE_API_URL=https://api.yourdomain.com
```
