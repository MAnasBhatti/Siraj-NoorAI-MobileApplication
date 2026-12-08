#!/usr/bin/env bash
# Unpacks a project zip uploaded to the repo root, then applies the fixes
# needed for hosting the backend on Render and building the Android app.
set -euo pipefail
shopt -s nullglob

zips=( *.zip )
if [ ${#zips[@]} -gt 0 ]; then
  z="${zips[0]}"
  echo "Unpacking $z"
  tmp=$(mktemp -d)
  unzip -q "$z" -d "$tmp"
  src="$tmp"
  entries=( "$tmp"/* )
  # GitHub's "Download ZIP" wraps everything in one top-level folder
  if [ ${#entries[@]} -eq 1 ] && [ -d "${entries[0]}" ]; then src="${entries[0]}"; fi
  (cd "$src" && tar --exclude=./.git --exclude=./.github --exclude=./render.yaml --exclude=./app-config.txt -cf - .) | tar -xf -
  rm -f "$z"
  # Never commit secret files, even if one was inside the zip
  find . -name ".env" -not -path "./.git/*" -delete
fi

# Backend: use the port the host gives us (Render sets PORT)
if [ -f server/server.js ]; then
  sed -i 's/^const PORT = 5000;/const PORT = process.env.PORT || 5000;/' server/server.js
fi

# Backend: allow the generated stories/quizzes/audio folder to be committed,
# because Render can only serve files that are in the repo
if [ -f server/.gitignore ]; then
  sed -i '/^output\/\?$/d' server/.gitignore
fi
echo "Source prepared."
