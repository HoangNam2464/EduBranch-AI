"""Build an isolated local PostgreSQL and MinIO pair. No remote destination option."""

import asyncio
import os
import secrets
import subprocess
import time
from datetime import datetime
from io import BytesIO

import asyncpg
from docx import Document
from minio import Minio
from pypdf import PdfReader
from seed import BUCKET, END, START, Dataset


def docker(*args, data=None, env=None):
    result = subprocess.run(
        ["docker", *args], input=data, stdout=subprocess.PIPE, env={**os.environ, **(env or {})}, check=True
    )
    return result.stdout


def port(container, number):
    binding = docker("port", container, str(number)).decode().strip()
    if not binding.startswith("127.0.0.1:"):
        raise RuntimeError("Expected loopback binding")
    return int(binding.split(":")[-1])


def dump(*flags):
    return docker(
        "exec",
        "edubranch_postgres",
        "sh",
        "-ec",
        'pg_dump --no-owner --no-acl -U "$POSTGRES_USER" -d "$POSTGRES_DB" "$@"',
        "sh",
        *flags,
    )


def validate(data):
    for table, rows in data.rows.items():
        if not rows or any(
            not START <= v < END for row in rows for v in row.values() if isinstance(v, datetime)
        ):
            raise ValueError(table)
    for row in data.rows["teaching_materials"]:
        key = row["stored_object_key"]
        content, _ = data.files[key]
        if key.endswith(".pdf"):
            text = "\n".join(p.extract_text() for p in PdfReader(BytesIO(content)).pages)
        else:
            doc = Document(BytesIO(content))
            text = "\n\n".join(p.text for p in doc.paragraphs)
            for table in doc.tables:
                text += "\n\n" + "\n".join(" | ".join(c.text for c in r.cells) for r in table.rows)
        row["preview_text"] = text.strip()
        if len(text) < 450 or "quan sát" not in text:
            raise ValueError(key)


async def main():
    if os.getenv("DOCKER_HOST") or not docker(
        "context", "inspect", "--format", "{{.Endpoints.docker.Host}}"
    ).startswith((b"npipe://", b"unix://")):
        raise RuntimeError("A local Docker context is required")
    data = Dataset().build()
    validate(data)
    schema = dump("--schema-only") + dump("--data-only", "--table=public.schema_migrations")
    ident = "edubranch-demo-" + secrets.token_hex(4)
    pg, store = ident + "-postgres", ident + "-minio"
    credentials = {
        "POSTGRES_USER": "demo",
        "POSTGRES_DB": "edubranch_demo_2y",
        "POSTGRES_PASSWORD": secrets.token_urlsafe(32),
    }
    keys = {
        "MINIO_ROOT_USER": "demo" + secrets.token_hex(6),
        "MINIO_ROOT_PASSWORD": secrets.token_urlsafe(32),
    }
    print("Isolated Docker containers:", pg, store, flush=True)
    for name, number, env, image, command, mount in [
        (pg, 5432, credentials, "pgvector/pgvector:pg16", [], "/var/lib/postgresql/data"),
        (store, 9000, keys, "cgr.dev/chainguard/minio:latest", ["server", "/data"], "/data"),
    ]:
        docker(
            "run",
            "-d",
            "--pull=never",
            "--name",
            name,
            "-p",
            f"127.0.0.1::{number}",
            "-v",
            f"{name}-data:{mount}",
            *[arg for k in env for arg in ("-e", k)],
            image,
            *command,
            env=env,
        )
    for _ in range(60):
        try:
            docker(
                "exec", pg, "pg_isready", "-h", "127.0.0.1", "-U", "demo", "-d", credentials["POSTGRES_DB"]
            )
            break
        except subprocess.CalledProcessError:
            time.sleep(0.5)
    else:
        raise RuntimeError("PostgreSQL startup timeout")
    docker(
        "exec",
        "-i",
        pg,
        "psql",
        "-Xq",
        "-v",
        "ON_ERROR_STOP=1",
        "-U",
        "demo",
        "-d",
        credentials["POSTGRES_DB"],
        data=schema,
    )
    db = await asyncpg.connect(
        host="127.0.0.1",
        port=port(pg, 5432),
        database=credentials["POSTGRES_DB"],
        user="demo",
        password=credentials["POSTGRES_PASSWORD"],
    )
    storage = Minio(
        f"127.0.0.1:{port(store, 9000)}", keys["MINIO_ROOT_USER"], keys["MINIO_ROOT_PASSWORD"], secure=False
    )
    try:
        versions = set(await db.fetchval("SELECT array_agg(version) FROM schema_migrations"))
        if versions != {f"V{i}" for i in range(1, 19)}:
            raise RuntimeError("Requires migrations V1 through V18")
        await data.persist(db, storage)
        for table, rows in data.rows.items():
            count = await db.fetchval(f"SELECT count(*) FROM {table}")
            if count != len(rows):
                raise RuntimeError(table)
            print(table, count)
        print("Objects verified:", len(list(storage.list_objects(BUCKET, recursive=True))))
    finally:
        await db.close()


if __name__ == "__main__":
    asyncio.run(main())
