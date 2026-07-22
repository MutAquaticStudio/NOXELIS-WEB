-- Public Bespoke intake: store a non-reversible daily submission key so the
-- same visitor cannot create duplicate requests while retaining no raw IP.

ALTER TABLE bespoke_requests ADD COLUMN public_submission_key TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_bespoke_requests_public_submission_key
  ON bespoke_requests (public_submission_key)
  WHERE public_submission_key IS NOT NULL;
