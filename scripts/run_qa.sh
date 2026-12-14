#!/bin/bash
# usage: run_qa.sh <python script> [args...]
set -e
export PATH=/workspace/.libs/node/bin:$PATH
cd /workspace/prototypes/stress-room
PORT=3100 node server.js > /tmp/sr.log 2>&1 &
SRV=$!
trap "kill $SRV 2>/dev/null || true" EXIT
python3 - <<'PY'
import socket, time, sys
for _ in range(60):
    s = socket.socket()
    s.settimeout(0.3)
    try:
        s.connect(('127.0.0.1', 3100))
        s.close()
        break
    except Exception:
        time.sleep(0.2)
else:
    sys.exit('server did not start')
PY
cd /workspace
LD_LIBRARY_PATH=/workspace/.libs/usr/lib/x86_64-linux-gnu python3 "$@"
