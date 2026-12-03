-- Run on civifix_ai after backup, with backend stopped. DDL implicitly commits.
-- Legacy complaint deadline column retained for compatibility; old deadlines cleared.
ALTER TABLE assignments MODIFY COLUMN due_at DATETIME NULL DEFAULT NULL;
UPDATE complaints SET deadline = NULL WHERE deadline IS NOT NULL;
