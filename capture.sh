#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
: "${RUNTIME_DIR:?RUNTIME_DIR must point to the worker runtime}"
: "${CAPTURE_URL:?CAPTURE_URL must be the exact preview URL}"
: "${CAPTURE_DIR:?CAPTURE_DIR must be an output directory}"

if [[ "$CAPTURE_DIR" != /* ]]; then
  echo "CAPTURE_DIR must be absolute: $CAPTURE_DIR" >&2
  exit 1
fi
case "$CAPTURE_DIR/" in
  "$PROJECT_DIR/"*) echo "Capture evidence must be outside the project: $CAPTURE_DIR" >&2; exit 1 ;;
esac

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
/usr/bin/time -p bash -n "$PROJECT_DIR/capture.sh"
# The runtime capture driver opens this exact URL in desktop and mobile contexts,
# waits for a visible canvas, checks browser errors, saves both screenshots, and
# closes its own browser before returning.
export CAPTURE_READY_SELECTOR="${CAPTURE_READY_SELECTOR:-canvas}"
export CAPTURE_STRICT=1
/usr/bin/time -p node "$RUNTIME_DIR/scripts/default-capture.mjs"
