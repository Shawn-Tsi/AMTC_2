#!/bin/bash
# Uploads this repo's copy of the website to Power Pages (the live site).
# Only uploads reviewed work: you must be on an up-to-date main with no
# unsaved changes.
#
# How to use (from the AMTC_2 folder):   ./upload.sh
# Before first use:                      pac auth create
set -euo pipefail

exec > "./upload_log.txt" 2>&1

# Which website to upload, and to which Power Pages environment.
ENVIRONMENT="https://amtcdevenv.crm6.dynamics.com/"
WEBSITE_ID="fc41e9b7-ced0-41ac-8360-72353b33b01d"

# The folder in this repo that holds the website copy.
REPO_DIR="$(cd "$(dirname "$0")" && pwd)"
SITE_DIR="$REPO_DIR/AdelaideMalayaleeEvents - AdelaideMalayaleeEvents"

# Let pac find .NET even if the terminal isn't set up for it.
export DOTNET_ROOT="${DOTNET_ROOT:-$HOME/.dotnet}"
export PATH="$PATH:$DOTNET_ROOT/tools"

stop() {
  echo "$1" >&2
  echo "Nothing was uploaded." >&2
  exit 1
}

# 1. Only upload from main, so only reviewed and merged work goes live.
BRANCH="$(git -C "$REPO_DIR" rev-parse --abbrev-ref HEAD)"
if [ "$BRANCH" != "main" ]; then
  stop "You are on '$BRANCH'. Switch first:  git checkout main"
fi

# 2. No unsaved or uncommitted changes, so the live site matches GitHub.
if [ -n "$(git -C "$REPO_DIR" status --porcelain)" ]; then
  git -C "$REPO_DIR" status --short
  stop "You have changes that aren't committed (listed above)."
fi

# 3. Your main must match GitHub's main, so you don't upload an old copy
#    over someone else's newer work.
echo "Checking GitHub for newer work..."
git -C "$REPO_DIR" fetch --quiet origin main
if [ "$(git -C "$REPO_DIR" rev-parse HEAD)" != "$(git -C "$REPO_DIR" rev-parse origin/main)" ]; then
  stop "Your main is different from GitHub's main. Run:  git pull"
fi

# 4. Make sure the folder really is our website.
if [ ! -f "$SITE_DIR/website.yml" ] || ! grep -q "$WEBSITE_ID" "$SITE_DIR/website.yml"; then
  stop "Couldn't find our website files in: $SITE_DIR"
fi

# 5. Last check before changing the live site.
echo
echo "About to upload to the LIVE website:"
echo "  Environment: $ENVIRONMENT"
echo "  Version:     $(git -C "$REPO_DIR" log -1 --format='%h %s')"
read -r -p "Upload now? (y/n) " ANSWER
if [ "$ANSWER" != "y" ]; then
  stop "Cancelled."
fi

# 6. Upload everything (--forceUploadAll), so the live site matches the repo
#    exactly instead of relying on pac's change-tracking file, which can be
#    out of date.
echo "Uploading the website to Power Pages..."
if ! pac pages upload --environment "$ENVIRONMENT" --path "$SITE_DIR" --forceUploadAll \
  2>&1 | { grep -v "bt-uploader" || true; }; then
  echo "Upload failed - check the messages above. The live site may be partly updated." >&2
  exit 1
fi

echo
echo "Done. Open the website and check your changes."
echo "Note: pages deleted in the repo are NOT deleted online - remove them in Power Pages."
