#!/bin/sh
# ============================================================================
# Server-side deploy script (runs ON the target host, in /opt/picks)
#
# Invoked by the Jenkinsfile's Deploy stage:
#   API_IMAGE=... ./deploy.sh            (registry mode: image is pulled)
#   docker load -i picks-images.tar && API_IMAGE=... ./deploy.sh
#                                         (tarball mode: image is loaded)
#
# Required env vars:
#   API_IMAGE   fully-qualified tag to run (set by the pipeline)
#
# Optional:
#   API_PORT    host port for the api (default 3001). Only meaningful if the
#               api container should publish a port; an upstream reverse
#               proxy can talk to the compose network directly instead.
#
# Prerequisites on this host:
#   - docker compose v2
#   - a .env file in this directory (chmod 600) with DATABASE_URL,
#     SESSION_SECRET, CORS_ORIGIN, SMTP_* — see .env.example in the repo.
# ============================================================================
set -eu

[ -f .env ] || { echo "!! No .env in $(pwd) — create it (see .env.example in the repo) and chmod 600"; exit 1; }
[ -n "${API_IMAGE:-}" ] || { echo "!! Set API_IMAGE (the pipeline does this for you)"; exit 1; }

# Pull when a registry was used (no-op for locally-loaded tarball images).
case "$API_IMAGE" in
    */*) docker pull "$API_IMAGE" || true ;;
esac

API_IMAGE="$API_IMAGE" \
API_PORT="${API_PORT:-3001}" \
docker compose -f compose.deploy.yml up -d

# The api container's entrypoint runs `prisma migrate deploy` before booting
# — schema migrations ship with the image. Wait for the healthcheck, then
# report status.
echo "==> Waiting for api healthcheck..."
i=0
while [ $i -lt 30 ]; do
    if docker inspect --format '{{.State.Health.Status}}' SerivceOps-api 2>/dev/null | grep -q healthy; then
        echo "==> api is healthy"
        break
    fi
    i=$((i+1))
    sleep 5
    [ $i -eq 30 ] && { echo "!! api did not become healthy — logs below"; docker logs --tail 80 SerivceOps-api; exit 1; }
done

docker compose -f compose.deploy.yml ps

# Prune old images (keep the current one). Best-effort.
docker image prune -af --filter "until=168h" || true

echo "==> Deploy complete: $API_IMAGE"
