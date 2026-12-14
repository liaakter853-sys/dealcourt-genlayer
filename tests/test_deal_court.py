"""Local tests for DealCourt's deterministic logic.

Stubs the `genlayer` SDK so the contract module imports under plain CPython.
Covers verdict parsing/clamping, the equivalence rule, and the full deal
state machine including a mocked adjudication. Run: python3 -m pytest tests/
or plain: python3 tests/test_deal_court.py
"""
import sys
import types

# ---- genlayer SDK stub -------------------------------------------------
gl = types.ModuleType("genlayer")


class _UserError(Exception):
    pass


class _Return:
    def __init__(self, calldata):
        self.calldata = calldata


class _VM:
    UserError = _UserError
    Return = _Return

    @staticmethod
    def run_nondet_unsafe(leader_fn, validator_fn):
        result = leader_fn()
        assert validator_fn(_Return(result)), "validator rejected leader"
        return result


class _Public:
    @staticmethod
    def view(fn):
        return fn

    @staticmethod
    def write(fn):
        return fn


class _Message:
    sender_address = "0xBUYER"


class _NondetWeb:
    page = "Evidence: the report contains all three required sections."

    @staticmethod
    def render(url, mode="text"):
        return _NondetWeb.page


class _Nondet:
    web = _NondetWeb
    answer = ('{"verdict": "PARTIAL", "seller_share_pct": 60,'
              ' "reasoning": "Two of three sections are complete."}')

    @staticmethod
    def exec_prompt(prompt, response_format=None):
        if response_format == "json":
            import json
            return json.loads(_Nondet.answer)
        return _Nondet.answer


class _Contract:
    pass


class TreeMap(dict):
    pass


class DynArray(list):
    pass


def allow_storage(cls):
    return cls


gl.gl = types.SimpleNamespace(
    Contract=_Contract, public=_Public, message=_Message,
    vm=_VM, nondet=_Nondet,
)
gl.Address = str
gl.TreeMap = TreeMap
gl.DynArray = DynArray
gl.u256 = int
gl.allow_storage = allow_storage
sys.modules["genlayer"] = gl

sys.path.insert(0, "contracts")
import deal_court as dc  # noqa: E402


def fresh():
    c = dc.DealCourt.__new__(dc.DealCourt)
    c.owner = "0xBUYER"
    c.deals = TreeMap()
    c.deal_ids = DynArray()
    c.reputation = TreeMap()
    c.deal_counter = 0
    return c


def as_sender(addr):
    _Message.sender_address = addr


# ---- pure helpers -------------------------------------------------------

def test_parse_and_clamp():
    v = dc.parse_verdict('noise {"verdict":"seller_fulfilled",'
                         '"seller_share_pct":40,"reasoning":"done"} tail')
    assert v == {"verdict": "SELLER_FULFILLED", "seller_share_pct": 100,
                 "reasoning": "done"}
    assert dc.parse_verdict({"verdict": "BUYER_RIGHT", "seller_share_pct": 90,
                             "reasoning": "no"})["seller_share_pct"] == 0
    assert dc.clamp_share("PARTIAL", 250) == 100
    for bad in ["no json", '{"verdict":"MAYBE","seller_share_pct":1,"reasoning":"x"}',
                '{"verdict":"PARTIAL","seller_share_pct":"x","reasoning":"x"}',
                '{"verdict":"PARTIAL","seller_share_pct":50,"reasoning":""}']:
        try:
            dc.parse_verdict(bad)
            raise AssertionError(f"accepted bad verdict: {bad}")
        except ValueError:
            pass


def test_equivalence_rule():
    a = {"verdict": "PARTIAL", "seller_share_pct": 60, "reasoning": "x"}
    assert dc.verdicts_agree(a, {**a, "seller_share_pct": 70, "reasoning": "y"})
    assert not dc.verdicts_agree(a, {**a, "seller_share_pct": 71})
    assert not dc.verdicts_agree(a, {**a, "verdict": "BUYER_RIGHT",
                                     "seller_share_pct": 0})


# ---- state machine ------------------------------------------------------

def test_happy_path_approve():
    c = fresh()
    as_sender("0xBUYER")
    deal_id = c.create_deal("0xSELLER", "Market report",
                            "Write a 3-section market report",
                            "All 3 sections present with sources",
                            "25 USDC via x402 escrow")
    assert deal_id == "deal-1"
    as_sender("0xSELLER")
    c.accept_deal(deal_id)
    c.submit_evidence(deal_id, "https://example.com/report", "Report is live")
    as_sender("0xBUYER")
    c.approve(deal_id)
    d = c.get_deal(deal_id)
    assert d["status"] == "APPROVED" and d["seller_share_pct"] == 100
    assert c.get_reputation("0xSELLER")["approved"] == 1


def test_dispute_resolution_partial():
    c = fresh()
    as_sender("0xBUYER")
    deal_id = c.create_deal("0xSELLER", "Logo pack", "Deliver 5 logos",
                            "5 distinct logos in SVG", "40 USDC")
    as_sender("0xSELLER")
    c.accept_deal(deal_id)
    c.submit_evidence(deal_id, "https://example.com/logos", "Logos uploaded")
    as_sender("0xBUYER")
    c.open_dispute(deal_id, "Only 3 of 5 logos are distinct")
    c.resolve_dispute(deal_id)
    d = c.get_deal(deal_id)
    assert d["status"] == "RESOLVED" and d["verdict"] == "PARTIAL"
    assert d["seller_share_pct"] == 60
    assert c.get_reputation("0xBUYER")["partials"] == 1
    assert c.get_reputation("0xSELLER")["partials"] == 1


def test_guards():
    c = fresh()
    as_sender("0xBUYER")
    try:
        c.create_deal("0xBUYER", "t", "m", "c", "r")
        raise AssertionError("self-deal accepted")
    except _UserError:
        pass
    deal_id = c.create_deal("0xSELLER", "t", "m", "c", "r")
    as_sender("0xSTRANGER")
    for fn in (lambda: c.accept_deal(deal_id),
               lambda: c.open_dispute(deal_id, "x")):
        try:
            fn()
            raise AssertionError("stranger action accepted")
        except _UserError:
            pass
    as_sender("0xSELLER")
    c.accept_deal(deal_id)
    try:
        c.submit_evidence(deal_id, "ftp://bad", "x")
        raise AssertionError("non-http evidence accepted")
    except _UserError:
        pass


if __name__ == "__main__":
    test_parse_and_clamp()
    test_equivalence_rule()
    test_happy_path_approve()
    test_dispute_resolution_partial()
    test_guards()
    print("all tests passed")
