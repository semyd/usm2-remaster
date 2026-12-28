#!/bin/sh
set -eu
root=/volume1/docker/usm2
out=$(mktemp -d "$root/.dev/re/build/setup-XXXXXXXX")
echo "$out"
url=http://127.0.0.1:8080/
network=container:usm2-web
if [ "${1:-}" = stage ]; then
  url=file:///site/.dev/re/build/ronde243/index.html
  network=none
fi
dk run --rm -i --network "$network" --user "$(id -u):$(id -g)" -e HOME=/tmp -e URL="$url" -v "$root:/site:ro" -v "$out:/out" --entrypoint node ghcr.io/browserless/chrome:latest - < "$root/.dev/re/tools/test_startup.cjs"
python3 -B "$root/.dev/re/tools/test_newspaper.py" "$out"
