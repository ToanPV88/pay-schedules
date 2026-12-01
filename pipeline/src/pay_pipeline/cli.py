"""Command line: ``pay-pipeline <command>``."""

from __future__ import annotations

import argparse
import csv
import datetime as dt
import json
import os
import re
import sys
from collections.abc import Sequence
from pathlib import Path

from pay_pipeline import __version__
from pay_pipeline.acquisition.http import PoliteFetcher
from pay_pipeline.acquisition.policy import CrawlPolicy
from pay_pipeline.catalog.d1sql import catalog_sql, render_sql
from pay_pipeline.catalog.districts import build_catalog, render_report
from pay_pipeline.employers import seeds as employer_seeds
from pay_pipeline.federal import tables as federal
from pay_pipeline.pdf_pipeline import gather as pdf_gather
from pay_pipeline.pdf_pipeline import run as pdf_run
from pay_pipeline.pdf_pipeline.unpublish import (
    due_sql,
    reject_sql,
    requeue_sql,
    retire_future_sql,
    unpublish_sql,
)
from pay_pipeline.schedules import state_import
from pay_pipeline.schedules.d1sql import schedules_sql
from pay_pipeline.sources import fetch_sources, load_manifest, required_failures, verify_sources

DEFAULT_USER_AGENT = f"pay-schedules/{__version__} (+https://github.com/ToanPV88/pay-schedules)"


def user_agent() -> str:
    return os.environ.get("PAY_USER_AGENT") or DEFAULT_USER_AGENT


def _cmd_fetch_sources(args: argparse.Namespace) -> int:
    manifest = load_manifest(Path(args.manifest))
    policy = CrawlPolicy(user_agent=user_agent())
    with PoliteFetcher(policy) as fetcher:
        fetched, failed = fetch_sources(manifest, Path(args.out), fetcher)
    for ok in fetched:
        print(f"OK   {ok.name}  {ok.bytes:>12,} B  sha256={ok.sha256}")
    for bad in failed:
        tag = "SKIP" if bad.optional else "FAIL"
        print(f"{tag} {bad.name}  {bad.error}")
    return 1 if required_failures(failed) else 0


def _cmd_verify_sources(args: argparse.Namespace) -> int:
    problems = verify_sources(Path(args.directory))
    for problem in problems:
        print(problem)
    if not problems:
        print("Mọi tệp khớp SHA-256 trong manifest.json")
    return 1 if problems else 0


def load_existing_slugs(path: Path | None) -> dict[str, tuple[str, str]]:
    """Read ``SELECT nces_id, state, slug`` output of ``wrangler d1 execute --json``."""
    if path is None:
        return {}
    if not path.exists():
        raise FileNotFoundError(f"Không thấy tệp slug hiện có: {path}")
    data = json.loads(path.read_text(encoding="utf-8") or "[]")
    rows: list[dict[str, object]] = []
    for item in data if isinstance(data, list) else [data]:
        if isinstance(item, dict) and "results" in item:
            rows.extend(item["results"])
        elif isinstance(item, dict):
            rows.append(item)
    return {str(r["nces_id"]): (str(r["state"]), str(r["slug"])) for r in rows if r.get("nces_id")}


def _cmd_districts_build(args: argparse.Namespace) -> int:
    sources = Path(args.sources)
    catalog = build_catalog(
        sources,
        load_existing_slugs(Path(args.existing) if args.existing else None),
        schools=Path(args.schools) if args.schools else None,
        websites=Path(args.websites) if args.websites else None,
    )
    provenance = []
    manifest = sources / "manifest.json"
    if manifest.exists():
        provenance = json.loads(manifest.read_text(encoding="utf-8")).get("files", [])
    Path(args.sql).write_text(render_sql(catalog_sql(catalog)), encoding="utf-8")
    Path(args.report).write_text(render_report(catalog, provenance), encoding="utf-8")
    print(f"{len(catalog.districts):,} học khu, {len(catalog.neighbors):,} cặp lân cận")
    return 0


def _cmd_schedules_build(args: argparse.Namespace) -> int:
    today = dt.date.fromisoformat(args.today) if args.today else dt.datetime.now(dt.UTC).date()
    result = state_import.build_import(
        sources=Path(args.sources),
        ccd_dir=Path(args.ccd),
        catalog=state_import.load_catalog(Path(args.catalog)),
        published=state_import.load_published(Path(args.published) if args.published else None),
        release_tag=args.release_tag,
        today=today,
        ky_years=args.ky_years,
        holds=state_import.load_holds(Path(args.holds) if args.holds else None),
    )
    Path(args.sql).write_text(render_sql(schedules_sql(result)), encoding="utf-8")
    Path(args.report).write_text(state_import.render_report(result), encoding="utf-8")
    published = sum(p.status == "published" for p in result.prepared)
    print(
        f"{len(result.prepared):,} bảng lương ({published:,} published,"
        f" {len(result.prepared) - published:,} chờ xem tay), {len(result.skipped):,} bỏ qua"
    )
    return 0


def _cmd_unpublish_docs(args: argparse.Namespace) -> int:
    urls = [
        u.strip() for u in Path(args.urls).read_text(encoding="utf-8").splitlines() if u.strip()
    ]
    if not urls:
        print("Danh sách URL trống", file=sys.stderr)
        return 1
    Path(args.sql).write_text(render_sql(unpublish_sql(urls, args.reason)), encoding="utf-8")
    print(f"SQL gỡ bảng từ {len(urls)} tài liệu")
    return 0


def _cmd_reject_schedules(args: argparse.Namespace) -> int:
    lines = Path(args.ids).read_text(encoding="utf-8").splitlines()
    ids = [int(x.split("#")[0]) for x in lines if x.split("#")[0].strip()]
    if not ids:
        print("Danh sách id trống", file=sys.stderr)
        return 1
    build = requeue_sql if args.requeue else reject_sql
    Path(args.sql).write_text(render_sql(build(ids, args.reason)), encoding="utf-8")
    print(f"SQL loại {len(ids)} bảng chờ duyệt")
    return 0


def _cmd_due_districts(args: argparse.Namespace) -> int:
    with Path(args.ids_file).open(encoding="utf-8") as f:
        ids = [r["nces_id"] for r in csv.DictReader(f) if re.fullmatch(r"\d{7}", r["nces_id"])]
    if not ids:
        print("Danh sách học khu trống", file=sys.stderr)
        return 1
    Path(args.sql).write_text(render_sql(due_sql(ids)), encoding="utf-8")
    print(f"SQL đặt {len(set(ids))} học khu đến hạn chạy lại")
    return 0


def _cmd_retire_future(args: argparse.Namespace) -> int:
    Path(args.sql).write_text(render_sql(retire_future_sql(dt.datetime.now(dt.UTC).date())))
    print("SQL thay bảng năm tương lai bằng bảng năm đang áp dụng cùng tài liệu (D-070)")
    return 0


def _cmd_federal_build(args: argparse.Namespace) -> int:
    tables, files = federal.load_sources(Path(args.sources))
    Path(args.sql).write_text(
        render_sql(federal.pay_tables_sql(tables, files, args.release_tag)), encoding="utf-8"
    )
    Path(args.report).write_text(federal.report(tables, args.release_tag), encoding="utf-8")
    bad = sum(bool(t.problems) for t in tables)
    print(f"{len(tables):,} bảng lương liên bang, {bad:,} giữ lại vì lỗi")
    return 1 if bad and bad == len(tables) else 0


def _wrangler_rows(path: Path) -> list[dict[str, object]]:
    data = json.loads(path.read_text(encoding="utf-8") or "[]")
    rows: list[dict[str, object]] = []
    for item in data if isinstance(data, list) else [data]:
        if isinstance(item, dict) and "results" in item:
            rows.extend(item["results"])
        elif isinstance(item, dict):
            rows.append(item)
    return rows


def _cmd_pdf_gather(args: argparse.Namespace) -> int:
    seeds = pdf_gather.load_seeds(Path(args.seeds) if args.seeds else None)
    manual = pdf_gather.load_manual(
        Path(args.manual) if args.manual else None,
        Path(args.manual_dir) if args.manual_dir else None,
    )
    queue = [
        pdf_gather.QueueItem(
            district_id=int(str(r["district_id"])),
            nces_id=str(r["nces_id"]),
            name=str(r["name"]),
            state=str(r["state"]),
            website=str(r["website"]) if r.get("website") else None,
            enrollment=int(str(r["enrollment"])) if r.get("enrollment") is not None else None,
            seeds=seeds.get(str(r["nces_id"]), ()),
            manual=manual.get(str(r["nces_id"]), ()),
        )
        for r in _wrangler_rows(Path(args.queue))
    ]
    known = pdf_gather.known_documents(_wrangler_rows(Path(args.known)) if args.known else [])
    works = pdf_gather.gather(
        queue, Path(args.out), known, user_agent(), workers=args.workers,
        deadline_seconds=args.deadline_minutes * 60,
    )  # fmt: skip
    counts: dict[str, int] = {}
    for w in works:
        counts[w.status] = counts.get(w.status, 0) + 1
    print(f"{len(works)}/{len(queue)} học khu: {counts}")
    return 0


def _cmd_pdf_shard(args: argparse.Namespace) -> int:
    parts = pdf_gather.shard_queue(_wrangler_rows(Path(args.queue)), args.shards)
    out = Path(args.out_dir)
    out.mkdir(parents=True, exist_ok=True)
    for i, part in enumerate(parts):
        (out / f"queue-{i}.json").write_text(json.dumps(part, ensure_ascii=False), encoding="utf-8")
    print("học khu mỗi lô: " + ", ".join(str(len(p)) for p in parts))
    return 0


def _cmd_pdf_extract(args: argparse.Namespace) -> int:
    work_dir = Path(args.work)
    results = pdf_run.read_all(pdf_gather.load_work(work_dir), work_dir)
    ok = sum(
        1 for v in results.values()
        if json.loads(v["runs"][0]["raw_output"]).get("is_teacher_salary_schedule")
    )  # fmt: skip
    print(f"Đã đọc {len(results)} tài liệu, {ok} có bảng bậc × lane")
    return 0


def _cmd_pdf_build(args: argparse.Namespace) -> int:
    work_dir = Path(args.work)
    works = pdf_gather.load_work(work_dir)
    path = work_dir / "extractions.json"
    extractions = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    now = dt.datetime.now(dt.UTC)
    result, outcomes = pdf_run.prepare(
        works,
        extractions,
        state_import.load_catalog(Path(args.catalog)),
        state_import.load_published(Path(args.published) if args.published else None),
        args.release_tag,
        now.date(),
    )
    statements = schedules_sql(result, now) + pdf_run.pipeline_sql(
        works, outcomes, args.run_key, now
    )
    Path(args.sql).write_text(render_sql(statements), encoding="utf-8")
    Path(args.report).write_text(
        pdf_run.render_report(works, outcomes, args.run_key), encoding="utf-8"
    )
    print(f"{len(outcomes)} học khu, {len(result.prepared)} bảng lương")
    return 0


def _cmd_pdf_eval(args: argparse.Namespace) -> int:
    from pay_pipeline.pdf_pipeline import gold

    golds = gold.load_gold(Path(args.gold))
    results = gold.evaluate(golds, Path(args.docs), today=dt.datetime.now(dt.UTC).date())
    report = gold.render(results)
    Path(args.report).parent.mkdir(parents=True, exist_ok=True)
    Path(args.report).write_text(report, encoding="utf-8")
    print(report.split("\n\n")[1])
    return 0


def _cmd_extra_pay_survey(args: argparse.Namespace) -> int:
    from pay_pipeline.extra_pay import survey

    seen_path = Path(args.seen)
    seen = set(seen_path.read_text().split()) if seen_path.exists() else set()
    manifest = Path(args.manifest) if args.manifest else None
    rows = survey.survey_dir(Path(args.docs), manifest, seen)
    n = survey.write_jsonl(rows, Path(args.out))
    seen_path.write_text("\n".join(sorted(seen)) + "\n")
    print(f"{n} tài liệu; {sum(bool(r.stipend_pages) for r in rows)} có trang phụ cấp, "
          f"{sum(bool(r.substitute_pages) for r in rows)} có trang dạy thay")  # fmt: skip
    return 0


def _cmd_extra_pay_read(args: argparse.Namespace) -> int:
    from pay_pipeline.extra_pay import build

    seen_path = Path(args.seen)
    seen = set(seen_path.read_text().split()) if seen_path.exists() else set()
    rows = build.read_dir(Path(args.docs), Path(args.manifest), args.tag, seen, args.kind)
    n = build.write_readings(rows, Path(args.out))
    seen_path.write_text("\n".join(sorted(seen)) + "\n")
    ok = sum(any(not t["problems"] for t in r.tables) for r in rows)
    print(f"{args.tag}: {n} tài liệu có trang phụ cấp, {ok} có bảng qua kiểm tra")
    return 0


def _cmd_extra_pay_eval(args: argparse.Namespace) -> int:
    from pay_pipeline.extra_pay import gold

    results = gold.evaluate(
        gold.load(Path(args.gold)), Path(args.docs), dt.date.fromisoformat(args.today)
    )
    report = gold.render(results)
    print(report)
    if args.report:
        Path(args.report).write_text(report, encoding="utf-8")
    pub = [r for r in results if r.status == "published"]
    cells = sum(r.gold_cells for r in pub)
    right = sum(r.right_cells for r in pub)
    ok = cells > 0 and right >= 0.99 * cells and not any(r.wrong for r in pub)
    return 0 if ok else 1


def _cmd_extra_pay_crawl(args: argparse.Namespace) -> int:
    from pay_pipeline.extra_pay import crawl

    rows = _wrangler_rows(Path(args.queue))
    shard = [r for i, r in enumerate(rows) if i % args.shards == args.shard]
    known = {str(r["url"]) for r in _wrangler_rows(Path(args.known))} if args.known else set()
    seeds = json.loads(Path(args.seeds).read_text()) if args.seeds else {}
    results = crawl.crawl(
        shard, Path(args.out), known, user_agent(), seeds=seeds, kind=args.kind,
        deadline_seconds=args.deadline_minutes * 60,
    )  # fmt: skip
    counts: dict[str, int] = {}
    for r in results:
        counts[r.status] = counts.get(r.status, 0) + 1
    files = sum(len(r.files) for r in results)
    print(
        f"lô {args.shard}: {len(results)}/{len(shard)} học khu, {files} tài liệu phụ cấp, {counts}"
    )
    return 0


def _cmd_extra_pay_seeds(args: argparse.Namespace) -> int:
    from pay_pipeline.extra_pay import crawl

    seeds = crawl.seeds_from_work(sorted(Path(args.work_dir).glob("*.json")))
    Path(args.out).write_text(json.dumps(seeds, indent=0) + "\n", encoding="utf-8")
    print(f"Trang lương đã biết: {len(seeds)} học khu")
    return 0


def _cmd_nurse_crawl(args: argparse.Namespace) -> int:
    from pay_pipeline.nurse import crawl

    only = set(args.only.split(",")) if args.only else None
    results = crawl.crawl(Path(args.out), user_agent(), limit=args.limit, only=only)
    counts: dict[str, int] = {}
    for r in results:
        counts[r.status] = counts.get(r.status, 0) + 1
    files = sum(len(r.files) for r in results)
    print(f"Đơn vị: {len(results)}, tài liệu: {files}, {counts}")
    return 0


def _cmd_nurse_state_build(args: argparse.Namespace) -> int:
    from pay_pipeline.nurse import state

    sql, report = state.build(Path(args.docs), Path(args.manifest), args.tag)
    Path(args.sql).write_text("".join(f"{s};\n" for s in sql), encoding="utf-8")
    print("\n".join(["Y tá của chính quyền bang (D-130):", *report]))
    return 0


def _cmd_nurse_build(args: argparse.Namespace) -> int:
    from pay_pipeline.nurse import build

    readings = build.read_dir(Path(args.docs), Path(args.manifest), args.tag)
    sql, report = build.employers_sql(readings)
    Path(args.sql).write_text(";\n".join(sql) + (";\n" if sql else ""), encoding="utf-8")
    Path(args.readings).write_text(
        "\n".join(json.dumps(r) for r in readings) + "\n", encoding="utf-8"
    )
    published = [line for line in report if not line.endswith(": 0 bảng")]
    lines = [
        "# Lương y tá (PLAN 11, D-128)",
        "",
        f"- Đơn vị có bảng: {len(published)}/{len(report)}",
    ]
    lines += ["", *[f"- {line}" for line in report]]
    Path(args.report).write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("\n".join(lines[:4]))
    return 0


def _cmd_extra_pay_build(args: argparse.Namespace) -> int:
    from dataclasses import replace

    from pay_pipeline.extra_pay import build
    from pay_pipeline.schedules.d1sql import schedules_sql
    from pay_pipeline.schedules.state_import import load_catalog

    readings = build.load_readings(sorted(Path(args.readings).glob("*.jsonl")))
    catalog = load_catalog(Path(args.catalog))
    today = dt.datetime.now(dt.UTC).date()
    result, outcomes = build.prepare(readings, catalog, today, args.kind)
    out = Path(args.sql_dir)
    out.mkdir(parents=True, exist_ok=True)
    # One SQL file per group of districts: each file stays small enough for one wrangler call.
    districts = sorted({p.nces_id for p in result.prepared})
    for n, start in enumerate(range(0, len(districts), args.chunk)):
        group = set(districts[start : start + args.chunk])
        part = replace(
            result,
            prepared=[p for p in result.prepared if p.nces_id in group],
            sources=[s for s in result.sources if s.district_nces in group],
            runs=[r for r in result.runs or [] if any(
                s.sha256 == r.sha256 for s in result.sources if s.district_nces in group
            )],
        )  # fmt: skip
        sql = schedules_sql(part)
        sql = build.with_retire(sql, build.KINDS[args.kind])
        (out / f"extra-pay-{args.kind}-{n:03d}.sql").write_text(
            ";\n".join(sql) + ";\n", encoding="utf-8"
        )
    stamp = dt.datetime.now(dt.UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    retire = build.unpublish_sql(outcomes, build.KINDS[args.kind], stamp)
    if retire:
        (out / f"extra-pay-{args.kind}-zzz-unpublish.sql").write_text(
            ";\n".join(retire) + ";\n", encoding="utf-8"
        )
    counts: dict[str, int] = {}
    for o in outcomes:
        counts[o.status] = counts.get(o.status, 0) + 1
    lines = [f"# {build.DEFAULT_TITLE[args.kind]} (PLAN 11)", ""]
    lines += [f"- {k}: {v} học khu" for k, v in sorted(counts.items())]
    lines += [f"- Bảng nạp: {len(result.prepared)}", ""]
    lines += ["| NCES | Kết quả | Chi tiết |", "|---|---|---|"]
    lines += [f"| {o.nces_id} | {o.status} | {o.detail.replace('|', '/')} |" for o in outcomes]
    Path(args.report).write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("\n".join(lines[:8]))
    return 0


def _cmd_jobs_discover(args: argparse.Namespace) -> int:
    from pay_pipeline import jobs

    rows = _wrangler_rows(Path(args.queue))
    found = jobs.discover(
        rows, user_agent(), workers=args.workers, deadline_seconds=args.deadline_minutes * 60
    )
    checked_at = dt.datetime.now(dt.UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    Path(args.sql).write_text(
        "\n".join(jobs.boards_sql(found, checked_at)) + "\n", encoding="utf-8"
    )
    counts: dict[str, int] = {}
    for d in found:
        counts[d.status] = counts.get(d.status, 0) + 1
    print(f"Dò bảng tin AppliTrack: {len(found)}/{len(rows)} học khu, {counts}")
    return 0


def _cmd_jobs_applitrack(args: argparse.Namespace) -> int:
    from pay_pipeline import jobs

    rows = _wrangler_rows(Path(args.boards))
    now = dt.datetime.now(dt.UTC)
    sql, results = jobs.fetch_boards(
        rows, user_agent(), now.date(), now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        deadline_seconds=args.deadline_minutes * 60,
    )  # fmt: skip
    Path(args.sql).write_text("\n".join(sql) + "\n", encoding="utf-8")
    if args.report:
        Path(args.report).write_text(jobs.report(results), encoding="utf-8")
    counts: dict[str, int] = {}
    for r in results:
        counts[r.status] = counts.get(r.status, 0) + 1
    kept = sum(r.kept for r in results)
    seen = sum(r.postings for r in results)
    print(
        f"Bảng tin AppliTrack: {len(results)} bảng {counts}; {seen} tin, giữ {kept} tin GV/HLV/y tá"
    )
    return 0


def _cmd_jobs_edjoin(args: argparse.Namespace) -> int:
    from pay_pipeline import jobs, jobs_edjoin

    known = {str(r["source_id"]) for r in _wrangler_rows(Path(args.known))}
    catalog = _wrangler_rows(Path(args.catalog))
    now = dt.datetime.now(dt.UTC)
    sql, stats, titles = jobs_edjoin.fetch_edjoin(
        known, catalog, user_agent(), now.date(), now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        max_new=args.max_new, deadline_seconds=args.deadline_minutes * 60,
    )  # fmt: skip
    Path(args.sql).write_text("\n".join(sql) + "\n", encoding="utf-8")
    if args.report:
        result = jobs.BoardResult(
            jobs_edjoin.EDJOIN, "ok", stats.fetched, stats.kept, titles=titles
        )
        Path(args.report).write_text(jobs.report([result]).replace(
            "# Bảng tin AppliTrack", "# EdJoin"), encoding="utf-8")  # fmt: skip
    print(
        f"EdJoin: sitemap {stats.sitemap} tin, đã biết {stats.known}, "
        f"tải {stats.fetched} trang mới, giữ {stats.kept}, bỏ {stats.ignored}, lỗi {stats.errors}"
    )
    return 0 if stats.complete else 1


def _cmd_contracts_read(args: argparse.Namespace) -> int:
    from pay_pipeline.contracts import run

    terms = run.read_dir(Path(args.text))
    run.write_json(terms, Path(args.out))
    print("\n".join(run.coverage(terms)))
    return 0


def _cmd_contracts_eval(args: argparse.Namespace) -> int:
    from pay_pipeline.contracts import run

    result = run.evaluate(Path(args.gold), Path(args.text))
    text = run.report(result)
    if args.report:
        Path(args.report).write_text(text)
    print(text)
    # Đọc sai tệ hơn bỏ sót: trang hợp đồng chỉ hiện điều khoản đọc được kèm trích dẫn.
    return 1 if result.wrong else 0


def _cmd_contracts_build(args: argparse.Namespace) -> int:
    from pay_pipeline.contracts import build

    contracts = build.read_list(Path(args.list))
    terms = json.loads(Path(args.terms).read_text())
    stamp = dt.datetime.now(dt.UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    sql = build.build_sql(contracts, terms, stamp)
    Path(args.sql).write_text(";\n".join(sql) + (";\n" if sql else ""))
    print(
        f"{len(contracts)} hợp đồng trong danh sách; {max(0, len(sql) - 1)} học khu có điều khoản"
    )
    return 0


def _cmd_contracts_discover(args: argparse.Namespace) -> int:
    from pay_pipeline.contracts import discover

    found = discover.discover(Path(args.docs), Path(args.manifest), args.tag, ocr=args.ocr)
    discover.write_candidates(found, Path(args.out))
    print(f"{args.tag}: {len(found)} hợp đồng giáo viên")
    return 0


def _cmd_contracts_crawl(args: argparse.Namespace) -> int:
    from pay_pipeline.contracts import crawl

    rows = _wrangler_rows(Path(args.queue))
    shard = [r for i, r in enumerate(rows) if i % args.shards == args.shard]
    known = {str(r["url"]) for r in _wrangler_rows(Path(args.known))} if args.known else set()
    seeds = json.loads(Path(args.seeds).read_text()) if args.seeds else {}
    results = crawl.crawl(
        shard, Path(args.out), known, user_agent(), seeds=seeds,
        deadline_seconds=args.deadline_minutes * 60,
    )  # fmt: skip
    counts: dict[str, int] = {}
    for r in results:
        counts[r.status] = counts.get(r.status, 0) + 1
    files = sum(len(r.files) for r in results)
    print(f"lô {args.shard}: {len(results)}/{len(shard)} học khu, {files} hợp đồng, {counts}")
    return 0


def _cmd_employer_seeds(args: argparse.Namespace) -> int:
    """CSV of researcher-provided pay-document links -> fetch-sources manifest + targets (D-166)."""
    text = Path(args.csv).read_text(encoding="utf-8")
    rows, skipped = employer_seeds.parse_csv(text)
    manifest, targets = employer_seeds.build_outputs(rows, args.release_prefix, args.description)
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    (out / "manifest.json").write_text(
        json.dumps(manifest, indent=1, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    (out / "targets.json").write_text(
        json.dumps(targets, indent=1, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    (out / "skipped.csv").write_text(employer_seeds.skipped_csv(skipped), encoding="utf-8")
    employers = {e for t in targets["targets"] for e in t["employers"]}
    print(
        f"{len(rows)} dòng hợp lệ, {len(manifest['files'])} URL, {len(employers)} employer, "
        f"{len(skipped)} dòng bị loại (xem skipped.csv)"
    )
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="pay-pipeline")
    parser.add_argument("--version", action="version", version=__version__)
    sub = parser.add_subparsers(dest="command", required=True)

    p = sub.add_parser("fetch-sources", help="Tải các tệp nguồn kê khai trong một tệp JSON")
    p.add_argument("manifest", help="Tệp kê khai, vd. pipeline/sources/nces-ccd-2425.json")
    p.add_argument("--out", required=True, help="Thư mục đầu ra (phải trống)")
    p.set_defaults(func=_cmd_fetch_sources)

    p = sub.add_parser(
        "employer-seeds",
        help="Đọc CSV link tài liệu (Gemini...) thành manifest cho fetch-sources và targets.json",
    )
    p.add_argument("csv", help="CSV theo cột của pay_pipeline.employers.seeds.COLUMNS")
    p.add_argument("--out", required=True, help="Thư mục đầu ra: manifest, targets, skipped.csv")
    p.add_argument(
        "--release-prefix", required=True, help="Tiền tố Release, vd. src-employers-pilot"
    )
    p.add_argument("--description", default="Pilot police/fire: link do nhà nghiên cứu cung cấp")
    p.set_defaults(func=_cmd_employer_seeds)

    p = sub.add_parser("verify-sources", help="Kiểm SHA-256 các tệp theo manifest.json")
    p.add_argument("directory")
    p.set_defaults(func=_cmd_verify_sources)

    p = sub.add_parser("districts-build", help="Dựng danh mục học khu từ tệp NCES CCD")
    p.add_argument("--sources", required=True, help="Thư mục chứa tệp của Release nguồn")
    p.add_argument("--existing", help="JSON slug hiện có trong D1 (wrangler d1 execute --json)")
    p.add_argument("--schools", help="Tệp ccd_sch_029_*.zip: suy website học khu từ trường (D-035)")
    p.add_argument(
        "--websites", help="CSV website từ danh bạ của bang: nces_id,website,source (D-037)"
    )
    p.add_argument("--sql", required=True, help="Tệp SQL đầu ra để nạp vào D1")
    p.add_argument("--report", required=True, help="Báo cáo Markdown đầu ra")
    p.set_defaults(func=_cmd_districts_build)

    p = sub.add_parser("schedules-build", help="Nhập bảng lương do bang công bố (CA J-90, KY)")
    p.add_argument("--sources", required=True, help="Thư mục tệp của Release src-state-salaries-*")
    p.add_argument("--ccd", required=True, help="Thư mục tệp của Release src-nces-ccd-*")
    p.add_argument("--catalog", required=True, help="JSON học khu trong D1 (wrangler --json)")
    p.add_argument("--published", help="JSON bảng lương đang published trong D1")
    p.add_argument("--release-tag", required=True, help="Tag Release chứa tệp nguồn")
    p.add_argument("--ky-years", type=int, default=state_import.KY_YEARS)
    p.add_argument("--holds", help="JSON các bảng giữ lại để xem tay (kiểm tra chéo phát hiện sai)")
    p.add_argument("--today", help="Ngày chạy (YYYY-MM-DD), mặc định hôm nay theo UTC")
    p.add_argument("--sql", required=True, help="Tệp SQL đầu ra")
    p.add_argument("--report", required=True, help="Báo cáo Markdown đầu ra")
    p.set_defaults(func=_cmd_schedules_build)

    p = sub.add_parser("unpublish-docs", help="Gỡ bảng đọc từ tài liệu dùng chung (D-066)")
    p.add_argument("--urls", required=True, help="Tệp danh sách URL tài liệu, mỗi dòng một URL")
    p.add_argument("--reason", required=True, help="Lý do ghi vào district_pipeline/review_queue")
    p.add_argument("--sql", required=True, help="Tệp SQL đầu ra")
    p.set_defaults(func=_cmd_unpublish_docs)
    p = sub.add_parser("reject-schedules", help="Loại bảng chờ duyệt theo id (như nút Loại)")
    p.add_argument("--ids", required=True, help="Tệp id bảng, mỗi dòng một id (# ghi chú)")
    p.add_argument(
        "--requeue", action="store_true", help="Gỡ bảng published về hàng chờ duyệt (D-067)"
    )
    p.add_argument("--reason", required=True, help="Lý do loại")
    p.add_argument("--sql", required=True, help="Tệp SQL đầu ra")
    p.set_defaults(func=_cmd_reject_schedules)
    p = sub.add_parser("due-districts", help="Đặt học khu đến hạn đọc lại ngay (D-069)")
    p.add_argument("--ids-file", required=True, help="CSV có cột nces_id")
    p.add_argument("--sql", required=True, help="Tệp SQL đầu ra")
    p.set_defaults(func=_cmd_due_districts)
    p = sub.add_parser("retire-future", help="Thay bảng năm tương lai đọc trước D-070")
    p.add_argument("--sql", required=True, help="Tệp SQL đầu ra")
    p.set_defaults(func=_cmd_retire_future)

    p = sub.add_parser("federal-build", help="Bảng lương liên bang: OPM GS, y tá VA (D-065)")
    p.add_argument("--sources", required=True, help="Thư mục tệp của Release src-federal-pay-*")
    p.add_argument("--release-tag", required=True, help="Tag Release chứa tệp nguồn")
    p.add_argument("--sql", required=True, help="Tệp SQL đầu ra")
    p.add_argument("--report", required=True, help="Báo cáo Markdown đầu ra")
    p.set_defaults(func=_cmd_federal_build)

    p = sub.add_parser("pdf-gather", help="Pipeline PDF: Discover, Fetch, Classify một lô")
    p.add_argument("--queue", required=True, help="JSON hàng đợi từ D1 (wrangler --json)")
    p.add_argument("--known", help="JSON tài liệu đã xử lý (url, sha256, model)")
    p.add_argument("--seeds", help="CSV link bảng lương tìm tay: nces_id,url,note (D-038)")
    p.add_argument("--manual", help="CSV file tải tay: nces_id,file,url (D-051)")
    p.add_argument("--manual-dir", help="Thư mục chứa file tải tay")
    p.add_argument("--out", required=True, help="Thư mục làm việc")
    p.add_argument("--workers", type=int, default=16)
    p.add_argument("--deadline-minutes", type=float, default=40)
    p.set_defaults(func=_cmd_pdf_gather)

    p = sub.add_parser("pdf-shard", help="Pipeline PDF: chia hàng đợi thành lô chạy song song")
    p.add_argument("--queue", required=True, help="JSON hàng đợi từ D1 (wrangler --json)")
    p.add_argument("--shards", type=int, required=True)
    p.add_argument("--out-dir", required=True, help="Thư mục ghi queue-<i>.json")
    p.set_defaults(func=_cmd_pdf_shard)

    p = sub.add_parser("pdf-extract", help="Pipeline PDF: đọc bảng lương (tất định, không API)")
    p.add_argument("--work", required=True)
    p.set_defaults(func=_cmd_pdf_extract)

    p = sub.add_parser("pdf-build", help="Pipeline PDF: Validate, SQL cho D1, báo cáo")
    p.add_argument("--work", required=True)
    p.add_argument("--catalog", required=True)
    p.add_argument("--published")
    p.add_argument("--release-tag", required=True)
    p.add_argument("--run-key", required=True)
    p.add_argument("--sql", required=True)
    p.add_argument("--report", required=True)
    p.set_defaults(func=_cmd_pdf_build)

    p = sub.add_parser("pdf-eval", help="Chạy pipeline trên bộ chuẩn và đo độ chính xác")
    p.add_argument("--gold", required=True, help="Thư mục pipeline/gold")
    p.add_argument("--docs", required=True, help="Thư mục chứa tài liệu của bộ chuẩn")
    p.add_argument("--report", required=True)
    p.set_defaults(func=_cmd_pdf_eval)

    p = sub.add_parser("extra-pay-survey", help="Đếm tài liệu có trang phụ cấp, dạy thay (PLAN 11)")
    p.add_argument("--docs", required=True, help="Thư mục tài liệu đã giải nén từ docs.tar")
    p.add_argument("--manifest", help="manifest.json của Release (URL, SHA-256)")
    p.add_argument(
        "--seen", required=True, help="Tệp tên tài liệu đã quét, để bỏ trùng giữa các Release"
    )
    p.add_argument("--out", required=True, help="Tệp JSONL, ghi nối")
    p.set_defaults(func=_cmd_extra_pay_survey)

    p = sub.add_parser(
        "extra-pay-read", help="Đọc bảng phụ cấp trong tài liệu một Release (PLAN 11)"
    )
    p.add_argument("--docs", required=True)
    p.add_argument("--manifest", required=True)
    p.add_argument("--tag", required=True, help="Tên Release chứa tài liệu")
    p.add_argument("--seen", required=True)
    p.add_argument("--out", required=True, help="Tệp JSONL, ghi nối")
    p.add_argument("--kind", choices=["stipend", "substitute"], default="stipend")
    p.set_defaults(func=_cmd_extra_pay_read)

    p = sub.add_parser("extra-pay-crawl", help="Tìm tài liệu phụ cấp HLV trên website (PLAN 11)")
    p.add_argument("--queue", required=True, help="nces_id, website từ D1 (JSON wrangler)")
    p.add_argument("--known", help="url đã có trong source_documents (JSON wrangler)")
    p.add_argument("--shard", type=int, default=0)
    p.add_argument("--shards", type=int, default=1)
    p.add_argument("--out", required=True)
    p.add_argument("--deadline-minutes", type=float, default=300)
    p.add_argument("--seeds", help="JSON {nces_id: [trang]} từ extra-pay-seeds")
    p.add_argument("--kind", choices=["stipend", "substitute"], default="stipend")
    p.set_defaults(func=_cmd_extra_pay_crawl)

    p = sub.add_parser("extra-pay-seeds", help="Trang lương đã biết từ work.json (PLAN 11)")
    p.add_argument("--work-dir", required=True, help="Thư mục chứa các tệp *.json (work.json)")
    p.add_argument("--out", required=True)
    p.set_defaults(func=_cmd_extra_pay_seeds)

    p = sub.add_parser("nurse-crawl", help="Tải hợp đồng y tá từ trang công đoàn (PLAN 11, D-128)")
    p.add_argument("--out", required=True)
    p.add_argument("--limit", type=int, help="Số đơn vị tối đa mỗi công đoàn (thử)")
    p.add_argument("--only", help="Chỉ các công đoàn này, mã cách nhau dấu phẩy (wsna,mna-ma)")
    p.set_defaults(func=_cmd_nurse_crawl)

    p = sub.add_parser("extra-pay-eval", help="So bảng phụ cấp HLV với bộ chuẩn (D-133)")
    p.add_argument("--gold", required=True)
    p.add_argument("--docs", required=True)
    p.add_argument("--today", default=dt.datetime.now(dt.UTC).date().isoformat())
    p.add_argument("--report")
    p.set_defaults(func=_cmd_extra_pay_eval)

    p = sub.add_parser("nurse-state-build", help="Đọc ngạch y tá trong bảng lương bang (D-130)")
    p.add_argument("--docs", required=True)
    p.add_argument("--manifest", required=True)
    p.add_argument("--tag", required=True)
    p.add_argument("--sql", required=True)
    p.set_defaults(func=_cmd_nurse_state_build)

    p = sub.add_parser("nurse-build", help="Đọc thang lương y tá, SQL cho D1 (PLAN 11, D-128)")
    p.add_argument("--docs", required=True)
    p.add_argument("--manifest", required=True)
    p.add_argument("--tag", required=True)
    p.add_argument("--sql", required=True)
    p.add_argument("--readings", required=True, help="Tệp JSONL ghi kết quả đọc")
    p.add_argument("--report", required=True)
    p.set_defaults(func=_cmd_nurse_build)

    p = sub.add_parser("extra-pay-build", help="Chọn bảng phụ cấp, SQL cho D1 (PLAN 11)")
    p.add_argument("--readings", required=True, help="Thư mục các tệp JSONL của extra-pay-read")
    p.add_argument("--catalog", required=True, help="nces_id, state, name, active từ D1 (JSON)")
    p.add_argument("--sql-dir", required=True, help="Thư mục ghi các tệp extra-pay-NNN.sql")
    p.add_argument("--chunk", type=int, default=100, help="Số học khu mỗi tệp SQL")
    p.add_argument("--kind", choices=["stipend", "substitute"], default="stipend")
    p.add_argument("--report", required=True)
    p.set_defaults(func=_cmd_extra_pay_build)

    p = sub.add_parser("jobs-discover", help="Tìm bảng tin AppliTrack trên website học khu (D-137)")
    p.add_argument("--queue", required=True, help="id, website từ D1 (JSON wrangler)")
    p.add_argument("--sql", required=True, help="Tệp SQL ghi district_job_boards")
    p.add_argument("--deadline-minutes", type=float, default=60)
    p.add_argument("--workers", type=int, default=16, help="Số website dò song song")
    p.set_defaults(func=_cmd_jobs_discover)

    p = sub.add_parser("jobs-applitrack", help="Đọc tin GV/HLV/y tá từ bảng AppliTrack (D-137)")
    p.add_argument("--boards", required=True, help="district_id, board, name, state, city (JSON)")
    p.add_argument("--sql", required=True, help="Tệp SQL ghi job_postings")
    p.add_argument("--report", help="Tệp Markdown: tiêu đề được giữ và bị loại, để soát phân loại")
    p.add_argument("--deadline-minutes", type=float, default=90)
    p.set_defaults(func=_cmd_jobs_applitrack)

    p = sub.add_parser("jobs-edjoin", help="Đọc tin GV/HLV/y tá từ EdJoin (D-140)")
    p.add_argument("--known", required=True, help="source_id EdJoin đã có trong D1 (JSON)")
    p.add_argument("--catalog", required=True, help="id, name, state, state_name, city (JSON)")
    p.add_argument("--sql", required=True)
    p.add_argument("--report")
    p.add_argument("--max-new", type=int, default=3000, help="Số trang tin mới tối đa mỗi lần")
    p.add_argument("--deadline-minutes", type=float, default=90)
    p.set_defaults(func=_cmd_jobs_edjoin)

    p = sub.add_parser("contracts-read", help="Đọc điều khoản hợp đồng giáo viên (PLAN 11)")
    p.add_argument("--text", required=True, help="Thư mục tệp .txt của pdftotext -layout")
    p.add_argument("--out", required=True, help="Tệp JSON kết quả, kèm trích dẫn và trang")
    p.set_defaults(func=_cmd_contracts_read)

    p = sub.add_parser("contracts-eval", help="So điều khoản hợp đồng với bộ chuẩn (PLAN 11)")
    p.add_argument("--gold", required=True, help="Tệp TSV bộ chuẩn (contracts/gold-ohio.tsv)")
    p.add_argument("--text", required=True)
    p.add_argument("--report")
    p.set_defaults(func=_cmd_contracts_eval)

    p = sub.add_parser("contracts-build", help="SQL nạp điều khoản hợp đồng vào D1 (D-145)")
    p.add_argument("--list", required=True, help="CSV nces_id,release,asset,sha256,url")
    p.add_argument("--terms", required=True, help="JSON của contracts-read")
    p.add_argument("--sql", required=True)
    p.set_defaults(func=_cmd_contracts_build)

    p = sub.add_parser("contracts-discover", help="Tìm hợp đồng GV trong tài liệu đã tải (D-152)")
    p.add_argument("--docs", required=True, help="Thư mục giải nén docs.tar")
    p.add_argument("--manifest", required=True)
    p.add_argument("--tag", required=True)
    p.add_argument("--out", required=True, help="CSV, ghi nối")
    p.add_argument("--ocr", action="store_true", help="OCR bìa bản scan để nhận diện")
    p.set_defaults(func=_cmd_contracts_discover)

    p = sub.add_parser("contracts-crawl", help="Tìm hợp đồng GV trên website học khu (D-153)")
    p.add_argument("--queue", required=True, help="nces_id, website từ D1 (JSON wrangler)")
    p.add_argument("--known", help="url đã có trong source_documents (JSON wrangler)")
    p.add_argument("--seeds", help="JSON {nces_id: [trang]} từ extra-pay-seeds")
    p.add_argument("--shard", type=int, default=0)
    p.add_argument("--shards", type=int, default=1)
    p.add_argument("--out", required=True)
    p.add_argument("--deadline-minutes", type=float, default=290)
    p.set_defaults(func=_cmd_contracts_crawl)
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    result: int = args.func(args)
    return result


if __name__ == "__main__":
    sys.exit(main())
