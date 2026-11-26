"""Thử đọc phần phí bảo hiểm y tế giáo viên tự trả (PLAN 11, D-149: bước thử, chưa lên site).

Một trường: phần trăm phí bảo hiểm y tế (medical/hospitalization) mà giáo viên trả, của gói chính,
theo năm hiệu lực muộn nhất ghi trong hợp đồng. Cách đọc như `terms`: tất định, mỗi giá trị kèm câu
trích và trang; không chắc thì bỏ trống:

* "The Board shall pay 85% of the monthly premium" → giáo viên trả 15;
* "employees will pay fourteen percent (14%) of the ... premium" → 14;
* câu nói về nha khoa, mắt, nhân thọ, người đã nghỉ hưu, vợ/chồng hay một ví dụ thì bỏ;
* nhiều gói (PPO và HDHP) hoặc đơn/gia đình khác mức trong cùng năm thì bỏ trống.
"""

from __future__ import annotations

import re
from collections.abc import Sequence

from pay_pipeline.contracts.terms import WORDS, Page, Term, prepare, sentence_at

PCT = (
    rf"(?:(?:{WORDS})\s*(?:percent\s*)?\(\s*(\d{{1,3}}(?:\.\d+)?)\s*%?\s*\)"
    r"|(\d{1,3}(?:\.\d+)?)\s*(?:%|percent))"
)

_BOARD = re.compile(
    rf"\b(?:board|district|employer|corporation)\b[^.;]{{0,40}}?\b(?:shall|will|agrees\s+to)\s+"
    rf"(?:pay|provide|contribute)\s+(?:up\s+to\s+)?{PCT}\s+(?:of\s+)?[^.;]{{0,80}}?\bpremium",
    re.I,
)
_EMPLOYEE = re.compile(
    rf"\b(?:employees?|teachers?|members?|staff)\b[^.;]{{0,60}}?\b(?:shall|will)\s+"
    rf"(?:pay|contribute)\s+{PCT}\s+(?:of\s+)?[^.;]{{0,80}}?\bpremium",
    re.I,
)
_MEDICAL = re.compile(
    r"medical|health|hospital|major\s+medical|prescription|PPO|HMO|insurance", re.I
)
_OTHER = re.compile(
    r"dental|vision|\blife\b|retire|spouse|example|refus|waive|opt\s+out|in\s+lieu|disab|"
    r"part[- ]time|less\s+than\s+(?:thirty|\d+)\s+(?:hours|periods)|working\s+less|"
    r"buy[- ]?out|buy[- ]?up|"
    r"COBRA|leave\s+of\s+absence|husband|wife|both\s+(?:spouses|employed)|"
    r"hired\s+(?:on\s+or\s+)?(?:after|before|prior)|newly\s+hired|increase|married|couples",
    re.I,
)
_PLAN = re.compile(r"\b(PPO|HDHP|HSA|HMO|high\s+deductible|base\s+plan|buy[- ]?up)\b", re.I)
_YEAR = re.compile(r"\b(20[1-3]\d)\b")


def _pct(m: re.Match[str]) -> float | None:
    raw = m.group(1) or m.group(2)
    if raw is None:
        return None
    value = float(raw)
    return value if 0 <= value <= 100 else None


def employee_premium_share(pages: Sequence[Page]) -> Term | None:
    found: list[tuple[int, str, float, Page, re.Match[str]]] = []
    for page in pages:
        if page.toc:
            continue
        for pattern, board in ((_BOARD, True), (_EMPLOYEE, False)):
            for m in pattern.finditer(page.text):
                sentence = sentence_at(page.text, m.start(), m.end(), 400)
                if not _MEDICAL.search(sentence) or _OTHER.search(sentence):
                    continue
                # A prescription-drug-only premium is not the medical premium.
                if re.search(r"prescription\s+drug", sentence, re.I) and not re.search(
                    r"medical|hospital|health", sentence, re.I
                ):
                    continue
                pct = _pct(m)
                if pct is None:
                    continue
                # "80% of family and 90% of single": several shares in one sentence, no answer.
                # A board/employee pair that adds up to 100 is one share.
                shares = {
                    min(v, 100 - v)
                    for v in (float(a or b) for a, b in re.findall(PCT, sentence, re.I))
                    if 0 <= v <= 100
                }
                if len(shares) > 1:
                    continue
                share = round(100 - pct, 2) if board else pct
                if not 0 <= share <= 50:
                    continue
                years = [int(y) for y in _YEAR.findall(sentence)]
                plan = _PLAN.search(sentence)
                found.append(
                    (
                        max(years) if years else 0,
                        plan.group(1).upper() if plan else "",
                        share,
                        page,
                        m,
                    )
                )
    if not found:
        return None
    # A figure for the high-deductible plan alone is not the district's answer when the
    # contract also offers a PPO.
    offers_ppo = any(re.search(r"\bPPO\b", p.text) for p in pages)
    found = [f for f in found if not (offers_ppo and f[1] in {"HDHP", "HSA", "HIGH DEDUCTIBLE"})]
    if not found:
        return None
    latest = max(f[0] for f in found)
    top = [f for f in found if f[0] == latest]
    values = {f[2] for f in top}
    if len(values) != 1:
        return None  # nhiều gói hoặc đơn/gia đình khác mức: không chọn
    _, _, share, page, m = top[0]
    # Term values are int or str: a fractional share ("12.5") stays text.
    value: int | str = int(share) if share == int(share) else f"{share:g}"
    return Term(
        "employee_premium_pct", value, sentence_at(page.text, m.start(), m.end()), page.number
    )


def read_insurance(raw_pages: Sequence[str]) -> Term | None:
    return employee_premium_share(prepare(raw_pages))
