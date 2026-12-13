# Platform architecture

DNF Trading lets an approved buyer place a standard order or request a quote for a customized instrument. A customer account owns its cart and orders. Admins manage products, previews, orders and analytics. Super admins also approve accounts and assign roles.

```mermaid
flowchart LR
  Buyer --> UI[React routes]
  Admin --> UI
  UI -->|Bearer token| API[FastAPI]
  API --> DB[(SQLAlchemy database)]
  API --> Files[(Uploads, templates and quotes)]
  API -->|CLI subprocess| Blender
  Blender -->|Input descriptions| Files
  Blender -->|GLB| Viewer[Three.js in browser]
  API -->|Quote PDF| Buyer
```

## Entry points

| Concern | Start here | Design |
|---|---|---|
| Browser | [App.jsx](../frontend/src/App.jsx) | Route groups and providers, lazy customizer |
| API | [main.py](../backend/main.py) | Tables, additive upgrades, CORS, eight routers and static assets |
| Container | [server.py](../backend/server.py) | Mounts API at /api and serves compiled React files with route fallback |
| Data | [models.py](../backend/models.py), [schemas.py](../backend/schemas.py) | Database relationships and validation |
| File locations | [storage.py](../backend/storage.py) | Environment-selected storage shared by API and Blender |
| 3D | [blender_routes.py](../backend/routes/blender_routes.py) | Product lookup, inspection, input checks, jobs and cache |

## Business workflows

1. **Registration** creates a pending customer and cart together. The super admin approves access. Login returns a JWT. Requests resolve the user and current role from the database.
2. **Standard checkout** groups cart quantities by product, checks current availability, prices the selection, stores order lines and clears the cart in one transaction. Orders start at `pending_approval`.
3. **Custom quote** stores selected slots, presentation labels, contact and an estimated total. The backend builds a PDF before committing the order. A failure during rendering leaves no committed order. The customer can review the PDF in tracking.
4. **Review** starts from a pending state. Admins approve, deny or send a new price. Only a requoted order can be accepted by the buyer. Admins can update fulfillment milestones.
5. **Reporting** counts all orders in the pipeline. Confirmed value includes approved, manufacturing, shipped and delivered orders. Payment collection is outside the platform.

## Operational boundaries

The SQL database stores order and product records. Uploaded images, templates, generated geometry and PDFs live on disk. Restoring only the database loses linked files. Preview execution uses background tasks within the API process. Disk records survive a restart, running computations do not resume. A single API worker is the supported deployment baseline.

Continue with the [frontend](02-frontend.md), [backend](03-backend.md) and [artist guide](04-artist-guide.md).
