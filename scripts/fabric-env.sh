#!/usr/bin/env bash

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEFAULT_FABRIC_BIN_DIR="$ROOT_DIR/bin"

# Always prefer repo-local Fabric binaries when present.
if [[ -x "$DEFAULT_FABRIC_BIN_DIR/configtxgen" ]]; then
  FABRIC_BIN_DIR="$DEFAULT_FABRIC_BIN_DIR"
elif [[ -z "${FABRIC_BIN_DIR:-}" || ! -x "${FABRIC_BIN_DIR}/configtxgen" ]]; then
  FABRIC_BIN_DIR="$DEFAULT_FABRIC_BIN_DIR"
fi

export FABRIC_BIN_DIR

if [[ -d "$FABRIC_BIN_DIR" ]]; then
  export PATH="$FABRIC_BIN_DIR:$PATH"
fi

require_fabric_binaries() {
  local missing=()
  local cmd

  for cmd in "$@"; do
    if ! command -v "$cmd" >/dev/null 2>&1; then
      missing+=("$cmd")
    fi
  done

  if [[ "${#missing[@]}" -gt 0 ]]; then
    echo "Missing Hyperledger Fabric CLI binaries: ${missing[*]}" >&2
    echo "Expected location: $FABRIC_BIN_DIR" >&2
    echo "Install binaries by extracting a Fabric release tarball into $ROOT_DIR (creates bin/ and config/)." >&2
    exit 1
  fi
}