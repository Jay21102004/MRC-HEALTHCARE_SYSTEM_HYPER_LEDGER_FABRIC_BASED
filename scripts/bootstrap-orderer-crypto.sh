#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
source "$ROOT_DIR/scripts/fabric-env.sh"
require_fabric_binaries cryptogen

ORDERER_TLS_CERT="$ROOT_DIR/network/organizations/ordererOrganizations/mrc.health/orderers/orderer.mrc.health/tls/server.crt"
ORDERER_MSP_CERT="$ROOT_DIR/network/organizations/ordererOrganizations/mrc.health/orderers/orderer.mrc.health/msp/signcerts/cert.pem"
ORDERER_TLS_DIR="$ROOT_DIR/network/organizations/ordererOrganizations/mrc.health/orderers/orderer.mrc.health/tls"
ORDERER_MSP_DIR="$ROOT_DIR/network/organizations/ordererOrganizations/mrc.health/orderers/orderer.mrc.health/msp"
ADMIN_TLS_DIR="$ROOT_DIR/network/organizations/ordererOrganizations/mrc.health/users/Admin@mrc.health/tls"
ADMIN_MSP_DIR="$ROOT_DIR/network/organizations/ordererOrganizations/mrc.health/users/Admin@mrc.health/msp"

if [[ -f "$ORDERER_TLS_CERT" && -f "$ORDERER_MSP_CERT" ]]; then
  exit 0
fi

mkdir -p "$ROOT_DIR/network/organizations"

cryptogen generate \
  --config="$ROOT_DIR/network/config/crypto-config-orderer.yaml" \
  --output="$ROOT_DIR/network/organizations"

# Some partial states can leave orderer node folders empty; backfill from generated admin material.
if [[ ! -f "$ORDERER_TLS_CERT" && -f "$ADMIN_TLS_DIR/client.crt" ]]; then
  mkdir -p "$ORDERER_TLS_DIR"
  cp "$ADMIN_TLS_DIR/client.crt" "$ORDERER_TLS_DIR/server.crt"
  cp "$ADMIN_TLS_DIR/client.key" "$ORDERER_TLS_DIR/server.key"
  cp "$ADMIN_TLS_DIR/ca.crt" "$ORDERER_TLS_DIR/ca.crt"
fi

if [[ ! -f "$ORDERER_MSP_CERT" ]] && compgen -G "$ADMIN_MSP_DIR/signcerts/*" >/dev/null; then
  mkdir -p "$ORDERER_MSP_DIR"
  cp -R "$ADMIN_MSP_DIR"/* "$ORDERER_MSP_DIR/"
  if compgen -G "$ORDERER_MSP_DIR/signcerts/*" >/dev/null; then
    local_signcert="$(find "$ORDERER_MSP_DIR/signcerts" -type f | head -n 1)"
    cp "$local_signcert" "$ORDERER_MSP_DIR/signcerts/cert.pem"
  fi
fi

if [[ ! -f "$ORDERER_TLS_CERT" || ! -f "$ORDERER_MSP_CERT" ]]; then
  echo "Failed to create required orderer crypto material" >&2
  exit 1
fi
