"""Three different next situations are required only for new branching drafts."""
from types import SimpleNamespace

import pytest

from app.generation.case_generator import validate_student_paths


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
