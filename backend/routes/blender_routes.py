import errno
import hashlib
import json
import logging
import math
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import threading
import time
from uuid import UUID, uuid4

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, UploadFile
from pydantic import BaseModel

from database import get_db
from storage import ROOT, GENERATED as GENERATED_DIR, TEMPLATES as TEMPLATES_DIR, CACHE
from utils.auth import ADMIN_ROLES, get_current_admin, get_current_user
from utils.catalog import available_product

router = APIRouter(prefix="/blender", tags=["blender"])
TIMEOUT = int(os.getenv("BLENDER_TIMEOUT", "180"))
workers = threading.BoundedSemaphore(int(os.getenv("BLENDER_WORKERS", "1")))
publish_lock = threading.Lock()


def executable():
    explicit = os.getenv("BLENDER_PATH", "").strip().strip("\"'")
    candidates = [explicit] if explicit else []
    if os.name == "nt":
        parent = Path(os.getenv("ProgramFiles", "C:/Program Files")) / "Blender Foundation"
        candidates.extend(["blender", *map(str, sorted(parent.glob("Blender */blender.exe"), reverse=True))])
    else:
        candidates.extend(["/opt/blender/blender", "blender"])
    for candidate in dict.fromkeys(candidates):
        if found := shutil.which(candidate):
            if explicit and candidate != explicit:
                logging.warning("Configured BLENDER_PATH is unavailable. Using %s", found)
            return found
    # Let the OS report permission denied separately from a missing executable.
    return explicit or "blender"


def invoke(blend, script, *args):
    command = [executable(), "--background", "--factory-startup", "--disable-autoexec", blend,
               "--python-exit-code", "1", "--python", ROOT / "blender" / script, "--", *args]
    if not workers.acquire(timeout=5):
        raise HTTPException(503, "Blender is busy. Please retry shortly.")
    try:
        subprocess.run(command, timeout=TIMEOUT, check=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    except OSError as exc:
        logging.exception("Cannot launch Blender executable %r for %s", command[0], script)
        detail = {
            errno.ENOENT: "Blender executable or loader missing. Check the backend image and BLENDER_PATH.",
            errno.EACCES: "Blender execution denied. Check executable permissions and mount options.",
            errno.EPERM: "The server blocked Blender execution. Check container process permissions.",
            errno.ENOEXEC: "Blender binary is incompatible with this server. Check the CPU architecture.",
            errno.ENOMEM: "Insufficient memory to launch Blender.",
            errno.EAGAIN: "Server process limit reached. Retry when resources are available.",
        }.get(exc.errno, f"Cannot start Blender (OS error {exc.errno}). Check the backend logs.")
        raise HTTPException(503, detail) from exc
    except subprocess.TimeoutExpired as exc:
        raise HTTPException(504, "Blender timed out. Check model complexity.") from exc
    except subprocess.CalledProcessError as exc:
        logging.error("Blender %s failed: %s", script, exc.stdout[-3000:])
        raise HTTPException(422, "Blender failed. Check file compatibility and the server log.") from exc
    finally:
        workers.release()


def atomic_json(path, data):
    temp = path.with_name(uuid4().hex + ".tmp")
    try:
        temp.write_text(json.dumps(data, allow_nan=False), encoding="utf-8")
        temp.replace(path)
    finally:
        temp.unlink(missing_ok=True)


def product_folder(model_id: int, user=Depends(get_current_user), db=Depends(get_db)):
    return TEMPLATES_DIR / str(available_product(db, user, model_id).id)


def schema_for(folder):
    path = folder / "schema.json"
    if not path.is_file():
        raise HTTPException(404, "No inspected template. Ask an admin to upload a .blend file.")
    return json.loads(path.read_text(encoding="utf-8"))


def revision(schema):
    return hashlib.sha256(json.dumps(schema, sort_keys=True).encode()).hexdigest()


@router.post("/models/{model_id}/template", dependencies=[Depends(get_current_admin)])
def upload_template(file: UploadFile, folder=Depends(product_folder)):
    if not (file.filename or "").lower().endswith(".blend"):
        raise HTTPException(422, "Select a Blender .blend file.")
    folder.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory(dir=folder) as temp:
        blend = Path(temp) / "model.blend"
        output = Path(temp) / "schema.json"
        with blend.open("wb") as stream:
            while chunk := file.file.read(1024 * 1024):
                if stream.tell() + len(chunk) > 200 * 1024 * 1024:
                    raise HTTPException(413, "Template exceeds 200 MiB.")
                stream.write(chunk)
        invoke(blend, "inspect_template.py", "--output", output)
        if not output.is_file():
            raise HTTPException(422, "Blender did not produce an input schema.")
        schema = json.loads(output.read_text(encoding="utf-8"))
        if not schema.get("inputs"):
            raise HTTPException(422, "Expose supported Geometry Nodes group inputs on a modifier in the active view layer.")
        schema["template"] = uuid4().hex
        with publish_lock:
            blend.replace(folder / (schema["template"] + ".blend"))
            atomic_json(folder / "schema.json", schema)
    return {"count": len(schema["inputs"]), "skipped": schema["skipped"]}


@router.get("/models/{model_id}/schema")
def get_schema(folder=Depends(product_folder)):
    return schema_for(folder)


def number(value):
    return type(value) in (float, int) and abs(value) <= 3.403e38 and math.isfinite(value)


def validate(field, value):
    kind = field["type"]
    if kind in ("integer", "float"):
        low = field.get("overrideMin", field.get("minimum", -3.403e38))
        high = field.get("overrideMax", field.get("maximum", 3.403e38))
        valid = number(value) and number(low) and number(high) and low <= value <= high
        valid = valid and (kind != "integer" or type(value) is int)
        step = field.get("overrideStep", 1)
        valid = valid and number(step) and step > 0
    elif kind in ("vector", "color"):
        valid = isinstance(value, list) and len(value) == (4 if kind == "color" else 3) and all(map(number, value))
    elif kind == "boolean":
        valid = type(value) is bool
    else:
        valid = kind == "string" and isinstance(value, str) and len(value) <= 1024
    if not valid:
        raise HTTPException(422, f"Check the value and range for {field['name']}.")

@router.put("/models/{model_id}/schema", dependencies=[Depends(get_current_admin)])
def update_schema(schema: dict, folder=Depends(product_folder)):
    with publish_lock:
        old = schema_for(folder)
        if schema.get("template") != old.get("template"):
            raise HTTPException(409, "Template changed. Reload before editing.")
        fields = schema.get("inputs")
        if not isinstance(fields, list) or len(fields) != len(old["inputs"]):
            raise HTTPException(422, "Input list does not match template.")
        for field, original in zip(fields, old["inputs"]):
            if not isinstance(field, dict) or any(field.get(k) != original.get(k) for k in ("id", "type", "minimum", "maximum")):
                raise HTTPException(422, "Input does not match template.")
            validate(field, field.get("default"))
        if type(schema.get("slotCount", 1)) is not int or not 1 <= schema.get("slotCount", 1) <= 500:
            raise HTTPException(422, "Choose between 1 and 500 slots.")
        atomic_json(folder / "schema.json", schema)
    return {"status": "success"}


class GenerateRequest(BaseModel):
    parameters: dict


def run_job(job, blend, params, target):
    state = json.loads(job.read_text())
    try:
        atomic_json(job, dict(state, status="processing"))
        with tempfile.TemporaryDirectory(dir=GENERATED_DIR) as temp:
            config = Path(temp) / "params.json"
            output = Path(temp) / "preview.glb"
            atomic_json(config, {"parameters": params})
            invoke(blend, "generate_model.py", "--config", config, "--output", output)
            with output.open("rb") as stream:
                if stream.read(4) != b"glTF":
                    raise HTTPException(422, "Blender produced an invalid preview.")
            output.replace(target)
        atomic_json(job, dict(state, status="completed", modelUrl="/generated/" + target.name))
    except Exception as exc:
        logging.exception("Preview failed")
        error = exc.detail if isinstance(exc, HTTPException) else "Preview failed. Check the server log."
        atomic_json(job, dict(state, status="failed", error=error))


@router.post("/models/{model_id}/generate")
def generate_model(request: GenerateRequest, background_tasks: BackgroundTasks,
                   folder=Depends(product_folder), user=Depends(get_current_user)):
    schema = schema_for(folder)
    blend = folder / (schema.get("template", "model") + ".blend")
    if not blend.is_file():
        raise HTTPException(404, "Template file missing. Re-upload the .blend file.")
    fields = {field["id"]: field for field in schema["inputs"]}
    if request.parameters.keys() - fields.keys():
        raise HTTPException(422, "Unknown input. Reload the template.")
    params = {}
    for key, field in fields.items():
        value = request.parameters.get(key, field["default"])
        if field.get("hidden") and user.role not in ADMIN_ROLES and value != field["default"]:
            raise HTTPException(403, "Only administrators can change hidden inputs.")
        validate(field, value)
        params[key] = value
    digest = revision([folder.name, schema.get("template"), blend.stat().st_mtime_ns, params, "v3"])
    target = GENERATED_DIR / (digest + ".glb")
    if target.is_file():
        return {"status": "completed", "modelUrl": "/generated/" + target.name}
    job_id = str(uuid4())
    job = CACHE / (job_id + ".json")
    atomic_json(job, {"owner": user.id, "status": "queued"})
    background_tasks.add_task(run_job, job, blend, params, target)
    return {"status": "queued", "jobId": job_id}


@router.get("/jobs/{job_id}")
def get_job(job_id: UUID, user=Depends(get_current_user)):
    job = CACHE / (str(job_id) + ".json")
    if job.is_file():
        state = json.loads(job.read_text())
        if state.pop("owner") == user.id:
            if state["status"] in ("queued", "processing") and time.time() - job.stat().st_mtime > TIMEOUT + 30:
                return {"status": "failed", "error": "Preview interrupted. Please retry."}
            return state
    raise HTTPException(404, "Job not found")
