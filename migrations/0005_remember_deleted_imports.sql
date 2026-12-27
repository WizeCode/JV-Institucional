-- Ids of the imported Cadastros that were deleted, by the client or by the 2
-- year rule, so that running the import again never brings them back. The id is
-- the number of the entry in the old site: nothing about the Candidata.
CREATE TABLE deleted_imports (id TEXT PRIMARY KEY) STRICT;

CREATE TRIGGER remember_deleted_import
AFTER DELETE ON registrations
WHEN OLD.source = 'import'
BEGIN
    INSERT OR IGNORE INTO deleted_imports (id) VALUES (OLD.id);
END;
