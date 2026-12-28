#!/usr/bin/env bash
# Opens the public address Twilio needs to reach this app during a call. Usage: npm run tunnel -- <port of the app>
set -euo pipefail
cd "$(dirname "$0")/.."

[ -f .env.local ] || { echo "First copy .env.example to .env.local and fill it in." >&2; exit 1; }
command -v ngrok >/dev/null || { echo "Missing ngrok. On a Mac: brew install ngrok" >&2; exit 1; }
url=$(sed -n 's/^PUBLIC_BASE_URL=//p' .env.local)
exec ngrok http "localhost:${1:-3000}" --url "${url%/}"
