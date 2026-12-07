#!/usr/bin/env bash
# Read-only checks against a deployed (or local) CentauriKos URL. Exits non-zero on the first failure.
#
#   scripts/deployment/smoke-test.sh https://dxxxx.cloudfront.net
#   ADMIN_EMAIL=... ADMIN_PASSWORD=... scripts/deployment/smoke-test.sh <url>   # also checks login + admin API
#
# The first API call may take ~15 s while Aurora resumes from 0 ACU.

set -euo pipefail

BASE_URL="${1:?usage: smoke-test.sh <base-url>}"
BASE_URL="${BASE_URL%/}"
failures=0

# check <description> <expected status> <expected content type prefix> <curl args...>
check() {
  local description=$1 expected_status=$2 expected_type=$3
  shift 3
  local output status type
  output=$(curl -sS -o /dev/null --max-time 60 -w '%{http_code} %{content_type}' "$@") || output="000 curl-error"
  status=${output%% *}
  type=${output#* }
  if [[ "$status" == "$expected_status" && "$type" == "$expected_type"* ]]; then
    printf 'ok    %s (%s %s)\n' "$description" "$status" "$type"
  else
    printf 'FAIL  %s: got %s %s, expected %s %s\n' "$description" "$status" "$type" "$expected_status" "$expected_type"
    failures=$((failures + 1))
  fi
}

check "API config (wakes Aurora)" 200 application/json "$BASE_URL/api/config"
check "home page over HTTPS" 200 text/html "$BASE_URL/"
check "SPA deep link (owner console)" 200 text/html "$BASE_URL/console/owner/properties"
check "SPA deep link (admin console)" 200 text/html "$BASE_URL/console/admin/users"
check "unknown API route stays JSON 404" 404 application/json "$BASE_URL/api/no-such-route"
check "protected API without token is 401" 401 application/json "$BASE_URL/api/owner/stats"
check "invalid JWT is rejected (Authorization forwarded)" 401 application/json -H "Authorization: Bearer invalid.token.value" "$BASE_URL/api/owner/stats"
check "missing upload is 404, not the SPA" 404 "" "$BASE_URL/uploads/properties/does-not-exist.png"

if [[ -n "${ADMIN_EMAIL:-}" && -n "${ADMIN_PASSWORD:-}" ]]; then
  token=$(printf '{"email":"%s","password":"%s"}' "$ADMIN_EMAIL" "$ADMIN_PASSWORD" |
    curl -sS --max-time 60 -H 'Content-Type: application/json' --data @- "$BASE_URL/api/auth/login" |
    sed -n 's/.*"token":"\([^"]*\)".*/\1/p')
  if [[ -n "$token" ]]; then
    [[ -z "${GITHUB_ACTIONS:-}" ]] || echo "::add-mask::$token"
    printf 'ok    admin login\n'
    check "admin API with token" 200 application/json -H "Authorization: Bearer $token" "$BASE_URL/api/admin/stats"
  else
    printf 'FAIL  admin login returned no token\n'
    failures=$((failures + 1))
  fi
fi

if ((failures > 0)); then
  printf '\n%d smoke check(s) failed\n' "$failures"
  exit 1
fi
printf '\nAll smoke checks passed\n'
