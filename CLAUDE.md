# CLAUDE.md

## Fluxo de commits

- Ao terminar qualquer alteração no código, sempre sugira os commits a realizar: mensagem no padrão Conventional Commits (em português) e os arquivos/hunks de cada um.
- Nunca execute `git commit` (nem `git push`) sem pedir permissão explícita antes. A sugestão é obrigatória; a persistência só acontece após o "sim" do usuário.
- A permissão vale apenas para os commits apresentados naquele momento, não para alterações futuras.

## Testes por último

Para economizar tempo e tokens, os testes são sempre escritos por último:

1. O usuário pede uma alteração.
2. Implemente a alteração **sem criar nem alterar testes**. Antes de sugerir os commits, rode typecheck, lint e format.
3. Sugira os commits da alteração e liste os testes que pretende escrever (sem escrevê-los).
4. Após a aprovação do usuário, faça os commits da alteração e só então escreva os testes.
5. Rode os testes (e typecheck/lint/format) e sugira um commit separado para os testes, feito por último, seguindo a mesma regra de pedir permissão.
