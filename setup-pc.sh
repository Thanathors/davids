#!/usr/bin/env bash
# One-time setup of a PC for my Claude: shared files, /ticket skill, tickets.
# Safe to run again. In Git Bash:
#   curl -fsSL https://raw.githubusercontent.com/Thanathors/davids/main/setup-pc.sh | bash
set -e

command -v git >/dev/null || { echo "Install Git for Windows first: https://git-scm.com/download/win"; exit 1; }
if python -c "" 2>/dev/null; then PY=python
elif py -3 -c "" 2>/dev/null; then PY="py -3"
else echo "Install Python 3 first: https://www.python.org/downloads/ (tick 'Add to PATH')"; exit 1; fi

# everything goes in G:\Claude when that folder exists, else in the user folder
BASE=~; [ -d /g/Claude ] && BASE=/g/Claude
for pair in claude-shared:claude-shared tickets:davids-data; do
  repo=${pair%:*}; name=${pair#*:}   # local folder : GitHub repo
  if [ -d $BASE/$repo/.git ]; then
    echo "Updating $BASE/$repo"; git -C $BASE/$repo pull --ff-only -q
  else
    echo "Getting $BASE/$repo (sign in to GitHub if asked)"; git clone -q https://github.com/Thanathors/$name.git $BASE/$repo
  fi
  git -C $BASE/$repo config user.name "Thanathors"
  git -C $BASE/$repo config user.email "Thanathors@users.noreply.github.com"
done

$PY $BASE/claude-shared/setup.py
$PY -c "import cryptography" 2>/dev/null || $PY -m pip install -q cryptography   # the data is encrypted
if head -c 8 $BASE/tickets/tickets.json | grep -q "DAVIDS1:" && [ ! -f $BASE/davids.key ]; then
  echo; echo "The data is encrypted: save the data key (password manager) as one line in $BASE/davids.key, then run this again."; exit 1
fi
echo; echo "Your tickets:"; $PY $BASE/tickets/tickets.py list
echo; echo "All set. Restart Claude, then say \"sync\" whenever you switch PCs."
