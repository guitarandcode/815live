#!/usr/bin/env bash
# Push the ingest bot's commit to main. If another run (the 9 AM / 5 PM timer)
# pushed first, rebase onto it and try again. Both write data/ingest/checked.json,
# so a conflict there keeps the later date per adapter. Any other conflict fails.
set -euo pipefail
CHECKED=data/ingest/checked.json

for attempt in 1 2 3; do
  if git push origin HEAD:main; then exit 0; fi
  echo "Push rejected (attempt $attempt); rebasing onto origin/main."
  git fetch origin main
  if ! git rebase FETCH_HEAD; then
    if [ "$(git diff --name-only --diff-filter=U)" != "$CHECKED" ]; then
      git rebase --abort || true
      echo "::error::The ingest commit conflicts with a newer push outside $CHECKED; nothing was published."
      exit 1
    fi
    ours=$(git show ":2:$CHECKED") theirs=$(git show ":3:$CHECKED") node -e '
      const a = JSON.parse(process.env.ours), b = JSON.parse(process.env.theirs);
      for (const [k, v] of Object.entries(b)) if (!a[k] || v > a[k]) a[k] = v;
      require("fs").writeFileSync(process.argv[1], JSON.stringify(a, null, 2) + "\n");
    ' "$CHECKED"
    git add "$CHECKED"
    GIT_EDITOR=true git rebase --continue
  fi
done
echo "::error::Could not push the ingest commit after 3 attempts."
exit 1
