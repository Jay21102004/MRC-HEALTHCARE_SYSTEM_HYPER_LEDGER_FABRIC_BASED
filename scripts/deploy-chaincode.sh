#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
source "$ROOT_DIR/scripts/fabric-env.sh"
require_fabric_binaries peer

# Placeholder deployment script for a multi-org Fabric lifecycle.
# Extend this script with peer lifecycle chaincode package/install/approve/commit commands.

CHAINCODE_NAME="mrc"
CHAINCODE_PATH="./chaincode"
CHAINCODE_LABEL="mrc_1.0"
CHANNEL_NAME="main-channel1"

cat <<EOF
Deploying chaincode with settings:
  name: ${CHAINCODE_NAME}
  path: ${CHAINCODE_PATH}
  label: ${CHAINCODE_LABEL}
  channel: ${CHANNEL_NAME}

TODO:
  1. Package chaincode
  2. Install on all five peers
  3. Approve for PatientOrg, DoctorOrg, LabOrg, PharmacyOrg, InsuranceOrg
  4. Commit definition on ${CHANNEL_NAME}
EOF
