# Verification and troubleshooting

## Release checklist

Run the automated checks on a disposable database. Keep the customer database out of test settings.

| Check | Command and working directory | Passing result |
|---|---|---|
| Dependencies | backend → `python -m pip check` | No broken requirements |
| Backend tests | backend → `python -m unittest discover -s tests -p test_workflows.py` | Eleven tests pass, including Blender launch diagnostics |
| HTTP | backend → `python -m tests.http_smoke` | Pending signup, protected actions, checkout, dashboard and quote access behave as expected |
| Blender | backend → `python -m tests.blender_smoke` | 77 supported inputs on the sample, two different binary payloads, repeatable cache result |
| Frontend | frontend → `npm run lint`, `node --test tests/api.test.js`, `npm run build` | Clean lint, three tests, successful production compilation |
| Linux | [Verify Linux release](../.github/workflows/verify.yml) | Docker build, disposable workflows, sample export, PostgreSQL startup, deep link and browser checks |

The browser test provisions a new owner and buyer in a fresh CI instance. It uploads the repository sample in Chrome, exposes Spiral Diameter, saves it and checks that the buyer sees one field and can request another GLB. It also resizes to 390 pixels wide and checks that the customer can request a quote retaining the raw value 0.0038. Do not run the browser fixture against a deployed service.

## Diagnose by symptom

| Symptom | First checks | Next action |
|---|---|---|
| No controls after upload | Check the detected and skipped counts on the admin page. Inspect the modifier on the active view layer. | Expose supported outer inputs, connect them and re-upload. For a static GLB use the source .blend instead. |
| Admin sees controls, buyer does not | Inspect hidden flags and the saved template ID. | Select Show, save defaults, reload as the buyer. |
| Looks different from Blender | Compare modifier values, unit scale and helper objects. | Restore intended starting values, pack resources and clean the export view layer. |
| Controls change but geometry stays fixed | Check whether the developer tools show a generation request, completed job and new GLB URL. | Test the same values directly in Blender. Verify the Group Input connects to the final output and select Preview instrument. |
| Upload reports 413 | Inspect reverse proxy limits and the file size. | Optimize the file, keep below 200 MiB, allow multipart overhead. |
| Blender error or timeout | Review service logs, BLENDER_PATH and available memory. | Run the sample inside the same environment, compare with the artist file and adjust complexity or timeout. |
| Job unavailable after restart | Inspect storage mount, timestamps and account. | Retry generation after interrupted work. Keep one replica until queue coordination is implemented. |
| PDF unavailable | Check the signed-in user, order and original filename in storage. | Use the tracking page. A public PDF URL returning 404 is expected. Restore missing PDFs from backup. |
| Blank page after refreshing a deep link | Check the built VITE_API_URL and whether server:app serves index.html. | Rebuild with the correct origin and route SPA requests to the combined service. |
| Login fails after deployment | Check database selection, approval and secret consistency. | Sign in as the existing owner. Create an owner with the CLI only for an appropriate new address. |

## Manual checks for each release

- Use two independent sessions. Confirm one customer cannot open another customer's order and that private products are absent from public listings.
- Place a normal order, an instrument quote and a second quote with different settings. Review quantities, prices, courier, slot labels, units and PDF contents.
- Test approval, denial and a requote followed by customer acceptance. Check confirmed sales and verify price edits do not rewrite existing totals.
- Inspect GLB appearance, material, camera framing and scale at minimum, default and maximum settings. Check desktop and mobile. Compare the artist's reference pictures.
- Restart the service and recheck existing images, templates, PDFs and orders. Verify backup restoration in an isolated environment.

## Open decisions and limitations

| Area | Current behavior | Remaining work |
|---|---|---|
| Inventory | Aggregated quantity checks at add and checkout | Agree when to reserve, deduct and return inventory. Test simultaneous orders. |
| Sales | Confirmed order value, estimated historical splits | Agree on payment reconciliation, refunds and currency rounding. |
| Files | Uploaded images and GLBs are reachable by their URLs. PDFs require authorization. | Determine if models require per-request access controls. Define cache and template retention. |
| Background processing | Bounded subprocesses, on-disk job records, no automatic replay | Add a durable worker queue before scaling out. |
| Schema evolution | Targeted additive upgrades | Adopt versioned migrations and rehearse rollback with an anonymized copy of the actual server database. |
| Customer quotes | Records submitted configuration and display labels | Validate the final requested design against the artist-approved ranges before manufacture. |
| Production operations | Public signup needs approval. Login cooldown is client-side. | Add service-side throttling, audit logging and operational monitoring. Review trusted artist uploads and service isolation. |
| Frontend | 3D application loads separately, visual styles include an external Tailwind script | Evaluate offline styling, bundle size, accessibility and low-memory phones. |

Automated checks exercise representative paths. They do not certify clinical suitability, production security, visual accuracy or the configuration of a particular server.
