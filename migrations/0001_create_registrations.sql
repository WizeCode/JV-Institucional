-- One row for each Cadastro. The same person may have more than one.
CREATE TABLE registrations (
    id TEXT PRIMARY KEY,
    -- ISO 8601, in UTC: in this format the order of the text is the order in time.
    sent_at TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new'
        CHECK (status IN ('new', 'in_review', 'approved', 'rejected')),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    -- Digits only, so that a search works with or without punctuation.
    cpf TEXT NOT NULL,
    city TEXT NOT NULL,
    email TEXT NOT NULL,
    -- Digits only, with the area code and without the country code.
    phone TEXT NOT NULL
) STRICT;

CREATE INDEX registrations_by_sent_at ON registrations (sent_at);
