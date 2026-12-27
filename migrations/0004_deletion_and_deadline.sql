-- Who exported or deleted Cadastros, and when. Never anything about a Candidata:
-- not even the id of the Cadastro.
CREATE TABLE audit_log (
    id INTEGER PRIMARY KEY,
    -- `expire` is the daily routine, the only one that nobody signs.
    action TEXT NOT NULL CHECK (action IN ('export', 'delete', 'expire')),
    email TEXT CHECK ((email IS NULL) = (action = 'expire')),
    -- ISO 8601, in UTC.
    done_at TEXT NOT NULL,
    quantity INTEGER NOT NULL
) STRICT;

-- When a Cadastro was brought from the old site: ISO 8601, in UTC. The deadline
-- of an imported one counts from it too, so a date in any other format is refused.
ALTER TABLE registrations ADD COLUMN imported_at TEXT
    CHECK (
        (imported_at IS NOT NULL) = (source = 'import')
        AND imported_at IS strftime('%Y-%m-%dT%H:%M:%fZ', imported_at)
    );
