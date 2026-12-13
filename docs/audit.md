# DNF Trading audit and handoff

Reviewed 13 December 2026. This report covers the six requested stages on the HJM-10 working repository. No production environment or customer data was supplied. The tests use the repository instrument, disposable accounts and isolated storage.

## Findings and resolution

| Stage | Initial problem | Change | Verification |
|---|---|---|---|
| Architecture | Separate field upgrade paths and partial commits | One additive order upgrade routine. Signup and product creation use a single commit. Quote commit follows PDF generation. | Repeated SQLite upgrade and PDF failure tests |
| Frontend | Large initial script, conditional hooks, error handling and repeated order-list downloads | Lazy 3D route, separate contexts, isolated order request, displayable API errors and corrected role handling | Production build, lint and API tests |
| Backend | Category privacy differed by endpoint. Quantity and quote rules differed by client. | Shared visibility checks, combined stock checks, nonnegative price validation and review rules | Workflow and HTTP tests |
| 3D | Missing Blender 5.1 discovery, silent inspection failure, wrong initial values, stale preview cache | Explicit executable selection, staged upload, saved modifier values, template-aware caching and typed validation | Real Blender 5.1.2 export with two settings |
| Deployment | Blender and storage requirements were implicit | One Linux amd64 image, persistent data root, health endpoint and Compose configuration | [Linux build, sample export and PostgreSQL startup](https://github.com/HJM-10/3-D-Dental-instruments/actions/runs/49068044786) |
| Quality | First public registration became owner, public quote files, incomplete regression checks | CLI owner creation, authenticated PDF delivery, upload checks, automated tests and CI | HTTP authorization and failed-upload tests |

## Measured outcomes

- Frontend lint fell from 65 findings to zero without disabling the rules. Initial minified JavaScript fell from approximately 1,455 KB to 442 KB. About 1,014 KB loads separately for the customizer.
- Eight backend tests and three frontend API tests passed locally. The HTTP smoke test exercised registration, approval, role restrictions, cart, order, quote and PDF retrieval.
- Blender found 77 supported inputs on the sample. Changing Spiral Diameter changed the binary GLB payload. Returning to the original value returned the same cached payload. The first upload hides all inputs until an administrator chooses which controls to show.
- Sales reporting now uses confirmed order totals. Price changes to catalog products no longer reprice these totals. The figures measure order value. Payment collection is outside the application.

The [Chrome integration run](https://github.com/HJM-10/3-D-Dental-instruments/actions/runs/49068425886) verified login, admin upload, saving one visible input and a customer requesting an updated GLB. Further regression coverage checks small-screen layout and quote precision.

## Decisions to review before release

1. Verify the artist's next file using the [acceptance checklist](04-artist-guide.md). The sample cannot establish compatibility with every node network.
2. Approve the inventory reservation policy and confirm the interpretation of confirmed order value and historical allocations. Standard checkout currently validates stock without decrementing it.
3. Restore a copy of the intended server database and storage into staging. Verify the target domain, reverse proxy, volume ownership, Blender resource usage and restart behavior.
4. Review [remaining operational and quality work](06-quality.md). Prioritize access to model files, capacity planning, final quote validation, recovery testing and rate limiting before wider access.

## Handoff map

A developer should read the [architecture](01-architecture.md), [frontend](02-frontend.md), [backend](03-backend.md) and [engine](04-engine.md) guides. The artist can work from the [artist guide](04-artist-guide.md). The operator should use the [deployment runbook](05-deployment.md) and [release checklist](06-quality.md).
