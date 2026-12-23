#!/usr/bin/env bash
# Copy the browser-facing OpenAPI contracts from a patchpilot-BE checkout at a
# pushed commit, and record that commit in contracts/SOURCE.
# Usage: scripts/sync-contracts.sh [backend-checkout-dir] [git-ref]
set -euo pipefail

be="${1:-../patchpilot}"
ref="${2:-HEAD}"
root="$(cd "$(dirname "$0")/.." && pwd)"

sha="$(git -C "$be" rev-parse --verify "${ref}^{commit}")"
git -C "$be" fetch --quiet origin
if [ -z "$(git -C "$be" branch -r --contains "$sha")" ]; then
  echo "commit $sha is not on any patchpilot-BE remote branch; push it first" >&2
  exit 1
fi

for surface in customer admin; do
  git -C "$be" show "$sha:api/$surface.v1.yaml" > "$root/contracts/$surface.v1.yaml"
done
printf 'repository: https://github.com/sohantalukder/patchpilot-BE\ncommit: %s\n' "$sha" > "$root/contracts/SOURCE"
echo "contracts synced from patchpilot-BE@$sha"
