FROM node:24-bookworm-slim AS web
WORKDIR /web
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
ENV VITE_API_URL=/api
RUN npm run lint && node --test tests/api.test.js && npm run build

FROM python:3.12-slim-bookworm AS backend
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates curl xz-utils libgl1 libegl1 libsm6 libx11-6 libxi6 libxrender1 \
    libxfixes3 libxkbcommon0 libxxf86vm1 libxinerama1 libxcursor1 libxrandr2 \
    libdbus-1-3 libwayland-client0 libgomp1 libfontconfig1 libpulse0 libvulkan1 \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /tmp
RUN set -eu; test "$(dpkg --print-architecture)" = amd64; \
    base=https://download.blender.org/release/Blender5.1; file=blender-5.1.2-linux-x64.tar.xz; \
    curl -fsSL --retry 3 "$base/$file" -o "$file"; \
    curl -fsSL --retry 3 "$base/blender-5.1.2.sha256" -o hashes; \
    grep "$file$" hashes > selected; sha256sum -c selected; \
    mkdir /opt/blender; tar -xJf "$file" --strip-components=1 -C /opt/blender; \
    rm "$file" hashes selected; /opt/blender/blender --background --factory-startup --version
WORKDIR /app/backend
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt && pip check
COPY backend/ ./
COPY blender/ /app/blender/
COPY frontend/public/logo.png /app/frontend/public/logo.png
RUN useradd --create-home --uid 10001 dnf && mkdir /data && chown dnf:dnf /data
ENV BLENDER_PATH=/opt/blender/blender DNF_DATA_DIR=/data PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
USER dnf
RUN "$BLENDER_PATH" --background --factory-startup --disable-autoexec --version
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s CMD curl -fsS http://localhost:8000/health || exit 1
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]

FROM backend AS combined
COPY --from=web /web/dist /app/frontend/dist
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s CMD curl -fsS http://localhost:8000/api/health || exit 1
CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8000"]
