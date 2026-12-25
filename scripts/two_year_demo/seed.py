"""Populate a new, isolated EduBranch training database. No production connection."""

import json
import random
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from io import BytesIO
from uuid import NAMESPACE_URL, uuid5

from curriculum import LECTURERS, STUDENTS, SYLLABI, identity
from materials import documents

BUCKET = "edubranch-demo-2y"
START = datetime(2024, 12, 15, 8, tzinfo=timezone(timedelta(hours=7)))
END = START.replace(year=2026)
DAY = timedelta(days=1)
MIN = timedelta(minutes=1)


def uid(*keys):
    return uuid5(NAMESPACE_URL, "edubranch/demo/2026/" + "/".join(map(str, keys)))


class Dataset:
    def __init__(self):
        self.rows = defaultdict(list)
        for table in (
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
            "audit_events",
        ):
            self.rows[table] = []
        self.files = {}
        self.roots = []
        self.rng = random.Random(20261214)

    def add(self, table, key, **fields):
        row = dict(id=uid(table, key), **fields)
        self.rows[table].append(row)
        return row["id"]

    def audit(self, actor, event, target, at):
        self.add(
            "audit_events",
            len(self.rows["audit_events"]),
            actor_id=actor,
            target_id=target,
            event_type=event,
            outcome="SUCCESS",
            created_at=at,
            meta=json.dumps({"source": "fictional-coursework-2026"}),
        )

    def build(self):
        people = {}
        for role, names in [("LECTURER", LECTURERS), ("STUDENT", STUDENTS)]:
            for n, name in enumerate(names, 1):
                at = START + (n % 8) * DAY + n * MIN
                login, contact = identity(name, role)
                people[role, n] = self.add(
                    "users",
                    (role, n),
                    email=contact,
                    demo_login=login,
                    full_name=name,
                    role=role,
                    student_code=f"2901{n:07}" if role == "STUDENT" else None,
                    department="Quản trị kinh doanh" if role == "LECTURER" else None,
                    lecturer_verification_status="VERIFIED" if role == "LECTURER" else "NOT_APPLICABLE",
                    lecturer_verified_at=at + DAY if role == "LECTURER" else None,
                    created_at=at,
                    updated_at=at + DAY,
                )
                self.audit(people[role, n], "LOGIN_SUCCEEDED", None, at + DAY + 5 * MIN)
        for i, syllabus in enumerate(SYLLABI):
            teacher = people["LECTURER", i % 5 + 1]
            at = START + [14, 30, 95, 225, 241, 377, 398, 470, 580, 595][i] * DAY
            code = f"QTKD{201 + i}"
            course = self.add(
                "courses",
                i,
                lecturer_id=teacher,
                course_code=code,
                name=syllabus[0],
                description=f"Thực hành phân tích và giảm tỷ lệ {syllabus[1]}. Dữ liệu mô phỏng.",
                invite_code_active=False,
                created_at=at,
                updated_at=at,
            )
            for k, (filename, mime, data) in enumerate(documents(syllabus)):
                key = f"materials/{course}/{uid(i, k)}/{uid('file', i, k)}.{filename.split('.')[-1]}"
                self.files[key] = (data, mime)
                uploaded = at + DAY + k * 20 * MIN
                material = self.add(
                    "teaching_materials",
                    (i, k),
                    original_filename=f"{syllabus[0]} - {filename}",
                    stored_object_key=key,
                    mime_type=mime,
                    size_bytes=len(data),
                    course_id=course,
                    uploaded_by=teacher,
                    processing_status="PENDING",
                    uploaded_at=uploaded,
                    updated_at=uploaded,
                )
                self.audit(teacher, "MATERIAL_UPLOADED", material, uploaded)
            group = []
            for n in range(1, 51):
                if (n + i * 3) % 10 >= 4:
                    continue
                student = people["STUDENT", n]
                joined = at + (2 + n % 5) * DAY + n * MIN
                self.add(
                    "course_enrollments", (i, n), course_id=course, student_id=student, enrolled_at=joined
                )
                self.audit(student, "LOGIN_SUCCEEDED", None, joined - 5 * MIN)
                group.append((n, student))
            for j, topic in enumerate(syllabus[-1]):
                self.case(i, j, teacher, course, group, topic, at + (9 + j * 24) * DAY)
        self.audit(people["LECTURER", 5], "LOGIN_SUCCEEDED", None, END - DAY + 90 * MIN)
        return self

    def case(self, i, j, teacher, course, group, topic, at):
        name, metric, base, goal, a, risk_a, b, risk_b, _ = SYLLABI[i]
        rate = base + j
        gap = rate - goal
        status = (
            "PUBLISHED" if i < 8 or j < 2 or (i == 9 and j == 4) else ["DRAFT", "REVIEWED", "APPROVED"][j - 2]
        )
        branch = j % 2 == 0
        context = f"{topic}. Trong 1.000 quan sát có {rate * 10} trường hợp {metric}. Mục tiêu là không vượt {goal}%."
        problem = f"Chọn giữa {a} và {b}. Cần giảm bao nhiêu trường hợp và khi nào nên dừng thử nghiệm?"
        published = at + 3 * DAY
        case = self.add(
            "cases",
            (i, j),
            course_id=course,
            created_by=teacher,
            title=topic,
            description=name + ". " + context,
            context_text=context,
            problem_text=problem,
            status=status,
            learning_mode="BRANCHING_STUDY" if branch else "REVIEW_STUDY",
            max_attempts=2 if branch else None,
            created_at=at,
            updated_at=at + ["DRAFT", "REVIEWED", "APPROVED", "PUBLISHED"].index(status) * DAY,
        )
        self.audit(teacher, "CASE_GENERATED", case, at)
        if status != "DRAFT":
            self.add(
                "case_rubric_evaluations",
                case,
                case_id=case,
                evaluator_id=teacher,
                realism_score=4 + i % 2,
                difficulty_score=2 + j % 4,
                alignment_score=4 + j % 2,
                notes=f"Đối chiếu {metric} với mức {goal}%. Cần giải thích cách chọn mẫu cho {topic.lower()}.",
                created_at=at + DAY,
                updated_at=at + DAY,
            )
            self.audit(teacher, "CASE_STATUS_CHANGED", case, self.rows["cases"][-1]["updated_at"])
        choices = [(a, risk_a), (b, risk_b)]
        if branch:
            nodes = [
                self.add(
                    "case_nodes",
                    (case, x),
                    case_id=case,
                    situation=text,
                    node_index=x,
                    is_terminal=x >= 3,
                    is_pivotal=x == 0,
                )
                for x, text in enumerate(
                    [
                        context + " " + problem,
                        f"Đã chọn {a} nhưng {risk_a}. Xử lý thế nào?",
                        f"Đã chọn {b} nhưng {risk_b}. Điều chỉnh ra sao?",
                        f"Nhóm thử nghiệm đạt ngưỡng {goal}% về {metric}. Giữ nhóm đối chứng thêm hai tuần.",
                        f"Tỷ lệ {metric} còn {goal + 3}%. Cần kiểm tra chi phí trước khi mở rộng.",
                        f"Tỷ lệ {metric} vẫn là {rate}%. Dừng mở rộng và rà soát mẫu.",
                    ]
                )
            ]
            self.roots.append((nodes[0], case))
            options = {}
            for x, options_for_node in enumerate(
                [
                    choices,
                    [("Giới hạn ở nhóm thử nghiệm", "Có thời gian hiệu chỉnh"), ("Mở rộng ngay", risk_a)],
                    [
                        ("Không đổi kế hoạch", risk_b),
                        ("Thu hẹp quy mô và đo lại", "Có thêm dữ liệu đối chứng"),
                    ],
                ]
            ):
                for y, (action, effect) in enumerate(options_for_node):
                    dest = [[1, 2], [3, 4], [5, 3]][x][y]
                    option = self.add(
                        "case_options",
                        (case, x, y),
                        node_id=nodes[x],
                        option_index=y,
                        option_text=action,
                        consequence=effect,
                        next_node_id=nodes[dest],
                    )
                    options[x, y] = option, dest, action
        if status != "PUBLISHED":
            return
        for n, student in group:
            if (n + i + j) % 13 == 0:
                continue
            start = published + self.rng.randint(1, 18) * DAY + self.rng.randint(0, 650) * MIN
            self.audit(student, "LOGIN_SUCCEEDED", None, start - 3 * MIN)
            if i == 9 and j == 4:
                start = published + (1 + n % 12) * DAY + n * MIN
            selection = (n + i + j) % 2
            action, risk = choices[selection]
            sample = 100 + 10 * ((n * 7 + i + j) % 53)
            duration = 2 + n % 5
            limit = sample * goal // 100
            analysis = self.rng.choice(
                [
                    f"Tôi tính chênh lệch {gap} điểm phần trăm. Với {sample} quan sát, ngưỡng tối đa là {limit} trường hợp {metric}.",
                    f"Ở {topic.lower()}, để từ {rate}% về {goal}% cần giảm {gap * 10} trường hợp trên 1.000. Tôi đề nghị kiểm tra {sample} mẫu.",
                    f"Nhóm của tôi sẽ đo {sample} quan sát về {metric} trong {duration} tuần. Nếu vượt {limit} trường hợp thì chưa đạt mục tiêu.",
                    f"Giả sử tỷ lệ {rate}% giữ nguyên, tôi dự kiến khoảng {round(rate * sample / 100)} trường hợp trong {sample} quan sát, trong khi ngưỡng là {limit}.",
                ]
            )
            solution = f"Thử {action} trong {duration} tuần trên {sample} quan sát."
            reason = f"Với {topic.lower()}, tôi chọn {action} vì có thể kiểm tra bằng nhóm đối chứng. Rủi ro là {risk}."
            if n % 4 == 0:
                reason = f"Tôi ưu tiên {action} để giảm tỷ lệ {metric}. Tôi chưa tính chi phí."
            feedback = (
                f"Em cần ước lượng chi phí khi {risk}."
                if n % 4 == 0
                else f"Giải thích vì sao {sample} quan sát đại diện được cho {topic.lower()}."
            )
            feedback += f" Hãy đối chiếu kết quả với ngưỡng {limit} trên {sample}."
            reflection = f"Tôi sẽ bổ sung bảng chi phí và dừng nếu quá {limit}/{sample} trường hợp {metric} sau {duration} tuần."
            reviewed = (n + i + j) % 5 != 0
            reflected = reviewed and (n + j) % 3 != 0
            key = (case, n)
            if branch:
                complete = (n + i + j) % 11 != 0
                for attempt in range(1, 3 if complete and n % 5 == 0 else 2):
                    t = start + (attempt - 1) * DAY * 5
                    first = selection if attempt == 1 else 1 - selection
                    second = (n // 2 + attempt) % 2
                    op1, mid, first_action = options[0, first]
                    op2, last, second_action = options[mid, second]
                    finished = t + 45 * MIN if complete else None
                    reflect = t + 3 * DAY if complete and reflected else None
                    aid = self.add(
                        "branching_attempts",
                        (key, attempt),
                        student_id=student,
                        case_id=case,
                        attempt_number=attempt,
                        current_node_id=nodes[last if complete else mid],
                        outcome_node_id=nodes[last] if complete else None,
                        is_completed=complete,
                        reflection_text=reflection if reflect else None,
                        reflection_status="SUBMITTED" if reflect else "NOT_STARTED",
                        reflection_submitted_at=reflect,
                        started_at=t,
                        completed_at=finished,
                        updated_at=reflect or finished or t + 25 * MIN,
                    )
                    rid = self.add(
                        "student_reasoning",
                        (aid, 0),
                        attempt_id=aid,
                        node_id=nodes[0],
                        selected_option_id=op1,
                        reasoning_text=f"{analysis} Tôi thử {first_action}.",
                        submitted_at=t + 6 * MIN,
                    )
                    if n % 4 == 1:
                        self.challenge(rid, None, t + 7 * MIN, metric, sample, limit, choices[first][1])
                    if complete:
                        self.add(
                            "student_reasoning",
                            (aid, 1),
                            attempt_id=aid,
                            node_id=nodes[mid],
                            selected_option_id=op2,
                            reasoning_text=f"{second_action}. Cần kiểm tra tác động khi {choices[first][1]} trong {duration} tuần.",
                            submitted_at=finished,
                        )
                        if reviewed:
                            self.feedback(
                                teacher,
                                aid,
                                None,
                                t + DAY,
                                feedback
                                if attempt == 1
                                else f"So sánh {first_action} với lần trước. Phân tích tác động khi {choices[first][1]}.",
                            )
            else:
                rid = self.add(
                    "review_study_submissions",
                    key,
                    student_id=student,
                    case_id=case,
                    student_analysis=topic + ". " + analysis,
                    proposed_solution=solution,
                    reasoning_text=reason,
                    submission_status="REFLECTED" if reflected else "REVIEWED" if reviewed else "SUBMITTED",
                    reflection_text=reflection if reflected else None,
                    reflection_status="SUBMITTED" if reflected else "NOT_STARTED",
                    reflection_submitted_at=start + 3 * DAY if reflected else None,
                    submitted_at=start,
                    updated_at=start + (3 if reflected else int(reviewed)) * DAY,
                )
                if reviewed:
                    self.feedback(teacher, None, rid, start + DAY, feedback)
                if n % 4 == 2:
                    self.challenge(None, rid, start + 12 * MIN, metric, sample, limit, risk)

    def feedback(self, teacher, attempt, review, at, text):
        self.add(
            "lecturer_feedback",
            attempt or review,
            lecturer_id=teacher,
            branching_attempt_id=attempt,
            review_submission_id=review,
            feedback_text=text,
            created_at=at,
            updated_at=at,
        )

    def challenge(self, reasoning, review, at, metric, sample, limit, risk):
        session = self.add(
            "challenge_support_sessions",
            reasoning or review,
            reasoning_id=reasoning,
            review_submission_id=review,
            current_round=2,
            is_completed=True,
            created_at=at,
            updated_at=at + 12 * MIN,
        )
        texts = [
            f"Với {sample} quan sát, khi nào em coi tỷ lệ {metric} là chấp nhận được?",
            f"Tôi đặt giới hạn là {limit} trường hợp và so với nhóm cùng quy mô.",
            f"Nếu {risk} thì quyết định có thay đổi không?",
            "Tôi sẽ so sánh chi phí tăng thêm với phần tiết kiệm được trước khi mở rộng.",
        ]
        for k, text in enumerate(texts):
            self.add(
                "challenge_messages",
                (session, k),
                session_id=session,
                round_number=k // 2 + 1,
                role="STUDENT" if k % 2 else "CHALLENGE_SUPPORT",
                content=text,
                created_at=at + (k + 1) * 3 * MIN,
            )

    async def persist(self, db, storage):
        async with db.transaction():
            if await db.fetchval("SELECT EXISTS(SELECT 1 FROM users)") or storage.bucket_exists(BUCKET):
                raise RuntimeError("Requires new demo database and bucket")
            for table, rows in self.rows.items():
                columns = list(rows[0])
                await db.copy_records_to_table(
                    table, columns=columns, records=[tuple(r[c] for c in columns) for r in rows]
                )
            await db.executemany("UPDATE cases SET root_node_id=$1 WHERE id=$2", self.roots)
            from pathlib import Path

            checks = Path(__file__).with_name("verify.sql").read_text(encoding="utf8")
            problems = await db.fetch(checks)
            if problems:
                raise ValueError([dict(row) for row in problems])
            storage.make_bucket(BUCKET)
            for key, (data, mime) in self.files.items():
                storage.put_object(BUCKET, key, BytesIO(data), len(data), content_type=mime)
                obj = storage.get_object(BUCKET, key)
                try:
                    if obj.read() != data:
                        raise RuntimeError("Object mismatch")
                finally:
                    obj.close()
                    obj.release_conn()
