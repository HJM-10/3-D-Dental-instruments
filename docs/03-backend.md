# API and database handoff

## Run locally

Start in `backend/` with Python 3.12. Create a virtual environment, activate it and install dependencies.

```sh
python -m venv .venv
# Linux
. .venv/bin/activate
# Windows PowerShell uses .\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m pip check
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Copy `.env.example` to `.env` only for a fresh setup. Use the generated random value for JWT_SECRET and keep it private. Use `sqlite:///./dnf.db` locally or configure a provisioned PostgreSQL database. An existing environment takes precedence over dotenv. Run these commands from the same folder to avoid opening a second relative SQLite database.

```sh
python init_db.py
# Only when a new owner is needed
python create_admin.py
python -m uvicorn main:app --reload --port 8000
```

The owner tool prompts for a **new** address and a password of at least 12 characters, up to 72 UTF-8 bytes. It never promotes an existing registration. Sign in as that owner and approve customer accounts in Users. Existing super admins keep their roles. Check for legacy demo accounts before opening the service to customers.

## API map

Use the running OpenAPI specification at `/openapi.json` for exact request fields and response types. In Docker prefix all paths with `/api`. Login accepts a JSON body with email and password. Supply the returned token as `Authorization: Bearer <access_token>`.

| Prefix | Main operations | Access |
|---|---|---|
| /auth | POST /signup, POST /login, GET /me | Public registration and login, authenticated profile |
| /users | PUT /me, GET /, PUT /{id}/approve or /role | Own profile, super admin for management |
| /categories | List, create, edit and delete | Approved users read permitted categories, admins write |
| /products | List, detail, uncategorized, upload-image, create and edit | Public catalog filtered by category, admins write |
| /cart | GET /, POST /add, DELETE /remove/{id}, GET /all | Own cart, admins for all carts |
| /orders | POST /create or /custom, GET / or /{id}, GET /{id}/quote.pdf | Owner or admin reads |
| /orders/{id} | PUT /review, /status or /accept-requote | Admin review and status, owner acceptance |
| /analytics | POST /engagement, GET /dashboard | Guest or member events, admin dashboard |
| /blender | Template upload, schema, generation and job status | See [engine guide](04-engine.md) |

## Data model and changes

- User has carts and orders. CartItem and OrderItem refer to a product and preserve a JSON configuration. Category groups products. ProductConfiguration describes conventional catalog fields.
- The order total is the authoritative agreed amount. New lines snapshot unit prices at checkout. Product-level reporting allocates negotiated totals by line value. Older mixed-product orders without snapshots use quantity shares, which are estimates.
- Analytics and ProductEngagement store activity. The dashboard currently aggregates records in memory. Measure query volume and memory before scaling.
- Startup runs table creation followed by [additive upgrades](../backend/alter_db.py) for order contact, courier and item price columns. These checks cover known versions only. Back up before changes. Never run reset_db.py or clear_data.py against a production database.
- Standard checkout checks availability without reserving or deducting stock. Manufacturing and warehouse staff must agree on the reservation and cancellation rules before introducing automatic deductions.

## Tests

Run `python -m unittest discover -s tests -p test_workflows.py` and `python -m tests.http_smoke`. Both use disposable SQLite databases. The legacy test_eval.py imports Blender and is excluded from the ordinary suite.
