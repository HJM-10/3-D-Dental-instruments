# Geometry Nodes integration

Start with the [artist checklist](04-artist-guide.md) for asset preparation. This page describes the application contract.

## Request sequence

```mermaid
sequenceDiagram
  participant A as Admin
  participant F as FastAPI
  participant B as Blender
  participant C as Customer
  A->>F: Upload .blend for product
  F->>B: Inspect modifier inputs
  B-->>F: Schema, objects, skipped inputs
  F-->>A: Count and diagnostics
  A->>F: Save defaults and visibility
  C->>F: Request preview with parameters
  F-->>C: Cached URL or job identifier
  F->>B: Generate GLB on cache miss
  C->>F: Poll job
  F-->>C: Completed model URL or error
```

| Method and route under /blender | Responsibility |
|---|---|
| POST /models/{id}/template | Admin multipart field `file`. Inspects a temporary file before publishing. An inspection failure preserves the previous active schema. |
| GET /models/{id}/schema | Approved account with access to the product. Returns input descriptions, scene settings and object names. |
| PUT /models/{id}/schema | Admin saves the entire edited description. Input identifiers and types must match the active template. |
| POST /models/{id}/generate | Accepts `{"parameters":{"Cube::GeometryNodes::Socket_4":0.0033}}` for a compatible example. Missing values use defaults. |
| GET /jobs/{uuid} | Only the requesting user can read this record. Poll until completed or failed. |

## Files and guarantees

[inspect_template.py](../blender/inspect_template.py) reads the active view layer. The identifier is object name, modifier name and socket identifier separated by two colons. The visible label can differ from this identifier. Replacing the model or renaming an object requires inspection again. A detected input may be disconnected inside the node graph. Only a render comparison establishes whether it affects the output.

Each product has a directory under `templates/<id>/`. The active schema points to a versioned .blend file. Schemas without a template token still use model.blend. Keep each directory intact during backup. Older files are retained for recovery. Reverting requires a matching backup of the previous schema.

[generate_model.py](../blender/generate_model.py) applies typed values, evaluates the scene, selects mesh and curve objects and exports GLB. The route runs Blender in background mode with auto-execution disabled, a Python failure exit code and a timeout. Use trusted, reviewed artist files. The process runs under the API service account.

The cache key includes product, template token, modification time, parameters and generator version. A schema change that only changes a label need not alter geometry. Output files are published after a GLB header check. The frontend polls every 1.5 seconds. Job records persist in cache. A stale job is reported as interrupted after the configured timeout plus 30 seconds. The default concurrency is one Blender process per API worker.

## Reproduce the sample

From a repository checkout with the backend environment activated, use `cd backend` then `python -m tests.blender_smoke`. This requires the repository sample and a working Blender executable. It creates temporary storage, uploads the sample, exposes Spiral Diameter, generates two variants and checks that their GLB binary payloads differ. It then checks that the initial settings return the same payload. The test cannot establish material fidelity, manufacturing dimensions or the appearance of a different model.

For a new instrument compare actual defaults, visible fields, units, controls, output and a saved quote against the artist's references. Verify a failed replacement leaves the prior instrument usable.
