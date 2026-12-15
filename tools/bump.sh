#!/bin/sh
# Bump the app version so installed apps (PWA) auto-reload. Run before every push.
cd "$(dirname "$0")/.." && V=$(date +%s) && echo $V > version.txt && sed -i "s/const BUILD='[0-9]*'/const BUILD='$V'/" index.html && echo $V
