"""Opt-in DTU catalog and class import. Never rewrites account identities."""
import argparse
import asyncio
import csv
import hashlib
import json
import os
import re
import unicodedata
from collections import defaultdict
from pathlib import Path
from uuid import NAMESPACE_URL, uuid5

import asyncpg

ROOT = Path(__file__).resolve().parent
LEGACY = json.loads((ROOT / "legacy.json").read_text())
with (ROOT / "subjects.csv").open(encoding="utf-8-sig") as f:
    PROGRAMS = list(csv.DictReader(f))
SUBJECTS = {r["code"]: r["name"] for r in PROGRAMS}
SCOPES = {(r["code"], r["department"], r["major"]) for r in PROGRAMS}
if any(r["name"] != SUBJECTS[r["code"]] for r in PROGRAMS):
    raise ValueError("Conflicting subject names")


def roster(path):
    groups = defaultdict(lambda: {"LECTURER": [], "STUDENT": []})
    emails, codes = set(), set()
    with path.open(encoding="utf-8-sig", newline="") as f:
        reader = csv.reader(f, strict=True)
        if next(reader, []) != "role full_name email student_code subject section semester academic_year department".split():
            raise ValueError("Unexpected roster columns")
        for n, row in enumerate(reader, 2):
            if len(row) != 9:
                raise ValueError(f"Invalid columns at row {n}")
            role, name, email, code, subject, section, term, year, department = (
                unicodedata.normalize("NFC", v.strip()) for v in row
            )
            email = email.lower()
            domain = email.partition("@")[2]
            if (
                role not in ("LECTURER", "STUDENT")
                or subject not in SUBJECTS
                or (role == "LECTURER" and not any(
                    c == subject and d == department for c, d, _ in SCOPES
                ))
                or term not in ("1", "2", "3")
                or not re.fullmatch(r"[0-9]{4}", year)
                or not 1900 <= int(year) <= 9998
                or not re.fullmatch(r"[A-Z0-9][A-Z0-9._-]{0,31}", section)
                or not 2 <= len(name) <= 100
                or not re.fullmatch(r"[^@\s]+@[^@\s.]+(?:\.[^@\s.]+)+", email)
                or email in emails
                or domain == "edubranchai.id.vn"
                or domain.endswith(".edubranchai.id.vn")
                or len(code) > 64 or len(department) > 255 or len(email) > 255
                or (role == "LECTURER") != bool(department)
                or (role == "STUDENT") != bool(code)
                or (code and code.casefold() in codes)
            ):
                raise ValueError(f"Invalid or duplicate roster entry at row {n}")
            emails.add(email)
            codes.add(code.casefold())
            groups[subject, section, int(term), int(year)][role].append((email, name, code, department))
    if len(groups) != 5 or any(
        len(g["LECTURER"]) != 1 or len(g["STUDENT"]) != 20 for g in groups.values()
    ):
        raise ValueError("Expected 5 sections with one lecturer and 20 students each")
    return groups


async def catalog(db):
    current = await db.fetch("SELECT code,name,active FROM subject_catalog")
    for code, name, active in current:
        if code in SUBJECTS and name == SUBJECTS[code] and active:
            continue
        if not active and code not in SUBJECTS:
            continue
        if LEGACY.get(code) != hashlib.sha256(name.encode()).hexdigest() or not active:
            raise ValueError("Catalog changed since audit. Review before importing.")
        if code not in SUBJECTS:
            await db.execute("UPDATE subject_catalog SET active=false WHERE code=$1", code)
    await db.executemany(
        """INSERT INTO subject_catalog(code,name) VALUES($1,$2)
           ON CONFLICT(code) DO UPDATE SET name=excluded.name
           WHERE subject_catalog.name IS DISTINCT FROM excluded.name""",
        SUBJECTS.items(),
    )
    current = await db.fetch("SELECT subject_code,department,major FROM subject_programs")
    if any(tuple(row) not in SCOPES for row in current if row[0] in SUBJECTS):
        raise ValueError("Unexpected program assignment")
    await db.executemany(
        "INSERT INTO subject_programs(subject_code,department,major) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
        sorted(SCOPES),
    )


async def enroll(db, groups, provision=False):
    for (subject, section, term, year), group in groups.items():
        ids = {"LECTURER": [], "STUDENT": []}
        for role, people in group.items():
            for email, name, code, department in people:
                matches = await db.fetch(
                    """SELECT id,role,full_name,email,student_code,is_active,department,
                              demo_login,legacy_demo_login,lecturer_verification_status
                       FROM users WHERE lower(email)=$1 OR lower(demo_login)=$1
                         OR lower(legacy_demo_login)=$1
                         OR ($2::text <> '' AND lower(student_code)=lower($2))""",
                    email, code,
                )
                if provision and not matches:
                    await db.execute(
                        """INSERT INTO users(email,full_name,role,student_code,department,
                                              lecturer_verification_status,password_hash)
                           VALUES ($1,$2,$3,$4,$5,$6,NULL)""",
                        email, name, role, code or None, department or None,
                        "PENDING" if role == "LECTURER" else "NOT_APPLICABLE",
                    )
                    continue
                user = matches[0] if len(matches) == 1 else None
                if (
                    not user or not user["is_active"] or user["role"] != role
                    or user["email"].lower() != email or user["full_name"] != name
                    or user["demo_login"] or user["legacy_demo_login"]
                    or (role == "STUDENT" and user["student_code"] != code)
                    or (role == "LECTURER" and (
                        user["department"] != department or
                        user["lecturer_verification_status"] not in (
                            ("VERIFIED", "PENDING") if provision else ("VERIFIED",)
                        )
                    ))
                ):
                    raise ValueError(f"Check account for {subject} {section}, {role} #{len(ids[role])+1}")
                ids[role].append(user["id"])
        if provision:
            continue
        teacher = ids["LECTURER"][0]
        cid = uuid5(NAMESPACE_URL, f"EduBranch/dtu/pilot-1/{subject}/{section}/{term}/{year}")
        rows = await db.fetch(
            """SELECT id, lecturer_id, name, course_code, section_code, semester, academic_year, is_active FROM courses
               WHERE id=$1 OR (upper(trim(course_code))=$2 AND upper(section_code)=$3 AND semester=$4 AND academic_year=$5)""",
            cid, subject, section, term, year,
        )
        expected = (cid, teacher, SUBJECTS[subject], subject, section, term, year, True)
        if rows and (len(rows) != 1 or tuple(rows[0]) != expected):
            raise ValueError("Section conflicts with an existing course")
        if not rows:
            await db.execute(
                """INSERT INTO courses(id,lecturer_id,name,course_code,section_code,semester,academic_year,invite_code_active)
                   VALUES($1,$2,$3,$4,$5,$6,$7,false)""", *expected[:7],
            )
        existing = {r[0] for r in await db.fetch(
            "SELECT student_id FROM course_enrollments WHERE course_id=$1", cid
        )}
        students = set(ids["STUDENT"])
        if not existing.issubset(students):
            raise ValueError("Existing enrollment differs. No student was removed.")
        await db.executemany(
            "INSERT INTO course_enrollments(course_id,student_id) VALUES($1,$2)",
            [(cid, sid) for sid in students - existing],
        )


async def sync(db, groups, apply=False, provision=False):
    tx = db.transaction(isolation="serializable")
    await tx.start()
    try:
        await db.execute("SET LOCAL lock_timeout='5s'")
        await db.execute("LOCK TABLE subject_catalog,subject_programs IN SHARE ROW EXCLUSIVE MODE")
        if groups:
            await db.execute("LOCK TABLE users,courses,course_enrollments IN SHARE ROW EXCLUSIVE MODE")
        if not provision:
            await catalog(db)
        if groups:
            await enroll(db, groups, provision)
    except BaseException:
        await tx.rollback()
        raise
    if apply:
        await tx.commit()
    else:
        await tx.rollback()


async def main():
    parser = argparse.ArgumentParser()
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument("--catalog-only", action="store_true")
    action.add_argument("--roster", type=Path)
    parser.add_argument("--apply", action="store_true")
    parser.add_argument("--accounts-only", action="store_true")
    args = parser.parse_args()
    if args.accounts_only and not args.roster:
        parser.error("--accounts-only requires --roster")
    groups = roster(args.roster) if args.roster else {}
    db = await asyncpg.connect(os.environ["DTU_SYNC_DSN"])
    try:
        await sync(db, groups, args.apply, args.accounts_only)
        print("Committed" if args.apply else "Rolled back", "accounts only" if args.accounts_only else f"{len(SUBJECTS)} subjects, {len(groups)} classes")
    finally:
        await db.close()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except (asyncpg.PostgresError, OSError, UnicodeError, csv.Error):
        raise SystemExit("Database or file error. Check input and connection privately.") from None
