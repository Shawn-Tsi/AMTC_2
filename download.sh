#!/bin/bash
# Copies the latest version of the Power Pages website into this repo.
# It only reads from Power Pages - it never changes the live website.
#
# How to use (from the AMTC_2 folder):   ./download.sh
# Before first use:                      pac auth create
set -euo pipefail

exec > "./download_log.txt" 2>&1

# Which website to download, and from which Power Pages environment.
ENVIRONMENT="https://amtcdevenv.crm6.dynamics.com/"
WEBSITE_ID="fc41e9b7-ced0-41ac-8360-72353b33b01d"

# The folder in this repo that holds the website copy.
REPO_DIR="$(cd "$(dirname "$0")" && pwd)"
SITE_DIR="$REPO_DIR/AdelaideMalayaleeEvents - AdelaideMalayaleeEvents"

# Let pac find .NET even if the terminal isn't set up for it.
export DOTNET_ROOT="${DOTNET_ROOT:-$HOME/.dotnet}"
export PATH="$PATH:$DOTNET_ROOT/tools"

# 1. Download into a temporary folder (deleted automatically at the end).
TEMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TEMP_DIR"' EXIT

echo "Downloading the website from Power Pages..."
pac pages download --environment "$ENVIRONMENT" --webSiteId "$WEBSITE_ID" --path "$TEMP_DIR" \
  2>&1 | { grep -v "bt-uploader" || true; }

# 2. Find the folder pac created (its name can change between pac versions).
DOWNLOADED="$(dirname "$(find "$TEMP_DIR" -maxdepth 2 -name website.yml | head -1)")"
if [ ! -f "$DOWNLOADED/website.yml" ] || ! grep -q "$WEBSITE_ID" "$DOWNLOADED/website.yml"; then
  echo "Download failed - nothing in the repo was changed." >&2
  exit 1
fi

# 3. Replace the repo's copy with the new one. Files for pages deleted online
#    are removed too. .gitignore and .portalconfig are left alone.
#    (Plain find/cp instead of rsync, which Git Bash on Windows doesn't have.)
mkdir -p "$SITE_DIR"
find "$SITE_DIR" -mindepth 1 -maxdepth 1 ! -name ".gitignore" ! -name ".portalconfig" \
  -exec rm -rf {} +
find "$DOWNLOADED" -mindepth 1 -maxdepth 1 ! -name ".gitignore" ! -name ".portalconfig" \
  -exec cp -R {} "$SITE_DIR/" \;

echo
echo "Done. Changes since the last save to GitHub:"
git -C "$REPO_DIR" status --short
