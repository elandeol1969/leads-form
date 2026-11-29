# Formulário de leads

O formulário envia `nome`, `email` e `telefone` diretamente para a tabela
`public."Leads"` usando a chave pública `anon` do Supabase. O pedido usa
`return=minimal`, portanto não precisa de uma política de leitura para confirmar
o cadastro.

O DDD deve ser um código brasileiro atribuído; o telefone deve conter nove
algarismos e é formatado automaticamente como `99999-9999`. Números fixos de
oito algarismos não são aceitos. A lista de DDDs deve ser atualizada quando
houver alterações no [plano da Anatel](https://www.anatel.gov.br/paineis/areas-tarifarias/codigos-nacionais).

## Configuração local

1. Instale o Node.js, caso ainda não esteja instalado.
2. Crie `.env.local` a partir de [.env.example](.env.example) e preencha a URL
   do projeto e a chave pública `anon` do Supabase. Use
   valores sem aspas, no formato `NOME=valor`.
3. Na pasta do formulário, execute `node configurar.js`. Esse comando gera
   `config.local.js`, que é carregado pela página.
4. Abra `index.html` no navegador. Execute o comando novamente sempre que
   alterar `.env.local`.

`.env.local` e `config.local.js` são ignorados pelo Git. Como a página acessa o
Supabase diretamente, a chave pública permanece visível no navegador e nas
requisições. Não use uma chave secreta ou `service_role`: proteja os dados com
RLS e permissões adequadas. Se o código já foi enviado ao GitHub, remover a
chave do arquivo atual não a remove do histórico de commits.

## Implantação na Vercel

1. Nas variáveis de ambiente do projeto na Vercel, defina `SUPABASE_URL` com a
   URL do projeto Supabase e `SUPABASE_ANON_KEY` com sua chave pública `anon`.
   Selecione os ambientes de implantação desejados, inclusive Production.
2. Publique estas alterações no repositório conectado e faça uma nova
   implantação. O arquivo [vercel.json](vercel.json) executa
   `node configurar.js --build` e publica a pasta `dist`; o comando gera
   `config.local.js` a partir das variáveis de ambiente.
3. Caso exista uma sobrescrita de Build Command ou Output Directory nas
   configurações da Vercel, remova-a ou configure, respectivamente,
   `node configurar.js --build` e `dist`. Após mudar variáveis ou configurações,
   faça uma nova implantação.
4. Verifique se `config.local.js` está acessível no endereço do site. Em seguida,
   teste um cadastro e confirme o registro no Supabase.

Essas variáveis são usadas no build; configurá-las isoladamente não disponibiliza
a configuração ao navegador. A chave gerada no arquivo é pública: nunca use uma
chave secreta ou `service_role`.

## Permitir cadastros no Supabase

1. No painel do projeto Supabase usado pelo formulário, abra **SQL Editor**.
2. Confira em **Authentication / Policies** ou no editor de políticas da tabela
   se já existe uma política chamada `Formulario permite cadastro anonimo`. Caso
   exista, avalie sua configuração antes de executar o script; o script não
   substitui nem remove políticas existentes.
3. Execute o conteúdo de [supabase-leads-insert.sql](supabase-leads-insert.sql).
   Ele mantém a RLS habilitada e adiciona uma política de `INSERT` para `anon`,
   além de conceder permissão de inserção nas três colunas enviadas.
4. Envie o formulário novamente e confirme no painel do Supabase que o registro
   foi inserido. Os campos obrigatórios não enviados, como `id` e
   `data_cadastro`, precisam ter valores padrão gerados pelo banco.

Essa política permite que **qualquer pessoa** envie inserções anônimas, inclusive
fora do formulário. Ela não concede leitura, alteração ou exclusão, mas também
não remove permissões ou políticas existentes. Revise as demais políticas e
permissões, pois podem permitir outras operações ou bloquear inserções; considere
proteção contra spam e limitação de requisições para um formulário público.
Não coloque uma chave `service_role` ou outra chave secreta no navegador.
