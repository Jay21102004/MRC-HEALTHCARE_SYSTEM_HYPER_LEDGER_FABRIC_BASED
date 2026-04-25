#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"

source "$ROOT_DIR/scripts/fabric-env.sh"
require_fabric_binaries configtxgen peer orderer cryptogen

cd "$ROOT_DIR"

echo "[0/4] Ensuring orderer crypto material"
bash scripts/bootstrap-orderer-crypto.sh

echo "[1/4] Starting Fabric containers"
docker compose -f network/docker/docker-compose.fabric.yaml up -d

echo "[2/4] Enrolling org and user identities"
bash scripts/register-enroll.sh

echo "[3/4] Creating channel artifacts"
mkdir -p network/channel-artifacts
configtxgen -profile MRCGenesis -channelID system-channel -outputBlock network/channel-artifacts/genesis.block -configPath network/config
configtxgen -profile MRCChannel -outputCreateChannelTx network/channel-artifacts/main-channel1.tx -channelID main-channel1 -configPath network/config

echo "[4/4] Joining peers and deploying chaincode"
bash scripts/deploy-chaincode.sh

echo "Fabric network is ready with channel main-channel1"
