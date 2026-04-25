#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

docker compose --project-directory "$ROOT_DIR" -f network/docker/docker-compose.fabric.yaml -f docker-compose.yml down
