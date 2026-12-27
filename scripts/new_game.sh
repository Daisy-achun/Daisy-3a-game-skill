#!/usr/bin/env bash
# new_game.sh <new folder> "<name of the game>" [outdoor|indoor]     copies the starter, installs, builds, checks the rules
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"; dir="${1:?folder}"; name="${2:?name}"; kind="${3:-outdoor}"; case "$kind" in outdoor|indoor) ;; *) echo "third word: outdoor or indoor" >&2; exit 1;; esac
if [ -e "$dir" ] && [ -n "$(ls -A "$dir" 2>/dev/null)" ]; then echo "$dir is not empty, nothing done" >&2; exit 1; fi
mkdir -p "$dir"; cp -R "$here/assets/starter/." "$dir/"; if [ "$kind" = indoor ]; then cp -R "$here/assets/indoor/." "$dir/"; rm -f "$dir/src/mods/flora.js"; fi; [ -f "$dir/gitignore.txt" ] && mv "$dir/gitignore.txt" "$dir/.gitignore"; cd "$dir"
NAME="$name" node -e 'const fs=require("fs"),n=process.env.NAME,h=n.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"})[c]);fs.writeFileSync("template.html",fs.readFileSync("template.html","utf8").split("游戏名").join(h));const u="src/mods/ui.js";fs.writeFileSync(u,fs.readFileSync(u,"utf8").split("游戏名").join(h.replace(/[`\\]|\$\{/g,"")));'
npm i --no-audit --no-fund --loglevel=error || { echo 'npm could not install: without network in a sandbox run this command again outside it (approval needed), after removing the new folder' >&2; exit 2; }; node tools/done.js --mark; node build.js; node tools/balance.js
if git init -q 2>/dev/null; then git add -A && git -c user.name="${GIT_AUTHOR_NAME:-game}" -c user.email="${GIT_AUTHOR_EMAIL:-game@localhost}" commit -qm 'Starter' || echo 'no first commit (read-only .git?), not needed for the game'; fi
echo "ready: $dir   next: cd there, node tools/setup.js (takes one picture), write docs/DESIGN.md, then replace everything marked EXAMPLE"
