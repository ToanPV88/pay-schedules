"""Tìm hợp đồng giáo viên trên website học khu (D-153).

Dùng lại crawler lịch sự của pipeline (robots.txt, giãn cách theo host, giới hạn kích thước, như
`extra_pay.crawl`), với điểm riêng cho link hợp đồng ("negotiated agreement", "master contract",
"collective bargaining", tên hội giáo viên). Tài liệu tải về chỉ được giữ khi là hợp đồng giáo viên
theo cùng tiêu chí với `contracts.discover`; bản scan được nhận qua OCR bìa. Không gọi model nào.
"""

from __future__ import annotations

import datetime as dt
import hashlib
import json
import threading
import time
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from dataclasses import asdict
from pathlib import Path
from typing import Any

import httpx

from pay_pipeline.acquisition.http import FetchError, PoliteFetcher
from pay_pipeline.acquisition.policy import CrawlPolicy
from pay_pipeline.acquisition.shared import SharedPoliteFetcher, SharedThrottle
from pay_pipeline.contracts import discover as found
from pay_pipeline.discover.crawl import NAV_WORDS, YEAR_RE, Link, discover
from pay_pipeline.documents.classify import detect_kind
from pay_pipeline.extra_pay.crawl import CrawlResult, _has, _text
from pay_pipeline.pdf_pipeline.gather import (
    MAX_DOC_BYTES,
    export_url,
    fetch_headers,
    landing_target,
    reachable_website,
)

STRONG = ("negotiated agreement", "master agreement", "master contract", "collective bargaining",
          "bargaining agreement", "negotiations agreement", "professional agreement",
          "teachers contract", "teacher contract", "certified contract", "certificated contract",
          "licensed agreement", "contract agreement", " cba", "cba ", "_cba",
          "education association", "teachers association", "federation of teachers")  # fmt: skip
WEAK = ("agreement", "contract", "negotiat", "bargain", "union", "association", "certified",
        "certificated", "licensed", "teacher")  # fmt: skip
NEGATIVE = ("bus", "transportation", "custodi", "maintenance", "secretar", "clerical", "para",
            "classified", "support staff", "food service", "nutrition", "administrator",
            "principal", "superintendent", "vendor", "lease", "purchase", "construction", "bid",
            "menu", "calendar", "handbook for parents", "student", "athletic", "lunch",
            "memorandum of understanding", "mou", "tentative")  # fmt: skip
PAGE_WORDS = ("negotiat", "bargain", "agreement", "contract", "human resources", "employment",
              "personnel", "union", "association", "board policy", "salary",
              "compensation")  # fmt: skip

MAX_PAGES = 25
MAX_DOCS = 4
MIN_SCORE = 4.0


def score_doc(link: Link) -> float:
    t = _text(link)
    score = 5.0 * bool(_has(t, STRONG)) + 1.5 * min(_has(t, WEAK), 3)
    score += 1.0 * bool(YEAR_RE.search(t))
    return score - 4.0 * _has(t, NEGATIVE)


def score_page(link: Link) -> float:
    t = _text(link)
    score = 3.0 * bool(_has(t, PAGE_WORDS)) + 1.0 * bool(_has(t, NAV_WORDS))
    return score - 2.0 * bool(_has(t, NEGATIVE))


def keep(path: Path) -> bool:
    """Hợp đồng giáo viên: toàn văn có chữ thì dùng tiêu chí đầy đủ, bản scan thì OCR bìa."""
    pages = found._pdf_pages(path)
    if pages < 15:
        return False
    cover = found._pdf_text(path, 3)
    if found._words(cover) < 30:
        return pages >= 20 and found.is_teacher_contract_cover(found._ocr_cover(path))
    return found.is_teacher_contract(cover, found._pdf_text(path), pages)


def crawl_one(
    nces_id: str,
    website: str | None,
    fetcher: PoliteFetcher,
    docs: Path,
    known: set[str],
    seeds: list[str] | None = None,
) -> CrawlResult:
    site = reachable_website(fetcher, website)
    if not site and not seeds:
        return CrawlResult(nces_id, website, "no_website" if not website else "unreachable")
    hits = discover(
        fetcher, nces_id, site or (seeds or [""])[0], max_pages=MAX_PAGES,
        doc_score=score_doc, page_score=score_page, table_pages=False, seeds=seeds or (),
    )  # fmt: skip
    result = CrawlResult(nces_id, site, hits.status, pages=hits.pages_fetched)
    result.candidates = [f"{c.score:g} {c.url}"[:200] for c in hits.candidates[:10]]
    if hits.status != "ok":
        result.detail = "; ".join(hits.errors[:2])[:300]
        return result
    picked = [c for c in hits.candidates if c.score >= MIN_SCORE and c.url not in known]
    if not picked:
        result.status = "no_candidates"
        return result
    for cand in picked[:MAX_DOCS]:
        result.tried += 1
        try:
            url = export_url(cand.url)
            response = fetcher.get(url, headers=fetch_headers(url))
            data = response.content
            if detect_kind(data) != "pdf":
                inner = landing_target(data, response.final_url, cand.anchor_text)
                if inner is None or inner in known:
                    result.outcomes.append(f"{detect_kind(data)}: {cand.url}"[:200])
                    continue
                response = fetcher.get(export_url(inner), headers=fetch_headers(inner))
                data = response.content
            if detect_kind(data) != "pdf":
                result.outcomes.append(f"{detect_kind(data)}: {cand.url}"[:200])
                continue
        except FetchError:
            result.outcomes.append(f"error: {cand.url}"[:200])
            continue
        sha = hashlib.sha256(data).hexdigest()
        if any(f["sha256"] == sha for f in result.files):
            continue
        name = f"{nces_id}-{sha[:12]}.pdf"
        path = docs / name
        path.write_bytes(data)
        if not keep(path):
            result.outcomes.append(f"not a teacher contract: {cand.url}"[:200])
            path.unlink()
            continue
        result.outcomes.append(f"kept: {cand.url}"[:200])
        result.files.append({
            "name": name, "url": cand.url, "final_url": response.final_url, "sha256": sha,
            "bytes": len(data),
            "fetched_at": dt.datetime.now(dt.UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "content_type": response.headers.get("content-type"),
        })  # fmt: skip
        break  # một hợp đồng mỗi học khu là đủ
    result.status = "ok" if result.files else "no_contract"
    return result


def crawl(
    queue: list[dict[str, Any]],
    out: Path,
    known: set[str],
    user_agent: str,
    *,
    seeds: dict[str, list[str]] | None = None,
    workers: int = 16,
    deadline_seconds: float = 300 * 60,
    transport: httpx.BaseTransport | None = None,
    sleep: Callable[[float], None] = time.sleep,
) -> list[CrawlResult]:
    docs = out / "docs"
    docs.mkdir(parents=True, exist_ok=True)
    throttle = SharedThrottle(
        CrawlPolicy(user_agent=user_agent, min_delay_seconds=2.0), sleep=sleep
    )
    start = time.monotonic()
    results: dict[str, CrawlResult] = {}
    lock = threading.Lock()

    def run(row: dict[str, Any]) -> None:
        nces = str(row["nces_id"])
        if time.monotonic() - start > deadline_seconds:
            return
        with SharedPoliteFetcher(
            throttle, transport=transport, sleep=sleep, max_bytes=MAX_DOC_BYTES, max_retries=1
        ) as fetcher:
            try:
                r = crawl_one(
                    nces, row.get("website") or None, fetcher, docs, known,
                    (seeds or {}).get(nces),
                )  # fmt: skip
            except Exception as exc:  # một học khu lỗi không được dừng cả lô
                r = CrawlResult(nces, row.get("website"), "error", detail=f"{exc}"[:300])
        with lock:
            results[nces] = r

    with ThreadPoolExecutor(max_workers=workers) as pool:
        list(pool.map(run, queue))
    ordered = [results[str(r["nces_id"])] for r in queue if str(r["nces_id"]) in results]
    files = [f for r in ordered for f in r.files]
    manifest = {"release_prefix": "docs-contract", "description": "Hợp đồng giáo viên (D-153)",
                "files": files, "failed": []}  # fmt: skip
    (docs / "manifest.json").write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    (out / "crawl.json").write_text(
        json.dumps([asdict(r) for r in ordered], indent=1) + "\n", encoding="utf-8"
    )
    return ordered
