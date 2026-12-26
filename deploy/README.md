# Publicar na VM compartilhada

A Modoteca usa apenas /opt/modoteca, /etc/modoteca/site.env, o serviço modoteca, a porta local 18746, /var/www/modoteca-acme e o virtual host modoteca.3esltech.com. Não altere os demais sites, bancos ou serviços. Confira espaço, memória, domínio e porta antes da primeira instalação.

## Nova versão

Na estação local, rode os testes do README, faça commit e push em main e confirme o hash no remoto. No PowerShell, com uma sessão SSH previamente autorizada, gere o arquivo exclusivamente com os arquivos versionados.

```powershell
$release = git rev-parse HEAD
git archive --format=tar.gz --prefix=modoteca/ -o "$env:TEMP\modoteca-$release.tar.gz" HEAD
scp "$env:TEMP\modoteca-$release.tar.gz" ubuntu@modoteca.3esltech.com:/home/ubuntu/
```

Na VM, use o hash completo exibido pelo Git no lugar de HASH. Não extraia por cima de uma versão ativa.

```bash
set -e
hash=HASH
[[ "$hash" =~ ^[a-f0-9]{40}$ ]]
base=/opt/modoteca
release="$base/releases/$hash"
sudo install -d -m 755 "$base/releases"
sudo mkdir "$release"
sudo tar -xzf "/home/ubuntu/modoteca-$hash.tar.gz" --strip-components=1 --no-same-owner -C "$release"
sudo bash "$release/deploy/prepare.sh" "$hash"
sudo bash "$release/deploy/activate.sh" "$hash"
```

O prepare cria o usuário de serviço, chave local se ausente, ambiente virtual por versão e estáticos. O activate troca o link current e reinicia somente a Modoteca. Em caso de falha na saúde, retorna à release anterior, se existir. Na primeira versão não há release anterior.

## Primeira instalação e HTTPS

Pré-requisitos na VM Ubuntu incluem python3-venv, Nginx e Certbot. Valide o serviço local pelo comando de saúde abaixo. Confirme que o nome está livre antes de criar o registro A na zona autoritativa, apontando para o IP estático da VM. Instale exclusivamente o host HTTP da Modoteca e valide a configuração. Só solicite o certificado após resolver o DNS publicamente.

```bash
cd /opt/modoteca/current
sudo install -d -m 755 /var/www/modoteca-acme
sudo install -m 644 deploy/http.conf /etc/nginx/sites-available/modoteca
sudo ln -s /etc/nginx/sites-available/modoteca /etc/nginx/sites-enabled/modoteca
sudo nginx -t && sudo systemctl reload nginx
sudo certbot certonly --webroot -w /var/www/modoteca-acme -d modoteca.3esltech.com --cert-name modoteca.3esltech.com --keep-until-expiring
cat deploy/http.conf deploy/https.conf | sudo tee /etc/nginx/sites-available/modoteca >/dev/null
sudo nginx -t && sudo systemctl reload nginx
sudo systemctl is-active certbot.timer
```

Confirme o gancho de renovação com recarga graciosa do Nginx. Uma mudança de serviço ou Nginx requer revisar as respectivas diferenças separadamente. O atualizador normal preserva a configuração instalada.

## Conferência e retorno

```bash
sudo systemctl status modoteca --no-pager
sudo journalctl -u modoteca -n 25 --no-pager
curl -fsS -H 'Host: modoteca.3esltech.com' -H 'X-Forwarded-Proto: https' http://127.0.0.1:18746/healthz/
curl -fsS https://modoteca.3esltech.com/healthz/
readlink -f /opt/modoteca/current
ls -lt /opt/modoteca/releases
```

Abra a página inicial, a busca, uma ficha e Minha coleção. Para voltar, identifique o hash da release anterior já testada e substitua HASH_ANTERIOR. Não altere o Git remoto.

```bash
sudo bash /opt/modoteca/current/deploy/activate.sh HASH_ANTERIOR
curl -fsS https://modoteca.3esltech.com/healthz/
```

Se for a primeira instalação e a retirada for necessária, desative somente o host e o serviço novos. Preserve as releases para diagnóstico.

```bash
sudo unlink /etc/nginx/sites-enabled/modoteca
sudo nginx -t && sudo systemctl reload nginx
sudo systemctl disable --now modoteca
```

Remova apenas o registro A criado para a Modoteca se for abandonar o endereço. Preserve o domínio e todos os outros registros. A coleção pertence ao navegador e não precisa de restauração no servidor.
