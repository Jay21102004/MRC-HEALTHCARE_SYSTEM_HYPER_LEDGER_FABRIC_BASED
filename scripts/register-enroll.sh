#!/usr/bin/env bash
set -euo pipefail

# This script registers and enrolls identities through Fabric CA.
# It uses the host fabric-ca-client when available, otherwise it falls back to the Fabric CA image.

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ORG_BASE="$ROOT_DIR/network/organizations"
mkdir -p "$ORG_BASE/fabric-ca"
read -r -a CA_HOSTS <<< "${FABRIC_CA_HOSTS:-localhost 127.0.0.1}"

wait_for_ca_port() {
  local CA_HOST="$1"
  local CA_PORT="$2"
  local attempt=1
  local max_attempts=30

  until nc -z "$CA_HOST" "$CA_PORT" >/dev/null 2>&1; do
    if [[ "$attempt" -ge "$max_attempts" ]]; then
      return 1
    fi

    attempt=$((attempt + 1))
    sleep 2
  done

  return 0
}

run_fabric_ca_client() {
  if command -v fabric-ca-client >/dev/null 2>&1; then
    fabric-ca-client "$@"
    return
  fi

  if ! command -v docker >/dev/null 2>&1; then
    echo "fabric-ca-client is not installed and docker is unavailable" >&2
    exit 1
  fi

  docker run --rm \
    --network host \
    -u "$(id -u):$(id -g)" \
    -e FABRIC_CA_CLIENT_HOME="$FABRIC_CA_CLIENT_HOME" \
    -v "$ROOT_DIR:$ROOT_DIR" \
    -w "$ROOT_DIR" \
    hyperledger/fabric-ca:1.5 \
    fabric-ca-client "$@"
}

register_identity_if_needed() {
  local ORG_NAME="$1"
  local ID_NAME="$2"
  local ID_SECRET="$3"
  local ID_TYPE="$4"
  local TLS_CERTFILE="$5"
  local OUTPUT

  if OUTPUT=$(run_fabric_ca_client register --caname "ca-${ORG_NAME}" --id.name "$ID_NAME" --id.secret "$ID_SECRET" --id.type "$ID_TYPE" --tls.certfiles "$TLS_CERTFILE" 2>&1); then
    return 0
  fi

  if [[ "$OUTPUT" == *"already registered"* ]]; then
    echo "Identity '$ID_NAME' already registered in ${ORG_NAME}; skipping registration"
    return 0
  fi

  echo "$OUTPUT" >&2
  return 1
}

register_and_enroll_org() {
  local ORG_NAME="$1"
  local CA_PORT="$2"
  local DOMAIN="$3"

  local ORG_PATH="$ORG_BASE/peerOrganizations/$DOMAIN"
  mkdir -p "$ORG_PATH"

  export FABRIC_CA_CLIENT_HOME="$ORG_PATH"
  local CA_HOST
  for CA_HOST in "${CA_HOSTS[@]}"; do
    if ! wait_for_ca_port "$CA_HOST" "$CA_PORT"; then
      continue
    fi

    if run_fabric_ca_client enroll -u "https://admin:adminpw@${CA_HOST}:${CA_PORT}" --caname "ca-${ORG_NAME}" --tls.certfiles "$ORG_BASE/fabric-ca/${ORG_NAME}/tls-cert.pem"; then
      register_identity_if_needed "$ORG_NAME" peer0 peer0pw peer "$ORG_BASE/fabric-ca/${ORG_NAME}/tls-cert.pem"
      register_identity_if_needed "$ORG_NAME" appUser appUserpw client "$ORG_BASE/fabric-ca/${ORG_NAME}/tls-cert.pem"
      register_identity_if_needed "$ORG_NAME" orgadmin orgadminpw admin "$ORG_BASE/fabric-ca/${ORG_NAME}/tls-cert.pem"
      return 0
    fi
  done

  echo "Timed out waiting for Fabric CA enrollment endpoint for ${ORG_NAME}" >&2
  exit 1
}

register_and_enroll_org "patientorg" 7054 "patientorg.mrc.health"
register_and_enroll_org "doctororg" 8054 "doctororg.mrc.health"
register_and_enroll_org "laborg" 9054 "laborg.mrc.health"
register_and_enroll_org "pharmacyorg" 10054 "pharmacyorg.mrc.health"
register_and_enroll_org "insuranceorg" 11054 "insuranceorg.mrc.health"

echo "Identity registration and enrollment complete"
