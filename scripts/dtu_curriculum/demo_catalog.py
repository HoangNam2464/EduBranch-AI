"""Print an isolated demo seed to stdout. Never connect to a database on import."""

import json
from pathlib import Path


def sql(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


def main() -> None:
    records = json.loads(Path(__file__).with_name("majors-2026.json").read_text(encoding="utf-8"))
    assert len({r["name"] for r in records}) == len(records) == 53
    print("""BEGIN;
DO $$
BEGIN
    IF (SELECT count(*) FROM users) <> 1 OR NOT EXISTS (
        SELECT 1 FROM users WHERE email = 'lab17@example.test' AND role = 'LECTURER'
    ) THEN
        RAISE EXCEPTION 'Only run this on the isolated single-user DTU demo database';
    END IF;
END $$;
CREATE TEMP TABLE programs(code text, name text, source text) ON COMMIT DROP;
INSERT INTO programs VALUES""")
    print(",\n".join(
        f"('DEMO-DTU-{idx:02d}', {sql(row['name'])}, {sql(row['url'])})"
        for idx, row in enumerate(records, 1)
    ) + ";")
    print("""INSERT INTO subject_catalog(code, name)
SELECT code, 'Nhập môn ' || name || ' (minh họa)' FROM programs
ON CONFLICT DO NOTHING;
INSERT INTO courses(name, description, course_code, lecturer_id, invite_code_active)
SELECT 'Nhập môn ' || p.name, 'Lớp minh họa, mã nội bộ. Nguồn tên ngành — ' || p.source,
       p.code, u.id, false
FROM programs p CROSS JOIN users u
WHERE NOT EXISTS (SELECT 1 FROM courses c WHERE c.course_code = p.code);
COMMIT;""")


if __name__ == "__main__":
    main()
