"""Same-origin application for the container. main:app remains API-only."""
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from main import app as api
from storage import ROOT

dist = (ROOT / "frontend" / "dist").resolve()
app = FastAPI(openapi_url=None)
app.mount("/api", api)
app.mount("/assets", StaticFiles(directory=dist / "assets"), name="assets")


@app.get("/{path:path}")
def frontend(path: str):
    requested = (dist / path).resolve()
    if not requested.is_relative_to(dist):
        raise HTTPException(404)
    if requested.is_file():
        return FileResponse(requested)
    return FileResponse(dist / "index.html", headers={"Cache-Control": "no-cache"})
