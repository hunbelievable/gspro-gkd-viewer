#!/usr/bin/env bash
set -euo pipefail

IMAGE="gkd-viewer"
TAG="${1:-latest}"

echo "▶ Building $IMAGE:$TAG"
docker build -t "$IMAGE:$TAG" .

echo ""
echo "✓ Done. Run with:"
echo "  docker run -p 8080:80 $IMAGE:$TAG"
echo "  then open http://localhost:8080"
