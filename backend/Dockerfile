# Portable image for the AGX calculation service, for any host that takes a container
# (Fly.io, Railway, Cloud Run). Render can use the blueprint in ../render.yaml instead.
FROM python:3.12-slim

WORKDIR /app

# Install dependencies first so they cache independently of source changes.
COPY pyproject.toml ./
COPY agx ./agx
RUN pip install --no-cache-dir -e .

# SQLite lives here. Mount a volume at /data to keep request history across deploys.
ENV AGX_DB=/data/agx.db
RUN mkdir -p /data

EXPOSE 8000
# Hosts assign the port; default to 8000 when they do not.
CMD ["sh", "-c", "uvicorn agx.api.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
