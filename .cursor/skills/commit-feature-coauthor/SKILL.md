---
name: commit-feature-coauthor
description: Commits implemented features in this project with Cursor as co-author. Use when a feature is finished, when the user asks to commit, or when advancing the Motor de Cotações implementation.
---

# Commitar feature com coautoria

Como skill preciso que comite as features implementadas como co-autor no projeto conforme irmos avançando.

## Quando aplicar

- Uma feature ou tarefa foi concluída e está pronta para versionar.
- O usuário pedir commit, ou o avanço do projeto exigir registrar o trabalho.

Não commitar no meio de uma implementação incompleta. Não commitar `.env`, `.env.local` nem qualquer arquivo com chave secreta.

## Coautor

Usar exatamente este trailer no final da mensagem:

```
Co-authored-by: Cursor <cursoragent@cursor.com>
```

Não alterar `git config`.

## Fluxo

1. Rodar em paralelo: `git status`, `git diff`, `git log -8 --oneline`.
2. Incluir só os arquivos da feature concluída.
3. Mensagem em 1–2 frases, no estilo do repositório, focada no motivo da mudança.
4. Commit com HEREDOC.
5. Conferir com `git status`.

## Formato

```
feat: descreve a feature concluída

Co-authored-by: Cursor <cursoragent@cursor.com>
```
