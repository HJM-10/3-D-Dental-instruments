"""Run from backend with python -m tests.blender_smoke. Uses disposable storage."""
import hashlib
import os
import tempfile
from pathlib import Path
from types import SimpleNamespace
from uuid import UUID

from fastapi import BackgroundTasks, UploadFile


def run():
    with tempfile.TemporaryDirectory() as directory:
        os.environ.update(DATABASE_URL="sqlite://", JWT_SECRET="test-only", DNF_DATA_DIR=directory)
        from routes import blender_routes as routes

        folder = routes.TEMPLATES_DIR / "1"
        user = SimpleNamespace(id=1, role="user")
        with (routes.ROOT / "templates/1/model.blend").open("rb") as model:
            print(routes.upload_template(UploadFile(model, filename="instrument.blend"), folder))
        schema = routes.schema_for(folder)
        field = next(f for f in schema["inputs"] if f["name"] == "Spiral Diameter")
        field["hidden"] = False
        routes.update_schema(schema, folder)

        def preview(value):
            req = routes.GenerateRequest(parameters={field["id"]: value})
            tasks = BackgroundTasks()
            result = routes.generate_model(req, tasks, folder, user)
            if result["status"] == "queued":
                import asyncio
                asyncio.run(tasks())
                result = routes.get_job(UUID(result["jobId"]), user)
            assert result["status"] == "completed", result
            glb = Path(directory, result["modelUrl"].lstrip("/")).read_bytes()
            start = 28 + int.from_bytes(glb[12:16], "little")
            assert glb[start-4:start] == b"BIN\x00" and len(glb) > start
            return hashlib.sha256(glb[start:]).hexdigest()

        a = preview(field["default"])
        b = preview(field["default"] * 1.1)
        assert a != b and a == preview(field["default"])
        print("Distinct GLB binary buffers and repeatable cache result", a, b)


if __name__ == "__main__":
    run()
