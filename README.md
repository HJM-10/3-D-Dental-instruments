# DNF Trading

A React storefront and FastAPI backend for dental instruments. Approved customers can place standard orders or request quotes for Blender-configured instruments. Administrators manage products, model controls, orders and analytics.

## Start here

| Your task | Guide |
|---|---|
| Understand the system and business workflows | [Architecture](docs/01-architecture.md) |
| Run or modify the React interface | [Frontend](docs/02-frontend.md) |
| Initialize a database, create an owner or use the API | [Backend](docs/03-backend.md) |
| Prepare a new dental instrument in Blender | [Artist guide and acceptance checklist](docs/04-artist-guide.md) |
| Debug model extraction, preview jobs or caching | [Geometry Nodes integration](docs/04-engine.md) |
| Publish on Linux, Docker or LiteCI/CD | [Deployment, backups and rollback](docs/05-deployment.md) |
| Run checks or troubleshoot a problem | [Quality and remaining work](docs/06-quality.md) |
| Review the audit and verification evidence | [Audit report](docs/audit.md) |

## Quick start with Docker Compose

Use a Linux amd64 host. From the repository root, set a persistent random JWT_SECRET in a private root .env file. Generate a value with `python -c "import secrets; print(secrets.token_urlsafe(48))"`. The default Compose database is SQLite on a named volume. Configure DATABASE_URL for an existing PostgreSQL server before starting.

```sh
docker compose up --build -d
curl -fsS http://127.0.0.1:8000/api/health
docker compose exec web python create_admin.py
```

Run the final command only to create a new owner. Open http://127.0.0.1:8000 and sign in. Public registrations always require approval. Existing installations should review the [migration instructions](docs/05-deployment.md) before switching storage locations.

## Local development

Start the API from backend with Python 3.12 and the UI from frontend with Node 24. Follow the [backend](docs/03-backend.md) and [frontend](docs/02-frontend.md) setup guides for environment files and commands. Blender 5.1.2 is the tested reference for parametric previews. The repository includes a sample under templates/1. The production image does not seed sample assets or customer data.

Run the [release checks](docs/06-quality.md) before shipping. GitHub Actions builds and tests the application without deploying it to a customer server.
