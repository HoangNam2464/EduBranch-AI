"""Terminal A schema/graph regressions (FR-TREE-01, FND 5)."""
import copy
import pytest
from pydantic import ValidationError
from app.generation.schemas.decision_tree import CaseGenerationOutput


def graph():
    option = lambda target: {"text": "Authored choice", "consequence": "Authored consequence for review only.", "next_node_index": target}
    return {"title": "Valid Business Ethics Case", "description": "A detailed scenario testing ethical decision making in business context.",
            "root_node_index": 0, "nodes": [
                {"situation": "Root situation with two paths through the dilemma.", "options": [option(1), option(2)]},
                {"situation": "Second decision with converging paths to the outcome.", "options": [option(2), option(2)]},
                {"situation": "Explicit terminal situation describing the final outcome.", "options": []}]}


def test_valid_decision_tree():
    tree = CaseGenerationOutput(**graph())
    assert tree.root_node_index == 0
    assert len(tree.nodes) == 3
    assert tree.nodes[2].is_terminal


def test_cycle_detection():
    value = graph(); value["nodes"][1]["options"][0]["next_node_index"] = 0
    with pytest.raises(ValidationError, match="Cycle detected"):
        CaseGenerationOutput(**value)


def test_orphan_node_detection():
    value = graph(); value["nodes"][0]["options"][0]["next_node_index"] = 2
    with pytest.raises(ValidationError, match="Orphan node detected"):
        CaseGenerationOutput(**value)


def test_missing_terminal_path():
    value = graph(); value["nodes"] = value["nodes"][:2]
    value["nodes"][0]["options"][1]["next_node_index"] = 1
    for option in value["nodes"][1]["options"]: option["next_node_index"] = 0
    with pytest.raises(ValidationError, match="explicit terminal"):
        CaseGenerationOutput(**value)


@pytest.mark.parametrize("value", [None, {}, "", 0, "omitted"])
def test_options_must_be_explicit_array(value):
    payload = graph()
    if value == "omitted": del payload["nodes"][2]["options"]
    else: payload["nodes"][2]["options"] = value
    with pytest.raises(ValidationError): CaseGenerationOutput(**payload)


@pytest.mark.parametrize("target", [None, "omitted", -1, 3])
def test_every_option_requires_valid_target_even_with_other_terminal(target):
    payload = graph()
    if target == "omitted": del payload["nodes"][0]["options"][0]["next_node_index"]
    else: payload["nodes"][0]["options"][0]["next_node_index"] = target
    with pytest.raises(ValidationError): CaseGenerationOutput(**payload)


@pytest.mark.parametrize("count", [1, 5])
def test_decision_option_bounds(count):
    payload = graph(); payload["nodes"][1]["options"] = [copy.deepcopy(payload["nodes"][1]["options"][0]) for _ in range(count)]
    with pytest.raises(ValidationError, match="between 2 and 4"):
        CaseGenerationOutput(**payload)


def test_singleton_terminal_root_rejected():
    payload = graph(); payload["nodes"] = [payload["nodes"][2]]
    with pytest.raises(ValidationError, match="at least 2"):
        CaseGenerationOutput(**payload)
