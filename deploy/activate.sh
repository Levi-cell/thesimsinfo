#!/usr/bin/env bash
# Ativa uma release pronta. Só o serviço da Modoteca é reiniciado.
set -euo pipefail
base=/opt/modoteca
release=${1:?Informe o hash completo da versão instalada}
[[ $release =~ ^[0-9a-f]{40}$ ]] || exit 2
target="$base/releases/$release"
[[ -x $target/.venv/bin/gunicorn && -s $target/public/app.mjs ]] || exit 3
previous=$(readlink -f "$base/current" || true)
if [[ -n $previous && ! -d $previous ]]; then previous=""; fi
if [[ -n $previous && $previous != "$base/releases/"* ]]; then exit 4; fi
switch_to() {
    ln -s "$1" "$base/candidate.$$"
    mv -Tf "$base/candidate.$$" "$base/current"
}
healthy() {
    for attempt in {1..15}; do
        if [[ $(curl -fsS -m 3 -H 'Host: modoteca.3esltech.com' -H 'X-Forwarded-Proto: https' http://127.0.0.1:18746/healthz/ 2>/dev/null) == ok ]]; then
            return 0
        fi
        sleep 1
    done
    return 1
}
switch_to "$target"
if systemctl restart modoteca && healthy; then
    systemctl enable modoteca
    echo "Modoteca ativa em $release"
    exit 0
fi
if [[ -n $previous && $previous != "$target" ]]; then
    switch_to "$previous"
    systemctl restart modoteca
    healthy || echo "Confira o log da versão anterior" >&2
else
    systemctl stop modoteca
fi
exit 1
