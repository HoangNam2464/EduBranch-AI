"""Three different next situations are required only for new branching drafts."""
import re
from types import SimpleNamespace

import pytest

from app.generation.case_generator import CaseGenerator, validate_student_paths


def test_ten_decision_prompt_has_reachable_forward_routes():
    prompt = CaseGenerator()._build_user_prompt("Finance", 10, "Course text")
    rows = re.findall(r"^(\d+): (\d+,\d+,\d+)$", prompt, re.MULTILINE)
    assert [int(i) for i, _ in rows] == list(range(10))
    reachable = {0}
    for index, destinations in rows:
        assert int(index) in reachable
        targets = set(map(int, destinations.split(",")))
        assert len(targets) == 3
        assert all(int(index) < target <= 12 for target in targets)
        reachable.update(targets)
    assert reachable == set(range(13))
    assert "10, 11 and 12 are three separate outcomes" in prompt


@pytest.mark.parametrize("size,mode", [(None, "BRANCHING_STUDY"), (4, "BRANCHING_STUDY"), (10, "REVIEW_STUDY")])
def test_other_modes_do_not_inherit_ten_decision_routes(size, mode):
    prompt = CaseGenerator()._build_user_prompt("Finance", size, "Course text", mode)
    assert "routing plan for all 13 nodes" not in prompt


def decision(*targets):
    texts = ["A. Gọi điều hành", "Đáp án B: Cùng khách kiểm tra", "C) Chia đoàn", "Xin gia hạn"]
    return SimpleNamespace(options=[
        SimpleNamespace(text=text, next_node_index=target)
        for text, target in zip(texts, targets)
    ])


@pytest.mark.parametrize("targets", [(1, 2), (1, 2, 3, 4), (1, 1, 2)])
def test_invalid_paths_rejected(targets):
    with pytest.raises(ValueError, match="3 distinct"):
        validate_student_paths([decision(*targets)])


def test_labels_do_not_make_actions_distinct():
    node = decision(1, 2, 3)
    node.options[2].text = "C. GỌI  điều hành"
    with pytest.raises(ValueError, match="3 distinct"):
        validate_student_paths([node])


def test_actions_without_quiz_labels_and_terminal_without_actions():
    node = decision(1, 2, 3)
    validate_student_paths([node, decision()])
    assert [item.text for item in node.options] == [
        "Gọi điều hành", "Cùng khách kiểm tra", "Chia đoàn",
    ]
