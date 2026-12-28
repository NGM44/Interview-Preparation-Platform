# The whole app in one image: the site on port 3000 and the voice server on port 8001.
# They share a container because the site looks for the server at 127.0.0.1:8001 (frontend/proxy.ts).
#
#   docker build -t curated .
#   docker run -d --name curated --init --env-file backend/.env \
#     -p 127.0.0.1:3000:3000 -p 127.0.0.1:8001:8001 \
#     -v "$PWD/backend/data:/app/backend/data" -v curated-calls:/app/frontend/data \
#     -v "$HOME/.cache/kokoro:/home/app/.cache/kokoro:ro" \
#     -v "$HOME/.cache/whisper-cpp:/home/app/.cache/whisper-cpp:ro" \
#     curated
#
# The last two folders hold the models that listen and speak. frontend/README.md says where to get them. A container has
# no graphics chip, so Whisper needs about 10 seconds there for every answer. With -e WHISPER=groq, Groq writes down
# what people say instead, and Mate replies in 2 to 3 seconds.
#
# Keep 127.0.0.1 in -p: without it, everyone on your network can reach the app.
# Stop the server you run outside Docker first: both would use port 8001 and the same database.

# ---- Build the site ----
FROM node:24-trixie-slim AS site
WORKDIR /app/frontend
ENV NEXT_TELEMETRY_DISABLED=1
# Optional, see frontend/.env.example. They become part of the site when it is built: --build-arg NEXT_PUBLIC_INTERVIEWERS=...
ARG NEXT_PUBLIC_INTERVIEWERS NEXT_PUBLIC_DEFAULT_PHONE
COPY frontend/package.json frontend/package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci
COPY frontend/ ./
RUN npm run build && rm -rf .next/cache && npm prune --omit=dev

# ---- Install the server's packages ----
FROM python:3.13-slim-trixie AS server
RUN python -m venv /app/venv
COPY backend/requirements.txt /tmp/requirements.txt
RUN --mount=type=cache,target=/root/.cache/pip /app/venv/bin/pip install -r /tmp/requirements.txt

# ---- Build Whisper ----
FROM debian:trixie-slim AS whisper
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates cmake g++ git make
RUN git clone --depth 1 --branch v1.9.5 https://github.com/ggml-org/whisper.cpp /whisper \
    && cmake -S /whisper -B /whisper/build -DCMAKE_BUILD_TYPE=Release -DBUILD_SHARED_LIBS=OFF -DGGML_OPENMP=OFF -DWHISPER_BUILD_TESTS=OFF \
    && cmake --build /whisper/build --target whisper-server --parallel 6

# ---- What runs ----
FROM python:3.13-slim-trixie
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 \
    PATH=/app/venv/bin:$PATH
RUN useradd --create-home --uid 1000 app \
    && mkdir -p /app/backend/data /app/frontend/data \
    && chown app:app /app/backend/data /app/frontend/data

COPY --from=site /usr/local/bin/node /usr/local/bin/node
COPY --from=server /app/venv /app/venv
COPY --from=whisper /whisper/build/bin/whisper-server /usr/local/bin/whisper-server
COPY backend/ /app/backend/
COPY --from=site /app/frontend/package.json /app/frontend/next.config.ts /app/frontend/tsconfig.json /app/frontend/
COPY --from=site /app/frontend/node_modules /app/frontend/node_modules
COPY --from=site /app/frontend/public /app/frontend/public
COPY --from=site /app/frontend/content /app/frontend/content
COPY --from=site --chown=app:app /app/frontend/.next /app/frontend/.next

# Starts both servers. When one of them stops, the container stops too, instead of running half an app.
COPY --chmod=755 <<'EOF' /app/start.sh
#!/bin/bash
stop() { kill $(jobs -p) 2>/dev/null; }
trap stop TERM INT
(cd /app/backend && exec uvicorn main:app --host 0.0.0.0 --port 8001 --timeout-graceful-shutdown 5) &
(cd /app/frontend && exec node node_modules/next/dist/bin/next start --port 3000) &
wait -n
status=$?
stop
wait
exit $status
EOF

USER app
WORKDIR /app/backend
EXPOSE 3000 8001
VOLUME ["/app/backend/data", "/app/frontend/data"]
# /me answers with the guest account, or 401 when there is none. Either is enough to know that the server is up.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD ["node", "-e", \
  "Promise.all([fetch('http://127.0.0.1:3000/login'), fetch('http://127.0.0.1:8001/me')]).then(([a, b]) => process.exit(a.ok && [200, 401].includes(b.status) ? 0 : 1), () => process.exit(1))"]
CMD ["/app/start.sh"]
