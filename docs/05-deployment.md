# Deploy to Linux with Docker or LiteCI/CD

## Before changing a running service

Record the active commit, database URL location, storage mount and domain. Back up the database and the entire data directory at a consistent point. For SQLite stop writers before copying the database and any journal files. For PostgreSQL use a database backup and test restoration. Keep secrets outside Git.

The [Dockerfile](../Dockerfile) targets Linux amd64. It builds React with Node 24, installs Python 3.12 and the [Blender 5.1.2 Linux archive](https://www.blender.org/download/release/Blender5.1/blender-5.1.2-linux-x64.tar.xz/), and verifies the archive checksum. A single non-root service serves React and the API. No Blender desktop or GPU is required for the sample export.

## Docker Compose

Run at the repository root. Set a stable JWT secret in the deployment secret store or a private root .env file. Generate it once with `python -c "import secrets; print(secrets.token_urlsafe(48))"`. Rotating it invalidates active tokens.

```sh
docker compose config --quiet
docker compose up -d --build
docker compose ps
curl -fsS http://127.0.0.1:8000/api/health
docker compose logs --tail 100 web
# Fresh database only
docker compose exec web python create_admin.py
```

Compose binds to loopback for a reverse proxy. Terminate HTTPS at the proxy and route all paths to port 8000 without stripping /api. Configure upload body limits above the largest permitted request including multipart overhead. Allow inspection requests enough time to finish. Avoid publicly serving the storage volume.

## LiteCI/CD settings

Build using the repository root and Dockerfile. Keep the image start command, expose port 8000 and set the health endpoint to `/api/health`. Mount persistent storage at /data writable by UID 10001. Use one replica and one Uvicorn worker initially. Supply these runtime values explicitly when deploying the image outside Compose.

| Variable | Expected setting |
|---|---|
| DATABASE_URL | Provisioned PostgreSQL URL such as `postgresql://user:encoded-password@db:5432/dnf` or `sqlite:////data/dnf.db` for a single local instance |
| JWT_SECRET | Stable random application secret |
| DNF_DATA_DIR | /data in the image |
| BLENDER_PATH | /opt/blender/blender in the image |
| BLENDER_TIMEOUT | 180 seconds by default per process |
| BLENDER_WORKERS | 1 by default, raise only after measuring peak memory |
| CORS_ALLOWED_ORIGINS | Same-origin deployment needs no additional origins. For separate frontends use comma-separated exact origins. |

The image expects fresh storage or restored data. It excludes repository samples, local databases, logs, .env files and generated models. On migration copy the existing templates, generated, cache and backend/uploads directories into /data/templates, /data/generated, /data/cache and /data/uploads. Keep product IDs aligned with the restored database. Never overwrite an existing volume with demo data.

For separate services use `uvicorn main:app --host 0.0.0.0 --port 8000` in backend, install Blender there, set the frontend build variable VITE_API_URL to the external API address, and configure SPA fallback on the web host. The combined Docker image uses `server:app` and builds VITE_API_URL as /api.

## Separate LiteCI/CD backend with Blender

If the frontend already calls endpoints such as /auth/login and /blender/jobs directly, keep the current API prefix. Use a Docker build with repository root context, root Dockerfile and build target **backend**. A Python-only build installing requirements.txt does not install Blender. The equivalent build command is:

```sh
docker build --target backend -t dnf-backend .
```

Use the target's default command (`uvicorn main:app --host 0.0.0.0 --port 8000`), port 8000 and health path /health. The final default target remains the combined app with /api/health. If the platform has no target option, build the combined image and override its start command and health path with the backend values.

Keep existing database and JWT settings. Before redeploying, back up and persist the existing templates, uploads, generated files and any local database. Set DNF_DATA_DIR to the restored storage root. Do not mount over /opt/blender or /app/blender. Set BLENDER_PATH to /opt/blender/blender. Run these checks inside the **backend container** as the service user:

```sh
printf 'BLENDER_PATH=%s\n' "$BLENDER_PATH"
command -v blender || true
/opt/blender/blender --background --factory-startup --disable-autoexec --version
test -r /app/blender/generate_model.py && test -r /app/blender/inspect_template.py && echo "Scripts available"
```

If the version check succeeds on the current service, setting BLENDER_PATH and restarting may be sufficient. If the file is missing, rebuild with the Blender-enabled Dockerfile. An environment variable alone cannot install the executable. After redeploying, change an exposed value and generate a fresh preview. A successful GET on a job only confirms that its status was retrieved.

## Acceptance and rollback

Check /api/health, /api/openapi.json, direct page refresh, login, product photos, an actual template upload, a changed preview, quote PDF access and persistence after restarting. Health checks verify database connectivity. They do not run Blender. Check disk space and logs during a representative export. Review obsolete job records, inactive template versions and cached GLBs before cleanup. Preserve quote PDFs.

If acceptance fails, retain the error logs and deploy the previous image against compatible storage. Restore matching database and file backups if necessary, accounting for orders placed after the backup. Do not remove the volume during rollback.
