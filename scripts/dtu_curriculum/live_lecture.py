"""Run a single approved PDF excerpt through a loopback QA application and check the saved graph."""
import argparse
import hashlib
import io
import json
from pathlib import Path
import re
import uuid

import httpx
from pypdf import PdfReader, PdfWriter


def graph_stats(case):
    nodes = {n["id"]: n for n in case["nodes"]}
    depths = {}
    active = set()

    def visit(key):
        if key in depths:
            return depths[key]
        assert key not in active, "cycle"
        active.add(key)
        node = nodes[key]
        choices = node["options"]
        assert not choices if node["is_terminal"] else 2 <= len(choices) <= 4
        assert all(c["option_text"].strip() and c["consequence"].strip() for c in choices)
        depths[key] = max((1 + visit(c["next_node_id"]) for c in choices), default=0)
        active.remove(key)
        return depths[key]

    depth = visit(case["root_node_id"])
    assert len(depths) == len(nodes) and depth > 0
    return {"nodes": len(nodes), "decisions": sum(bool(v) for v in depths.values()), "depth": depth}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("pdf", type=Path)
    parser.add_argument("course", type=uuid.UUID)
    parser.add_argument("name")
    parser.add_argument("start", type=int)
    parser.add_argument("end", type=int)
    parser.add_argument("topic")
    parser.add_argument("--login", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    source = args.pdf.read_bytes()
    reader = PdfReader(io.BytesIO(source))
    assert 1 <= args.start <= args.end <= len(reader.pages)
    writer = PdfWriter()
    for page in reader.pages[args.start - 1:args.end]:
        if re.search(r"\S+@\S+\.\w+|\b0\d{9}\b", page.extract_text()):
            raise ValueError("Review personal information on selected pages first")
        writer.add_page(page)
    part = io.BytesIO()
    writer.write(part)
    record = {"course": str(args.course), "source_sha256": hashlib.sha256(source).hexdigest(),
              "pages": [args.start, args.end], "file": args.name, "topic": args.topic}
    if args.output.exists():
        previous = json.loads(args.output.read_text(encoding="utf8"))
        assert all(previous[k] == v for k, v in record.items())
        record = previous
    def save():
        args.output.write_text(json.dumps(record, indent=2, ensure_ascii=False), encoding="utf8")
    email, password = args.login.read_text(encoding="utf8").splitlines()[1:3]
    with httpx.Client(base_url="http://127.0.0.1:15173/api/v1/", timeout=215, trust_env=False) as api:
        result = api.post("auth/login", json={"email": email, "password": password}).raise_for_status()
        api.headers["Authorization"] = "Bearer " + result.json()["data"]["accessToken"]
        if not record.get("material"):
            result = api.post(f"courses/{args.course}/materials", files={"file": (args.name, part.getvalue(), "application/pdf")})
            material = result.raise_for_status().json()["data"]
            record.update(material=material["id"], ingestion=material["processing_status"], chunks=material["chunk_count"])
            save()
            print(args.name, record["ingestion"], record["chunks"], flush=True)
        assert record["ingestion"] == "COMPLETED" and record["chunks"]
        if "case" not in record:
            key = str(uuid.uuid5(args.course, record["material"] + args.topic))
            result = api.post("cases/generate", json={"courseId": str(args.course),
                "materialIds": [record["material"]], "topicHint": args.topic,
                "learningMode": "BRANCHING_STUDY"}, headers={"Idempotency-Key": key})
            record["generation_http"] = result.status_code
            save()
            record["case"] = result.raise_for_status().json()["data"]["id"]
            save()
        case = api.get("cases/" + record["case"]).raise_for_status().json()["data"]
        grounding = case["grounding"]
        assert case["status"] == "DRAFT" and grounding["provider"] == "gemini"
        assert grounding["materialIds"] == [record["material"]] and grounding["sourceChunks"]
        record.update(model=grounding["model"], sources=len(grounding["sourceChunks"]), **graph_stats(case))
        save()
        print(record, flush=True)


if __name__ == "__main__":
    main()
