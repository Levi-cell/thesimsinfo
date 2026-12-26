# Guia da curadoria

## Cadastro de um mod

1. Leia a página original do criador, confirme se há uma edição pública, os requisitos e a licença das imagens. Use descrições próprias. Não baixe nem publique os arquivos do jogo ou do mod.
2. Consulte conteudo/mods/bug-life.json como modelo. Crie outro arquivo com ID e slug novos e public falso. Descreva a finalidade, onde aparece no jogo, como conferir o resultado e as exceções de instalação. Use as datas reais da consulta em AAAA-MM-DD.
3. Liste apenas os IDs de DLC indispensáveis em required. Pacotes que ampliam um recurso entram em optional. Em dependencies informe, por exemplo, {"core-library":"1.27"}. Se não há mínimo documentado, use null no valor da chave. Marque requirementsKnown como falso em exigências não representadas, detalhando-as no texto.
4. Se houver tradução, use translation com author, url, version e target, como em mods/rpo.json. O último valor indica a edição do mod que a tradução atende. Sem confirmação, use null. Registre o endereço na lista sources.
5. Em history, inclua apenas evidência do autor, vinculando game, version, platform, status, date e url. Use ok, broken ou pending. Um histórico vazio não equivale a compatibilidade. Não reutilize a confirmação de um patch diferente.
6. Rode python manage.py validar_catalogo, mude public para verdadeiro quando revisado e rode novamente. Reinicie o servidor, teste a ficha em /mods/slug/ e a busca com e sem os requisitos. Faça os testes do README e revise o diff. Publique conforme deploy/README.md.

## Quando o jogo atualizar

Registre versões do Windows e macOS em conteudo/versoes.json com fonte e data. Não declare atual uma edição ainda em verificação. Consulte os históricos em conteudo/mods e conteudo/cc. Priorize bibliotecas e mods que usam scripts. Mantenha as evidências antigas e adicione novas sem substituir o registro anterior. Verifique separadamente a tradução e o arquivo original. Não incremente a versão instalada da jogadora.

## Princípios editoriais

Use apenas recursos nativos de jogo individual com fonte da EA. Os parâmetros de habilidades são inteiros validados e não há execução do jogo pelo site. Verifique o guia de cada habilidade antes de alterar limites. Revise links na origem separadamente dos testes locais. Não ofereça desbloqueadores, executáveis de origem desconhecida ou cópias de mods. Referências gerais em https://help.ea.com/pt-br/articles/security-and-rules/ea-content-policy/ e https://help.ea.com/pt-br/articles/the-sims/the-sims-4/mods-policy/.
