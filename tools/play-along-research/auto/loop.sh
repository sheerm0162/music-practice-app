cd "$(dirname "$0")"
node fetchall.mjs lrc &
L=$!
while kill -0 $L 2>/dev/null; do node fetchall.mjs dz; node fetchall.mjs page; sleep 30; done
node fetchall.mjs dz; node fetchall.mjs page
echo ALLDONE >> run.log
