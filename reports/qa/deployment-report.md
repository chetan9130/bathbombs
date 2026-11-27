# Deployment and Rollback Report

**Environment:** Hostinger VPS (Production / Staging)  
**Host IP:** `177.7.41.135`  
**Web Server:** Nginx (reverse proxy, SSL termination via Let's Encrypt)  
**Process Manager:** PM2 (`ecosystem.config.js`)  
**Backend Service:** `ilovesurprises-backend` (`/var/www/ilovesurprises-backend`)  
**Frontend Static Build:** `ilovesurprises-frontend` (`/var/www/ilovesurprises-frontend/dist`)  

---

## 1. Automated CI/CD Workflows (`.github/workflows/`)

The repository includes GitHub Actions workflows for continuous deployment:
1. **`deploy-backend.yml`:**
   - Validates deployment secrets (`VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`).
   - Fetches and resets to `origin/master`.
   - Runs `npm ci`, `npx prisma generate`, and `npm run build`.
   - Executes zero-downtime reload via `pm2 reload ecosystem.config.js --update-env`.
2. **`deploy-frontend.yml`:**
   - Fetches latest code on VPS.
   - Runs `npm ci` and `npm run build` (`vite build`).
   - Reloads Nginx reverse proxy via `sudo systemctl reload nginx`.

---

## 2. Standard Deployment Runbook

### Pre-Deployment Checks:
1. Verify TypeScript compiles cleanly:
   ```bash
   npm --prefix backend run build
   npm --prefix frontend run build
   ```
2. Check database migrations:
   ```bash
   npx prisma migrate status
   ```
3. Verify environment variables in `backend/.env`:
   - `STRIPE_SECRET_KEY` & `STRIPE_WEBHOOK_SECRET`
   - `RESEND_API_KEY` (or SMTP credentials)
   - `DATABASE_URL` & `DIRECT_URL`
   - `JWT_SECRET`

### Deployment Steps:
1. Commit and push tested changes to `origin/master`.
2. Trigger deployment workflow or run on VPS:
   ```bash
   # Backend
   cd /var/www/ilovesurprises-backend
   git pull origin master
   npm install --production=false
   npx prisma generate
   npm run build
   pm2 reload ilovesurprises-backend

   # Frontend
   cd /var/www/ilovesurprises-frontend
   git pull origin master
   npm install
   npm run build
   sudo systemctl reload nginx
   ```

---

## 3. Rollback Procedure

If a post-deployment defect or regression is detected:
1. **PM2 Process Rollback:**
   ```bash
   cd /var/www/ilovesurprises-backend
   git checkout HEAD~1
   npm run build
   pm2 reload ilovesurprises-backend
   ```
2. **Nginx Frontend Rollback:**
   ```bash
   cd /var/www/ilovesurprises-frontend
   git checkout HEAD~1
   npm run build
   sudo systemctl reload nginx
   ```
3. **Database Safeguard:**
   No destructive column removals or irreversible drops are executed. All migrations maintain backward compatibility.

