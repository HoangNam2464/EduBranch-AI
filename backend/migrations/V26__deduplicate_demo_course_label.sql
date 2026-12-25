-- Only remove the redundant demo label from the legacy two-year sample.
-- Preserve the disclosure in the description and leave invitation settings untouched.
UPDATE courses
SET name = substr(name, char_length('[Mô phỏng] ') + 1),
    updated_at = now()
WHERE starts_with(name, '[Mô phỏng] ')
  AND description LIKE '%Dữ liệu mô phỏng.%'
  AND length(btrim(substr(name, char_length('[Mô phỏng] ') + 1))) >= 2;
