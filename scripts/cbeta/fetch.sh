#!/usr/bin/env bash
# 下載固定版本的 CBETA XML，建置並逐字核對後放入 public/cbeta（已是同一版本則略過）
# 若已有 xml-p5，可用 CBETA_SRC=<目錄> 指定，省去下載
set -euo pipefail
cd "$(dirname "$0")/../.."
source scripts/cbeta/source.env
stamp="$CBETA_COMMIT $(cat scripts/cbeta/{build,verify}.py scripts/cbeta/bulei.txt | sha256sum | cut -c1-16)"
if [ "$(cat public/cbeta/.stamp 2>/dev/null)" = "$stamp" ]; then echo '大藏經資料庫已是最新'; exit; fi
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
src=${CBETA_SRC:-}
if [ -z "$src" ]; then
  src=$tmp/xml-p5
  git init -q "$src"
  git -C "$src" fetch -q --depth 1 "$CBETA_REPO" "$CBETA_COMMIT"
  git -C "$src" checkout -q FETCH_HEAD
fi
test "$(git -C "$src" rev-parse HEAD)" = "$CBETA_COMMIT" || { echo "來源版本不是 $CBETA_COMMIT"; exit 1; }
rm -rf public/cbeta
python3 scripts/cbeta/build.py "$src" public/cbeta --version "$(git -C "$src" log -1 --format=%cs)"
python3 scripts/cbeta/verify.py "$src" public/cbeta
echo "$stamp" > public/cbeta/.stamp
