"""Prepare a private, offline release bundle. This command does not connect to a server."""

import hashlib
import json
import secrets
import subprocess
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

import bcrypt
from create_local import validate
from seed import Dataset


def protect(raw):
    # The secret enters Windows PowerShell on stdin, never on its command line.
    result = subprocess.run(
        [
            "powershell.exe",
            "-NoProfile",
            "-NonInteractive",
            "-Command",
            "$ErrorActionPreference='Stop';Add-Type -AssemblyName System.Security;"
            "$s=[Console]::OpenStandardInput();$m=New-Object IO.MemoryStream;$s.CopyTo($m);"
            "$b=[Security.Cryptography.ProtectedData]::Protect($m.ToArray(),$null,'CurrentUser');"
            "[Console]::OpenStandardOutput().Write($b,0,$b.Length)",
        ],
        input=raw,
        stdout=subprocess.PIPE,
        check=True,
    )
    if not result.stdout:
        raise RuntimeError("Windows credential storage unavailable")
    return result.stdout


def prepare():
    data = Dataset().build()
    validate(data)
    # Activity on the demo timeline must not appear in the operational audit log.
    del data.rows["audit_events"]
    for course in data.rows["courses"]:
        course["name"] = "[Mô phỏng] " + course["name"]
    passwords = {}
    for user in data.rows["users"]:
        if user["role"] not in ("STUDENT", "LECTURER") or not user["demo_login"].endswith("@gmail.com"):
            raise ValueError("Unexpected identity")
        password = secrets.token_urlsafe(21) + "aA1!"
        passwords[user["demo_login"]] = password
        user["password_hash"] = bcrypt.hashpw(password.encode(), bcrypt.gensalt(rounds=12)).decode()
    if len(set(passwords.values())) != 55:
        raise ValueError("Expected 55 distinct passwords")
    return data, passwords


def write_bundle(data, passwords):
    directory = Path.home() / ".edubranch" / ("demo-" + secrets.token_hex(5))
    directory.mkdir(parents=True, exist_ok=False)
    import csv

    with (directory / "roster.csv").open("w", encoding="utf-8-sig", newline="") as out:
        writer = csv.writer(out)
        writer.writerow(["Vai trò", "Họ tên", "Tên đăng nhập"])
        writer.writerows((u["role"], u["full_name"], u["demo_login"]) for u in data.rows["users"])
    (directory / "accounts.dpapi").write_bytes(protect(json.dumps(passwords).encode()))
    payload = {
        "tables": data.rows,
        "roots": data.roots,
        "objects": {k: hashlib.sha256(v[0]).hexdigest() for k, v in data.files.items()},
    }
    archive = directory / "courses.zip"
    with ZipFile(archive, "x", compression=ZIP_DEFLATED) as package:
        package.writestr("manifest.json", json.dumps(payload, default=str, ensure_ascii=False))
        for key, (blob, _) in data.files.items():
            package.writestr(key, blob)
    (directory / "SHA256SUMS").write_text(
        hashlib.sha256(archive.read_bytes()).hexdigest() + "  courses.zip\n"
    )
    import shutil

    shutil.copyfile(Path(__file__).with_name("account.ps1"), directory / "account.ps1")
    print(directory)
    return directory


if __name__ == "__main__":
    write_bundle(*prepare())
