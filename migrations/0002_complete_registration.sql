-- The other fields of the form. All but `source` accept NULL: Cadastros sent
-- before this migration do not have them, and imported ones may not either.
ALTER TABLE registrations ADD COLUMN birth_date TEXT; -- YYYY-MM-DD
ALTER TABLE registrations ADD COLUMN address TEXT;
ALTER TABLE registrations ADD COLUMN zip_code TEXT; -- digits only
ALTER TABLE registrations ADD COLUMN instagram TEXT;
ALTER TABLE registrations ADD COLUMN has_credit_restriction INTEGER
    CHECK (has_credit_restriction IN (0, 1));
ALTER TABLE registrations ADD COLUMN has_drivers_license INTEGER
    CHECK (has_drivers_license IN (0, 1));
ALTER TABLE registrations ADD COLUMN about TEXT;
-- Version of the Política de Privacidade accepted when sending.
ALTER TABLE registrations ADD COLUMN policy_version TEXT;
ALTER TABLE registrations ADD COLUMN source TEXT NOT NULL DEFAULT 'site'
    CHECK (source IN ('site', 'import'));
