#!/bin/zsh
# Local macOS launcher for the prebuilt site. Only the dist folder is served.
set -eu
cd -- "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null; then
  print -u2 "Node.js is missing. Install Node.js 24 and try again."
  exit 1
fi
if [[ ! -f dist/index.html ]]; then
  print -u2 "Missing the built viewer. See README.md for the build steps."
  exit 1
fi

# Reuse the server only if it serves this build. Never open an unrelated page.
function brooklyn_is_running() {
  /usr/bin/curl --noproxy '*' -fs --max-time 1 --max-filesize 32768 "$url" | /usr/bin/cmp -s dist/index.html -
}
function brooklyn_open() {
  print "Brooklyn Explorer · $url"
  if [[ "$preview" == yes ]]; then /usr/bin/open "$url"; fi
}
preview=yes
if [[ "${1:-}" == --no-open ]]; then preview=no; fi
first=${PORT:-4178}
if [[ "$first" != <1-65530> ]]; then
  print -u2 "PORT must be a number between 1 and 65530."
  exit 1
fi
for offset in {0..4}; do
  export PORT=$((first+offset))
  url="http://127.0.0.1:$PORT/"
  if brooklyn_is_running; then
    brooklyn_open
    exit 0
  fi
  node scripts/serve.mjs &
  server=$!
  trap 'kill -TERM $server 2>/dev/null || true' EXIT
  for check in {1..40}; do
    sleep 0.1
    if ! kill -0 "$server" 2>/dev/null; then break; fi
    if brooklyn_is_running; then
      brooklyn_open
      print "Leave this window open while exploring. Press Control-C here to stop the viewer."
      wait "$server"
      exit 0
    fi
  done
  kill -TERM "$server" 2>/dev/null || true
  wait "$server" 2>/dev/null || true
  trap - EXIT
done
print -u2 "Could not start Brooklyn Explorer on the requested ports. See README.md."
exit 1
