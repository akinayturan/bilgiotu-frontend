#!/usr/bin/env bash
set -euo pipefail
umask 077
tag="$1"
run_id="$2"
attempt="$3"
[[ "$tag" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]
[[ "$run_id" =~ ^[0-9]+$ && "$attempt" =~ ^[0-9]+$ ]]
export XDG_RUNTIME_DIR="/run/user/$(id -u)"
root="$HOME"
exec 9>"$root/.bilgiotu-deploy.lock"
flock 9
release="$root/bilgiotu-next-$tag-$run_id-$attempt"
active="$root/bilgiotu-next"
previous="$(readlink -f "$active" || true)"
next="$root/.bilgiotu-next-$run_id-$attempt"
trap 'rm -f -- "$next"' EXIT
mkdir "$release"
tar -xzf - -C "$release" --no-same-owner --no-same-permissions
for file in server.js node .next/BUILD_ID public/favicon-32x32.png; do
  test -s "$release/$file"
done
test -d "$release/.next/static"
test -x "$release/node"
activate() {
  ln -s "$1" "$next" || return 1
  mv -Tf "$next" "$active" || return 1
  systemctl --user restart bilgiotu.service
}
healthy() {
  for i in {1..20}; do
    if curl -fsS --max-time 10 http://127.0.0.1:7443/ -o "$release/.check" 2>/dev/null &&
       grep -q 'posts-entry' "$release/.check"; then
      rm -f "$release/.check"
      return 0
    fi
    sleep 1
  done
  return 1
}
if ! activate "$release" || ! healthy; then
  if [[ -f "$previous/server.js" && "$previous" != "$active" ]]; then
    activate "$previous"
  fi
  exit 1
fi
for dir in "$root"/bilgiotu-next-v*; do
  [[ -d "$dir" && ! -L "$dir" && "$dir" != "$release" && "$dir" != "$previous" ]] || continue
  [[ "$(basename "$dir")" =~ ^bilgiotu-next-v[0-9]+\.[0-9]+\.[0-9]+-[0-9]+-[0-9]+$ ]] || continue
  rm -rf -- "$dir"
done
printf 'Activated %s\n' "$release"
