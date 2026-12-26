# Decisões de arquitetura

## Separação de responsabilidades

Django entrega HTML no servidor. A leitura do catálogo e o índice público ficam em catalogo/data.py. A validação editorial está em catalogo/validate.py, invocada por validar_catalogo. As views resolvem URLs e organizam o contexto. Templates têm marcação sem JavaScript embutido. static/search.mjs ordena a pesquisa, rules.mjs avalia dependências e versões, commands.mjs trata níveis e área de transferência e store.mjs valida e persiste a coleção. app.mjs liga eventos à interface.

## Dados e exceções

O Git é a fonte dos JSON editoriais. Nenhum formulário escreve no servidor. Sem banco, não há camada SQL, DDL, autenticação ou migrations. O processo guarda somente dados públicos em memória e precisa ser reiniciado após edições. Nunca inclua segredos em um rascunho, pois o repositório é público. A marca public só controla o que o site exibe.

Uma ficha tem ID permanente, inclusive depois de renomear o título. Mantenha o slug estável. A rota pelo ID original é uma alternativa quando o slug muda. O índice vem dos mesmos registros das páginas e ignora rascunhos. A primeira abertura de armazenamento exige ciência do visitante. Preservar versões de exportação e IDs desconhecidos permite atualizar o catálogo sem apagar escolhas anteriores.

## Compatibilidade

Exemplo prático. A pessoa possui o jogo base, mas não Estações. Ao selecionar seus pacotes, Bug Life permanece elegível e PlumbBros indica a falta de Estações. A Core Library é um requisito independente. Ter a biblioteca não confirma o patch. Uma dependência com mínimo nulo exige instalação e não permite inferir uma versão mínima.

## Manutenção

Ao criar ou alterar um padrão, atualize este documento, os README afetados, os testes e o versionamento na mesma entrega. Explique a razão, apresente uma jornada verificável e documente exceções. Prefira dependências locais, funções focadas e comentários sobre motivos e riscos.
