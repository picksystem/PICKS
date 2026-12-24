#!/bin/sh
# ============================================================================
# Server-side deploy script (runs ON the target host, in /opt/picks)
#
# Invoked by the GitHub Actions pipeline (.github/workflows/pipeline.yml)
# deploy stage:
#   API_IMAGE=ghcr.io/<owner>/picks-api:<sha> ./deploy.sh
#
# The api image is built on the runner and pushed to ghcr.io with the
# built-in GITHUB_TOKEN; this host PULLS it. The pull needs a ghcr credential
# in the host's ~/.docker/config.json — a fine-grained PAT with read-only
# package access for this repo (see GCR_TOKEN below).
#
# Required env vars:
#   API_IMAGE   fully-qualified ghcr image tag to run (set by the pipeline)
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
#   - for ghcr.io images: a .ghcr-token file in this directory (chmod 600)
#     holding a fine-grained PAT with read-only Packages access to this repo.
#     deploy.sh `docker login ghcr.io` with it before pulling. (Kept separate
#     from .env because .env is mounted into the api container — the registry
#     credential should not ride along in the app's environment.)
# ============================================================================
set -eu

[ -f .env ] || { echo "!! No .env in $(pwd) — create it (see .env.example in the repo) and chmod 600"; exit 1; }
[ -n "${API_IMAGE:-}" ] || { echo "!! Set API_IMAGE (the pipeline does this for you)"; exit 1; }

# Pull a registry-qualified image. ghcr images need a token first.
case "$API_IMAGE" in
    ghcr.io/*)
        if [ ! -f .ghcr-token ]; then
            echo "!! Pulling a ghcr.io image but no .ghcr-token in $(pwd) — create it (chmod 600)"
            exit 1
        fi
        printf '%s' "$(cat .ghcr-token)" | docker login ghcr.io -u "token" --password-stdin
        docker pull "$API_IMAGE"
        ;;
    */*)
        # Any other registry-qualified image (no ghcr login needed here).
        docker pull "$API_IMAGE" || true
        ;;
    *)
        # Locally-loaded image (no registry) — skip the pull.
        echo "==> Using locally-available image $API_IMAGE"
        ;;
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
