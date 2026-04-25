#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

docker compose --project-directory "$ROOT_DIR" -f network/docker/docker-compose.fabric.yaml -f docker-compose.yml up -d --build

echo "Backend:  http://localhost:5001"
echo "Frontend: http://localhost:5173"
echo "Explorer (optional profile): http://localhost:8080"
