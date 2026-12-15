#!/bin/bash
# usage: run_qa.sh <python script> [args...]
set -e
export PATH=/workspace/.libs/node/bin:$PATH
# 이전 실행이 남긴 서버가 포트를 잡고 있으면 QA가 옛 코드를 보게 되므로 먼저 비운다
python3 - <<'PYFREE'
import socket, subprocess, time
s = socket.socket(); s.settimeout(0.4)
try:
    s.connect(('127.0.0.1', 3100))
    s.close()
    subprocess.run("for p in /proc/[0-9]*; do tr '\\0' ' ' < $p/cmdline 2>/dev/null | grep -q 'server.js' && kill ${p#/proc/} 2>/dev/null; done", shell=True)
    time.sleep(1)
except Exception:
    pass
PYFREE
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
