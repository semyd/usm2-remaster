#!/bin/sh
# Controle van de actieve webbuild vanuit herdr. Alleen de screenshots worden opgeslagen.
set -eu
root=/volume1/docker/usm2/.dev/re
out=$(mktemp -d "$root/build/webtest-XXXXXXXX")
echo "Schermafbeeldingen in $out"
dk run --rm -i --network container:usm2-web --user "$(id -u):$(id -g)" -e HOME=/tmp -e URL=http://127.0.0.1:8080/ -v "$out:/out" --entrypoint node ghcr.io/browserless/chrome:latest - < "$root/tools/test_menu.cjs"
