#!/usr/bin/env bash
# PostToolUse (Write|Edit): runs Prettier, then ESLint, on the touched file.
file=$(jq -r '.tool_input.file_path // empty')
cd "$CLAUDE_PROJECT_DIR" || exit 0

[[ $file == "$PWD"/* && -f $file ]] || exit 0

case $file in
  *.tsx | *.jsx | *.ts | *.js) lint=1 ;;
  *.md | *.mdx) lint= ;;
  *) exit 0 ;;
esac

# Exit 2 sends stderr back to Claude so it can fix what is left.
npx --no-install prettier --write --log-level warn "$file" >&2 || exit 2
[[ -z $lint ]] || npx --no-install eslint --fix --no-warn-ignored "$file" >&2 || exit 2
