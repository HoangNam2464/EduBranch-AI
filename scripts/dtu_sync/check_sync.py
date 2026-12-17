"""Integration checks on temporary copies of the app tables only."""
import asyncio
import csv
import os
from pathlib import Path
from tempfile import TemporaryDirectory

import asyncpg

from sync import SUBJECTS, roster, sync


async def check():
    db = await asyncpg.connect(os.environ["DTU_SYNC_TEST_DSN"])
    try:
        for table in ("users", "courses", "course_enrollments", "subject_catalog", "subject_programs"):
            await db.execute(f"CREATE TEMP TABLE {table} (LIKE public.{table} INCLUDING ALL)")
        await db.execute("SET search_path TO pg_temp, public")
        await db.execute("INSERT INTO subject_catalog VALUES('IS 301','IS 301',true)")
        rows = []
        for section in "BDFHS":
            for n in range(21):
                role = "STUDENT" if n else "LECTURER"
                code = f"T{section}{n}" if n else ""
                name = f"Test {section} {n}"
                mail = f"{section.lower()}{n}@example.invalid"
                rows.append([role, name, mail, code, "CS 462", section, "1", "2026", "" if n else "softwareSecurity"])
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / "fixture.csv"
            def parse(data):
                with path.open("w", newline="", encoding="utf-8") as f:
                    writer = csv.writer(f)
                    writer.writerow("role full_name email student_code subject section semester academic_year department".split())
                    writer.writerows(data)
                return roster(path)
            for bad in (rows[:-1], rows + rows[:1], rows[:-1] + [rows[1]]):
                try:
                    parse(bad)
                except ValueError:
                    continue
                raise AssertionError("Bad roster accepted")
            groups = parse(rows)
        for _ in range(2):
            await sync(db, groups, True, provision=True)
        assert await db.fetchval("select count(*) from users where password_hash is null") == 105
        assert await db.fetchval("select count(*) from users where lecturer_verification_status='PENDING'") == 5
        try:
            await sync(db, groups, True)
        except ValueError:
            assert await db.fetchval("select count(*) from courses") == 0
        else:
            raise AssertionError("Unverified lecturer accepted")
        await db.execute("UPDATE users SET lecturer_verification_status='VERIFIED' WHERE role='LECTURER'")
        await sync(db, groups)
        assert await db.fetchval("select count(*) from courses") == 0
        assert await db.fetchval("select count(*) from subject_catalog") == 1
        await db.execute("UPDATE users SET full_name='Mismatch' WHERE student_code='TS20'")
        try:
            await sync(db, groups, True)
        except ValueError:
            assert await db.fetchval("select count(*) from course_enrollments") == 0
        else:
            raise AssertionError("Identity mismatch accepted")
        await db.execute("UPDATE users SET full_name='Test S 20' WHERE student_code='TS20'")
        for _ in range(2):
            await sync(db, groups, True)
            assert await db.fetchval("SELECT count(*) FROM subject_programs") == 26
            assert await db.fetchval("SELECT count(DISTINCT department) FROM subject_programs") == 5
            assert await db.fetchval("SELECT count(*) FROM subject_programs WHERE subject_code='FIN 301'") == 2
            assert dict(await db.fetch("select code,name from subject_catalog")) == SUBJECTS
            assert await db.fetchval("select count(distinct lecturer_id) from courses") == 5
            assert await db.fetchval("select count(distinct student_id) from course_enrollments") == 100
            sizes = await db.fetch("select count(*) from course_enrollments group by course_id")
            assert [r[0] for r in sizes] == [20] * 5
        await db.execute("UPDATE subject_catalog SET name='Changed' WHERE code='CS 462'")
        try:
            await sync(db, {}, True)
        except ValueError:
            print("PASS: input validation, rollback, identity, rerun, 5 x 20, catalog drift")
        else:
            raise AssertionError("Overwrote changed catalog")
    finally:
        await db.close()


if __name__ == "__main__":
    asyncio.run(check())
