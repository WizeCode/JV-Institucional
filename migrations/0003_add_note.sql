-- The Observação of the Análise. Empty when there is none.
ALTER TABLE registrations ADD COLUMN note TEXT NOT NULL DEFAULT '';

-- To find the other Cadastros of the same CPF.
CREATE INDEX registrations_by_cpf ON registrations (cpf);
