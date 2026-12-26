# Modoteca

Guia independente em português para quem joga The Sims 4. Pesquise uma intenção ou um comando, selecione seus pacotes e confira as dependências dos mods. A coleção é manual e permanece no navegador. Não há autenticação, banco, pagamentos, upload da pasta de jogo ou rastreamento.

## Executar no Windows com Python 3.12 ou 3.13

Na pasta do projeto, usando o ambiente virtual irmão já existente ou um novo ambiente criado com `py -m venv ..\venv`, execute

```powershell
..\venv\Scripts\python.exe -m pip install -r requirements-dev.txt
..\venv\Scripts\python.exe manage.py validar_catalogo
..\venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

Abra http://127.0.0.1:8000/. Em desenvolvimento não é necessário criar .env. As configurações de produção dependem de variáveis de ambiente fornecidas pelo systemd. Não execute migrate.

## Verificação

Com o ambiente virtual ativo, rode os comandos abaixo. Use Node.js 22 ou posterior e Google Chrome instalado. Em outra distribuição com Chromium do Playwright use a variável BROWSER_CHANNEL=chromium.

```text
python manage.py check
python manage.py validar_catalogo
python manage.py test
node --test tests/catalog.test.mjs
python tests/browser_check.py
```

Os testes de navegador iniciam um servidor temporário em loopback. A bateria de testes independe de perfis pessoais, rede externa e credenciais da VM. O navegador usa dados fictícios.

## Manutenção

- [Padrões e decisões](PADROES_DE_ARQUITETURA.md)
- [Como cadastrar e revisar fichas](docs/README.md)
- [Publicação e retorno à versão anterior](deploy/README.md)
- [Histórico](VERSIONAMENTO.md)

Consulte os links dos criadores em cada ficha. Datas representam consulta às fontes, sem teste dos arquivos dentro do jogo. Os downloads são externos. Este site não é endossado pela EA ou seus licenciadores, nem afiliado a eles.
