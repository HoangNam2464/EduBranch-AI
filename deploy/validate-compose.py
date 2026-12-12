#!/usr/bin/env python3
"""Validate the resolved Compose deployment without printing interpolation values."""

import argparse
import json
from pathlib import Path
import subprocess
import sys


DATA_MOUNTS = {
    "postgres": (("/var/lib/postgresql/data", "postgres_data"),),
    "redis": (("/data", "redis_data"),),
    "minio": (("/data", "minio_data"),),
    "caddy": (("/data", "caddy_data"), ("/config", "caddy_config")),
}
DEFAULT_VOLUMES = {
    "postgres_data": "casetree-ai_postgres_data",
    "redis_data": "edubranch-ai_redis_data",
    "minio_data": "edubranch-ai_minio_data",
    "caddy_data": "edubranch-ai_caddy_data",
    "caddy_config": "edubranch-ai_caddy_config",
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def docker_output(*arguments):
    return subprocess.run(
        ["docker", *arguments],
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
        text=True,
        timeout=15,
    )


def check_live_volume(service, container_name, target, name):
    require(
        docker_output("volume", "inspect", "--format", "{{.Name}}", name).returncode == 0,
        f"{service} would use a data volume that does not already exist.",
    )
    if not container_name:
        return
    result = docker_output("inspect", "--type", "container", "--format", "{{json .Mounts}}", container_name)
    if result.returncode != 0:
        return
    active_mounts = json.loads(result.stdout)
    require(
        any(mount["Destination"] == target and mount.get("Name") == name for mount in active_mounts),
        f"{service} would change the volume mounted at {target}.",
    )


def check_config(config, release_dir, project_dir, check_default_volumes, check_live_volumes):
    services = config["services"]
    require(config["name"] == "edubranch-ai", "Unexpected Compose project name.")
    for service in ("ai-service", "backend", "frontend"):
        context = Path(services[service]["build"]["context"])
        require(context == release_dir / service, f"Unexpected build directory for {service}.")

    postgres_mounts = {volume["target"]: volume for volume in services["postgres"]["volumes"]}
    init = postgres_mounts["/docker-entrypoint-initdb.d"]
    require(
        init["type"] == "bind" and Path(init["source"]) == project_dir / "infrastructure" / "postgres" / "init",
        "PostgreSQL initialization bind must use the existing project directory.",
    )
    caddy_mounts = {volume["target"]: volume for volume in services["caddy"]["volumes"]}
    caddyfile = caddy_mounts["/etc/caddy/Caddyfile"]
    require(
        caddyfile["type"] == "bind" and Path(caddyfile["source"]) == release_dir / "deploy" / "Caddyfile",
        "Caddy must use the Caddyfile from the release checkout.",
    )
    published = {name: service["ports"] for name, service in services.items() if service.get("ports")}
    require(set(published) == {"caddy"}, "Only Caddy may publish production ports.")
    require(
        {int(port["published"]) for port in published["caddy"]} == {80, 443},
        "Caddy must publish exactly ports 80 and 443.",
    )

    volumes = config["volumes"]
    for service, data_mounts in DATA_MOUNTS.items():
        for target, key in data_mounts:
            require(
                any(
                    mount["type"] == "volume" and mount["target"] == target and mount["source"] == key
                    for mount in services[service]["volumes"]
                ),
                f"Missing expected named data mount for {service}.",
            )
            if check_live_volumes:
                check_live_volume(service, services[service].get("container_name"), target, volumes[key]["name"])
    if check_default_volumes:
        require(
            {key: volumes[key]["name"] for key in DEFAULT_VOLUMES} == DEFAULT_VOLUMES,
            "Unexpected default volume names.",
        )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("release_dir", type=Path)
    parser.add_argument("project_dir", type=Path)
    parser.add_argument("--check-default-volumes", action="store_true")
    parser.add_argument("--check-live-volumes", action="store_true")
    args = parser.parse_args()
    try:
        check_config(
            json.load(sys.stdin),
            args.release_dir,
            args.project_dir,
            args.check_default_volumes,
            args.check_live_volumes,
        )
    except ValueError as error:
        print(f"Compose validation failed: {error}", file=sys.stderr)
        return 1
    except (KeyError, OSError, TypeError, subprocess.TimeoutExpired):
        print("Compose validation failed: required service, path, volume, or Docker result is missing.", file=sys.stderr)
        return 1
    print("Compose project, build paths, binds, public ports and named volumes validated.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
