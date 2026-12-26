#!/usr/bin/env bash
# Executar como root, após revisar e extrair o arquivo do Git em releases/<hash>.
set -euo pipefail
key=${1:?Informe o hash completo}
[[ $key =~ ^[0-9a-f]{40}$ ]] || exit 2
release=/opt/modoteca/releases/$key
cd "$release"
test -f manage.py
if [[ $(readlink -f /opt/modoteca/current || true) == "$release" ]]; then
    echo "Esta versão já está ativa." >&2
    exit 2
fi
if ! id modoteca >/dev/null 2>&1; then
    useradd --system --home-dir /nonexistent --shell /usr/sbin/nologin --user-group modoteca
fi
install -d -m 0700 /etc/modoteca
if [[ ! -e /etc/modoteca/site.env ]]; then
    (umask 077; python3 -c 'import secrets; print("PRODUCTION=1"); print("SECRET_KEY="+secrets.token_urlsafe(64))' > /etc/modoteca/site.env)
fi
python3 -m venv .venv
.venv/bin/python -m pip install --disable-pip-version-check --quiet -r requirements.txt
.venv/bin/python -m pip check
export PYTHONDONTWRITEBYTECODE=1
runuser -u modoteca -- .venv/bin/python manage.py validar_catalogo
runuser -u modoteca -- .venv/bin/python manage.py test
# Os comandos de compilação não precisam da chave de produção.
export PRODUCTION=1
SECRET_KEY=$(python3 -c 'import secrets;print(secrets.token_hex(48))')
export SECRET_KEY
.venv/bin/python manage.py check --deploy
.venv/bin/python manage.py collectstatic --noinput --verbosity 0
test -s public/commands.mjs
if [[ ! -e /etc/systemd/system/modoteca.service ]]; then
    install -m 0644 deploy/modoteca.service /etc/systemd/system/modoteca.service
    systemctl daemon-reload
fi
