"""Check a reviewed demo bundle against V18. Writes require an explicit --apply."""

import argparse
import asyncio
import hashlib
import json
import re
from datetime import datetime
from io import BytesIO
from pathlib import Path
from uuid import UUID
from zipfile import ZipFile

import asyncpg
from curriculum import LECTURERS, STUDENTS, identity

TABLES = (
    "users",
    "courses",
    "course_enrollments",
    "teaching_materials",
    "cases",
    "case_nodes",
    "case_options",
    "branching_attempts",
    "student_reasoning",
    "review_study_submissions",
    "lecturer_feedback",
    "challenge_support_sessions",
    "challenge_messages",
    "case_rubric_evaluations",
)


def typed(key, value):
    if value is None:
        return None
    if key in ("id", "created_by", "uploaded_by") or key.endswith("_id"):
        return UUID(value)
    if key.endswith("_at"):
        return datetime.fromisoformat(value)
    return value


def read_bundle(path, digest):
    raw = Path(path).read_bytes()
    if hashlib.sha256(raw).hexdigest() != digest:
        raise ValueError("Bundle SHA-256 mismatch")
    with ZipFile(BytesIO(raw)) as package:
        data = json.loads(package.read("manifest.json"))
        rows = data["tables"]
        if set(rows) != set(TABLES):
            raise ValueError("Unexpected table list")
        users = rows["users"]
        expected = {
            (role, name, *identity(name, role))
            for role, names in (("STUDENT", STUDENTS), ("LECTURER", LECTURERS))
            for name in names
        }
        if (
            len(users) != 55
            or {(u["role"], u["full_name"], u["demo_login"], u["email"]) for u in users} != expected
        ):
            raise ValueError("Unexpected account")
        hashes = {u["password_hash"] for u in users}
        if len(hashes) != 55 or not all(re.fullmatch(r"\$2b\$12\$[./A-Za-z0-9]{53}", h) for h in hashes):
            raise ValueError("Missing unique login credentials")
        if not all(
            c["name"].startswith("[Mô phỏng] ") and not c["invite_code_active"] for c in rows["courses"]
        ):
            raise ValueError("Unmarked course or open invitation")
        files = {}
        for m in rows["teaching_materials"]:
            if not 450 <= len(m["preview_text"]) <= 50000:
                raise ValueError("Missing material preview")
            key = m["stored_object_key"]
            if not key.startswith(f"materials/{m['course_id']}/") or ".." in key.split("/"):
                raise ValueError("Invalid material path")
            body = package.read(key)
            if len(body) != m["size_bytes"] or hashlib.sha256(body).hexdigest() != data["objects"][key]:
                raise ValueError("Invalid material")
            files[key] = (body, m["mime_type"])
        if len(files) != 20:
            raise ValueError("Expected 20 materials")
    return rows, [(UUID(root), UUID(case)) for root, case in data["roots"]], files


def store_files(storage, bucket, files, apply):
    for key, (body, mime) in files.items():
        if not any(o.object_name == key for o in storage.list_objects(bucket, prefix=key, recursive=True)):
            if not apply:
                continue
            storage.put_object(bucket, key, BytesIO(body), len(body), content_type=mime)
        response = storage.get_object(bucket, key)
        try:
            if response.read() != body:
                raise ValueError("Different material already exists")
        finally:
            response.close()
            response.release_conn()


async def load(db, storage, bucket, bundle, apply=False):
    rows, roots, files = bundle
    transaction = db.transaction()
    await transaction.start()
    try:
        await db.execute("SET LOCAL lock_timeout='5s'")
        await db.execute("SELECT pg_advisory_xact_lock(hashtext('edubranch:demo:2026'))")
        if set(await db.fetchval("SELECT array_agg(version) FROM public.schema_migrations")) != {
            f"V{i}" for i in range(1, 19)
        }:
            raise ValueError("Expected V18")
        if not storage.bucket_exists(bucket):
            raise ValueError("Missing materials bucket")
        # Verify only this cohort. Temporary tables shadow production tables during checks.
        for table in (*TABLES, "audit_events"):
            await db.execute(
                f"CREATE TEMP TABLE {table} (LIKE public.{table} INCLUDING DEFAULTS) ON COMMIT DROP"
            )
        # LIKE does not inherit the V13 trigger which assigns the case group.
        await db.execute("ALTER TABLE pg_temp.cases ALTER COLUMN case_group_id DROP NOT NULL")
        for table in TABLES:
            columns = list(rows[table][0])
            if not all(re.fullmatch("[a-z_]+", key) for key in columns):
                raise ValueError("Invalid column")
            await db.copy_records_to_table(
                table,
                schema_name="pg_temp",
                columns=columns,
                records=[tuple(typed(k, r[k]) for k in columns) for r in rows[table]],
            )
        await db.executemany("UPDATE pg_temp.cases SET root_node_id=$1 WHERE id=$2", roots)
        failures = await db.fetch(Path(__file__).with_name("verify.sql").read_text(encoding="utf8"))
        if failures:
            raise ValueError([dict(r) for r in failures])
        if await db.fetchval("""SELECT EXISTS (
            SELECT FROM public.users u JOIN pg_temp.users d ON u.id=d.id OR lower(u.email) IN (d.email,d.demo_login) OR u.demo_login=d.demo_login
                OR u.student_code=d.student_code
            UNION ALL SELECT FROM public.courses c JOIN pg_temp.courses d ON c.course_code=d.course_code
            UNION ALL SELECT FROM public.teaching_materials m JOIN pg_temp.teaching_materials d
                ON m.stored_object_key=d.stored_object_key)"""):
            raise ValueError("Existing account, student code, course or material. Import refused.")
        for table in TABLES:
            columns = ",".join(rows[table][0])
            await db.execute(f"INSERT INTO public.{table} ({columns}) SELECT {columns} FROM pg_temp.{table}")
        await db.executemany("UPDATE public.cases SET root_node_id=$1 WHERE id=$2", roots)
        await db.execute("SET CONSTRAINTS ALL IMMEDIATE")
        await asyncio.to_thread(store_files, storage, bucket, files, apply)
    except BaseException:
        await transaction.rollback()
        raise
    if apply:
        await transaction.commit()
    else:
        await transaction.rollback()


async def main():
    from app.core.config import settings
    from app.ingestion.service import _get_minio_client

    parser = argparse.ArgumentParser()
    parser.add_argument("archive")
    parser.add_argument("sha256")
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    bundle = read_bundle(args.archive, args.sha256)
    db = await asyncpg.connect(
        host=settings.postgres_host,
        port=settings.postgres_port,
        database=settings.postgres_db,
        user=settings.postgres_user,
        password=settings.postgres_password,
    )
    try:
        await load(db, _get_minio_client(), settings.minio_bucket_materials, bundle, args.apply)
        print("Committed" if args.apply else "Checked and rolled back")
    finally:
        await db.close()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except Exception as exc:
        raise SystemExit(
            f"Bundle operation failed ({type(exc).__name__}). Check schema, conflicts and storage."
        ) from None
