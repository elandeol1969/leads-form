-- Execute no SQL Editor do projeto Supabase que contem public."Leads".
ALTER TABLE public."Leads" ENABLE ROW LEVEL SECURITY;

GRANT INSERT (nome, email, telefone) ON TABLE public."Leads" TO anon;

CREATE POLICY "Formulario permite cadastro anonimo"
ON public."Leads"
FOR INSERT
TO anon
WITH CHECK (true);
