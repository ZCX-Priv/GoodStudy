#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Convert courseware images under resources/**/assets/img to lossy WebP.

Rules implemented (per task spec):
  * quality=82, method=6, original pixel size preserved (no resize);
  * PNG/JPEG with alpha -> RGBA before encoding, lossless=False;
  * target file sits next to the source with a .webp suffix;
  * an existing .webp newer than the source is reused (idempotent);
  * every output is reopened and validated: decodable + exact same size;
  * if webp >= 95% of the original size the output is discarded (no gain);
  * validated originals are moved to .cache/originals/images/<rel path>;
  * resources/**/index.html gets src -> .webp plus decoding="async" and
    loading="lazy" on local <img> tags.

Usage:
    python scripts/to-webp.py --dry-run     # plan only, writes nothing
    python scripts/to-webp.py               # convert + archive + rewrite HTML
    python scripts/to-webp.py --html-only   # rewrite HTML using existing webp
    python scripts/to-webp.py --only dynamicbasic   # limit to matching paths
"""

from __future__ import annotations

import argparse
import hashlib
import os
import re
import shutil
import sys
import time
from dataclasses import dataclass
from pathlib import Path, PurePosixPath

try:
    from PIL import Image
except ImportError:  # pragma: no cover
    sys.exit("Pillow is required: python -m pip install Pillow")

ROOT = Path(__file__).resolve().parents[1]
RESOURCES = ROOT / "resources"
ARCHIVE_ROOT = ROOT / ".cache" / "originals" / "images"

SOURCE_EXTS = {".png", ".jpg", ".jpeg"}
IMAGE_EXTS = SOURCE_EXTS | {".webp", ".gif", ".svg", ".avif"}
QUALITY = 82
METHOD = 6
GAIN_THRESHOLD_PERCENT = 95  # webp must be < 95% of the source to be kept

IMG_TAG_RE = re.compile(r"<img\b[^>]*>", re.IGNORECASE)
SRC_RE = re.compile(r"(\bsrc\s*=\s*)([\"'])([^\"']+)\2", re.IGNORECASE)
SRC_ANY_RE = re.compile(
    r"\bsrc\s*=\s*(?:\"([^\"]*)\"|'([^']*)'|([^\s>\"']+))", re.IGNORECASE
)
DECODING_RE = re.compile(r"\bdecoding\s*=", re.IGNORECASE)
LOADING_RE = re.compile(r"\bloading\s*=", re.IGNORECASE)
SCHEME_RE = re.compile(r"^(?:[a-zA-Z][a-zA-Z0-9+.-]*:|//)", re.IGNORECASE)


@dataclass
class Item:
    src: Path
    rel: str
    src_size: int = 0
    dst: Path | None = None
    dst_size: int = 0
    width: int = 0
    height: int = 0
    mode: str = ""
    status: str = "pending"  # converted | fresh | failed | no_gain | archived_only
    detail: str = ""


def human(n: int) -> str:
    value = float(n)
    for unit in ("B", "KB", "MB", "GB"):
        if value < 1024 or unit == "GB":
            return f"{value:.1f} {unit}" if unit != "B" else f"{int(value)} B"
        value /= 1024
    return f"{n} B"


def read_text(path: Path) -> str:
    # newline="" preserves the original CRLF/LF mix byte-for-byte.
    with path.open("r", encoding="utf-8", newline="") as fh:
        return fh.read()


def write_text_atomic(path: Path, text: str) -> None:
    tmp = path.with_name(path.name + ".tmp-to-webp")
    with tmp.open("w", encoding="utf-8", newline="") as fh:
        fh.write(text)
    os.replace(tmp, path)


def in_scope(path: Path) -> bool:
    """True only for files below <any>/assets/img/ inside resources."""
    try:
        parts = path.relative_to(RESOURCES).parts
    except ValueError:
        return False
    for i in range(len(parts) - 1):
        if parts[i] == "assets" and parts[i + 1] == "img":
            return True
    return False


def resources_total_bytes() -> int:
    return sum(p.stat().st_size for p in RESOURCES.rglob("*") if p.is_file())


def discover(only: str | None) -> tuple[list[Item], list[Path]]:
    items: list[Item] = []
    outside: list[Path] = []
    seen_dst: dict[str, str] = {}
    for path in sorted(RESOURCES.rglob("*")):
        if not path.is_file() or path.suffix.lower() not in SOURCE_EXTS:
            continue
        if not in_scope(path):
            outside.append(path)
            continue
        rel = path.relative_to(RESOURCES).as_posix()
        if only and only.lower() not in rel.lower():
            continue
        key = os.path.normcase(str(path.with_suffix(".webp")))
        if key in seen_dst:
            raise SystemExit(f"target collision: {rel} and {seen_dst[key]}")
        seen_dst[key] = rel
        items.append(Item(src=path, rel=rel))
    return items, outside


def probe(path: Path) -> tuple[int, int, str, int, bool]:
    """Return (width, height, mode, exif_orientation, has_alpha) without writing."""
    with Image.open(path) as im:
        im.load()
        orientation = im.getexif().get(0x0112, 1)
        has_alpha = im.mode in ("RGBA", "LA", "PA") or (
            im.mode == "P" and "transparency" in im.info
        )
        return im.size[0], im.size[1], im.mode, orientation, has_alpha


def encode(src: Path, dst: Path) -> tuple[tuple[int, int], str, bool]:
    with Image.open(src) as im:
        im.load()
        size = im.size
        mode = im.mode
        has_alpha = mode in ("RGBA", "LA", "PA") or (
            mode == "P" and "transparency" in im.info
        )
        if has_alpha:
            work = im.convert("RGBA")
        elif mode == "RGB":
            work = im
        else:
            # L / P / CMYK / I;16 ... -> 8-bit RGB (WebP has no CMYK)
            work = im.convert("RGB")
        work.save(
            dst,
            format="WEBP",
            quality=QUALITY,
            method=METHOD,
            lossless=False,
        )
    return size, mode, has_alpha


def validate(dst: Path, expected_size: tuple[int, int]) -> tuple[bool, str]:
    with Image.open(dst) as chk:
        if (chk.format or "").upper() != "WEBP":
            return False, f"格式不是 WEBP: {chk.format}"
        chk.load()  # forces a full decode
        if chk.size != expected_size:
            return False, f"尺寸不一致: {chk.size} != {expected_size}"
    return True, ""


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def unique_path(target: Path) -> Path:
    stem, suffix = target.stem, target.suffix
    n = 1
    while True:
        candidate = target.with_name(f"{stem}.{n}{suffix}")
        if not candidate.exists():
            return candidate
        n += 1


def archive_original(src: Path) -> Path:
    rel = src.relative_to(RESOURCES)
    target = ARCHIVE_ROOT / rel
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.exists():
        if target.stat().st_size == src.stat().st_size and sha256(target) == sha256(src):
            src.unlink()  # byte-identical copy already archived
            return target
        target = unique_path(target)
    shutil.move(str(src), str(target))
    return target


def split_tail(src: str) -> tuple[str, str]:
    cut = len(src)
    for ch in ("?", "#"):
        pos = src.find(ch)
        if pos != -1:
            cut = min(cut, pos)
    return src[:cut], src[cut:]


def img_attrs(tag: str) -> str:
    add: list[str] = []
    if not DECODING_RE.search(tag):
        add.append('decoding="async"')
    if not LOADING_RE.search(tag):
        add.append('loading="lazy"')
    if not add:
        return tag
    suffix = " " + " ".join(add)
    if tag.endswith("/>"):
        return tag[:-2].rstrip() + suffix + " />"
    return tag[:-1].rstrip() + suffix + ">"


def rewrite_tag(tag: str, base: Path, validated: set[str]) -> tuple[str, bool]:
    src_match = SRC_RE.search(tag)
    if not src_match:
        return tag, False
    src = src_match.group(3)
    if not src or SCHEME_RE.match(src) or src.lower().startswith("data:"):
        return tag, False

    path_part, tail = split_tail(src)
    suffix = PurePosixPath(path_part.replace("\\", "/")).suffix.lower()
    if suffix not in IMAGE_EXTS:
        return tag, False

    new_tag = tag
    changed = False
    if suffix in SOURCE_EXTS:
        resolved = (base / path_part).resolve()
        candidate = resolved.with_suffix(".webp")
        if os.path.normcase(str(candidate)) in validated:
            new_path = str(PurePosixPath(path_part.replace("\\", "/")).with_suffix(".webp"))
            new_src = new_path + tail
            new_tag = tag[: src_match.start(3)] + new_src + tag[src_match.end(3) :]
            changed = True

    with_attrs = img_attrs(new_tag)
    if with_attrs != new_tag:
        changed = True
    return with_attrs, changed


def iter_index_html() -> list[Path]:
    return sorted(p for p in RESOURCES.rglob("index.html") if p.is_file())


def collect_existing_webp(validated: set[str]) -> int:
    """Accept already-converted .webp siblings referenced by index.html.

    Needed for idempotent re-runs (the source may already be archived) and for
    recovering a run that stopped between archiving and HTML rewriting.
    """
    added = 0
    for html in iter_index_html():
        try:
            text = read_text(html)
        except UnicodeDecodeError:
            continue
        for tag_match in IMG_TAG_RE.finditer(text):
            src_match = SRC_RE.search(tag_match.group(0))
            if not src_match:
                continue
            src = src_match.group(3)
            if not src or SCHEME_RE.match(src) or src.lower().startswith("data:"):
                continue
            path_part, _ = split_tail(src)
            if PurePosixPath(path_part).suffix.lower() not in SOURCE_EXTS:
                continue
            candidate = (html.parent / path_part).with_suffix(".webp")
            key = os.path.normcase(str(candidate.resolve()))
            if key in validated or not candidate.exists():
                continue
            try:
                with Image.open(candidate) as im:
                    if (im.format or "").upper() != "WEBP":
                        continue
                    im.load()
            except Exception:  # noqa: BLE001 - skip unreadable siblings
                continue
            validated.add(key)
            added += 1
    return added


def backup_html(path: Path) -> None:
    rel = path.relative_to(RESOURCES)
    target = ARCHIVE_ROOT / "_html_backup" / rel
    if target.exists():
        return
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(path, target)


def rewrite_html(validated: set[str], dry_run: bool) -> tuple[int, int, list[str]]:
    files_changed = 0
    tags_changed = 0
    samples: list[str] = []
    for html in iter_index_html():
        try:
            text = read_text(html)
        except UnicodeDecodeError as exc:
            print(f"  [HTML-SKIP] {html}: 非 UTF-8 ({exc})")
            continue

        counter = {"n": 0}

        def repl(match: re.Match[str]) -> str:
            new_tag, changed = rewrite_tag(match.group(0), html.parent, validated)
            if changed:
                counter["n"] += 1
                if len(samples) < 6:
                    samples.append(
                        f"{html.relative_to(RESOURCES).as_posix()}\n"
                        f"    - {match.group(0)}\n"
                        f"    + {new_tag}"
                    )
            return new_tag

        new_text = IMG_TAG_RE.sub(repl, text)
        if new_text != text:
            files_changed += 1
            tags_changed += counter["n"]
            print(f"  [HTML] {html.relative_to(RESOURCES).as_posix()}: {counter['n']} tag(s)")
            if not dry_run:
                backup_html(html)
                write_text_atomic(html, new_text)
    return files_changed, tags_changed, samples


def collect_validated_webp(items: list[Item]) -> tuple[set[str], list[tuple[Item, str]]]:
    """For --html-only: trust siblings that already validate, report the rest."""
    validated: set[str] = set()
    bad: list[tuple[Item, str]] = []
    for item in items:
        dst = item.src.with_suffix(".webp")
        if not dst.exists():
            bad.append((item, "缺少同名 .webp"))
            continue
        try:
            ok, msg = validate(dst, probe(item.src)[:2])
        except Exception as exc:  # noqa: BLE001 - report, never crash the batch
            ok, msg = False, f"无法校验: {exc}"
        if ok:
            validated.add(os.path.normcase(str(dst.resolve())))
        else:
            bad.append((item, msg))
    return validated, bad


def check_missing_refs() -> list[str]:
    missing: list[str] = []
    for html in sorted(RESOURCES.rglob("*.html")):
        try:
            text = read_text(html)
        except UnicodeDecodeError:
            continue
        for tag_match in IMG_TAG_RE.finditer(text):
            src_match = SRC_ANY_RE.search(tag_match.group(0))
            if not src_match:
                continue
            src = next((g for g in src_match.groups() if g is not None), "")
            if not src or SCHEME_RE.match(src) or src.lower().startswith("data:"):
                continue
            path_part, _ = split_tail(src)
            if PurePosixPath(path_part).suffix.lower() not in IMAGE_EXTS:
                missing.append(
                    f"{html.relative_to(RESOURCES).as_posix()} -> {src!r} "
                    f"(非图片占位，非本次改动)"
                )
                continue
            if not (html.parent / path_part).exists():
                missing.append(
                    f"{html.relative_to(RESOURCES).as_posix()} -> {src} (文件不存在)"
                )
    return missing


def run(args: argparse.Namespace) -> int:
    started = time.perf_counter()
    if not RESOURCES.is_dir():
        print(f"resources directory not found: {RESOURCES}")
        return 2

    before_total = resources_total_bytes()
    items, outside = discover(args.only)
    print(f"resources root : {RESOURCES}")
    print(f"in-scope images: {len(items)}  ({human(sum(i.src.stat().st_size for i in items))})")
    if outside:
        print(f"out-of-scope   : {len(outside)} image(s) outside assets/img, left untouched")
    print(f"resources total: {human(before_total)}")
    print()

    if args.dry_run:
        total_src = 0
        existing_pairs = 0
        orientation_hits: list[str] = []
        for item in items:
            size = item.src.stat().st_size
            total_src += size
            dst = item.src.with_suffix(".webp")
            exists = dst.exists()
            state = ""
            if exists:
                existing_pairs += 1
                state = " [webp exists" + (
                    ", newer -> reuse]" if dst.stat().st_mtime > item.src.stat().st_mtime else ", stale -> re-encode]"
                )
            try:
                width, height, mode, orientation, alpha = probe(item.src)
            except Exception as exc:  # noqa: BLE001
                print(f"  [BROKEN] {item.rel}: {exc}")
                continue
            if orientation not in (0, 1, None):
                orientation_hits.append(f"{item.rel} (EXIF orientation={orientation})")
            print(
                f"  {item.rel}  {human(size)}  {width}x{height}  {mode}"
                f"{' +alpha' if alpha else ''}{state}"
            )
        print()
        print(f"total source bytes: {human(total_src)}")
        print(f"existing same-name webp: {existing_pairs}")
        if orientation_hits:
            print(f"EXIF orientation warnings: {len(orientation_hits)}")
            for line in orientation_hits:
                print(f"  - {line}")
        print("[dry-run] no files will be written")
        return 0

    validated: set[str] = set()
    converted: list[Item] = []
    fresh: list[Item] = []
    failed: list[Item] = []
    no_gain: list[Item] = []

    if args.html_only:
        print("== html-only mode: validating existing .webp siblings ==")
        validated, bad = collect_validated_webp(items)
        for item, msg in bad:
            item.detail = msg
            failed.append(item)
        print(f"validated: {len(validated)}  invalid/missing: {len(bad)}")
    else:
        print("== converting ==")
        for index, item in enumerate(items, 1):
            src = item.src
            dst = src.with_suffix(".webp")
            item.dst = dst
            try:
                item.src_size = src.stat().st_size
            except OSError as exc:
                item.status = "failed"
                item.detail = f"无法读取源文件: {exc}"
                failed.append(item)
                continue
            existed = dst.exists()
            try:
                width, height, mode, orientation, has_alpha = probe(src)
            except Exception as exc:  # noqa: BLE001
                item.status = "failed"
                item.detail = f"无法打开源图: {exc}"
                failed.append(item)
                print(f"  [{index}/{len(items)}] FAIL {item.rel}: {item.detail}")
                continue
            item.width, item.height, item.mode = width, height, mode
            if orientation not in (0, 1, None):
                item.status = "failed"
                item.detail = f"EXIF orientation={orientation}，为免视觉错位跳过"
                failed.append(item)
                print(f"  [{index}/{len(items)}] FAIL {item.rel}: {item.detail}")
                continue

            if existed and dst.stat().st_mtime > src.stat().st_mtime:
                item.status = "fresh"
                try:
                    ok, msg = validate(dst, (width, height))
                except Exception as exc:  # noqa: BLE001
                    ok, msg = False, f"无法解码: {exc}"
                if not ok:
                    item.status = "failed"
                    item.detail = f"已有 webp 校验失败: {msg}"
                    failed.append(item)
                    print(f"  [{index}/{len(items)}] FAIL {item.rel}: {item.detail}")
                    continue
                item.dst_size = dst.stat().st_size
                if item.dst_size * 100 >= item.src_size * GAIN_THRESHOLD_PERCENT:
                    item.status = "no_gain"
                    item.detail = "已有 webp 体积未低于原图 95%，保留原图"
                    no_gain.append(item)
                    print(f"  [{index}/{len(items)}] NOGAIN {item.rel}: {item.detail}")
                    continue
                try:
                    archived = archive_original(src)
                except Exception as exc:  # noqa: BLE001
                    item.status = "failed"
                    item.detail = f"归档失败: {exc}"
                    failed.append(item)
                    print(f"  [{index}/{len(items)}] FAIL {item.rel}: {item.detail}")
                    continue
                item.status = "fresh"
                fresh.append(item)
                validated.add(os.path.normcase(str(dst.resolve())))
                print(
                    f"  [{index}/{len(items)}] REUSE {item.rel}  "
                    f"{human(item.src_size)} -> {human(item.dst_size)}  archive={archived.relative_to(ROOT)}"
                )
                continue

            # encode
            try:
                size, mode, has_alpha = encode(src, dst)
            except Exception as exc:  # noqa: BLE001
                if not existed and dst.exists():
                    try:
                        dst.unlink()
                    except OSError:
                        pass
                item.status = "failed"
                item.detail = f"编码失败: {exc}"
                failed.append(item)
                print(f"  [{index}/{len(items)}] FAIL {item.rel}: {item.detail}")
                continue

            # validate
            try:
                ok, msg = validate(dst, size)
            except Exception as exc:  # noqa: BLE001
                ok, msg = False, f"无法解码: {exc}"
            if not ok:
                if not existed:
                    try:
                        dst.unlink()
                    except OSError:
                        pass
                item.status = "failed"
                item.detail = f"输出校验失败: {msg}"
                failed.append(item)
                print(f"  [{index}/{len(items)}] FAIL {item.rel}: {item.detail}")
                continue

            item.dst_size = dst.stat().st_size
            if item.dst_size * 100 >= item.src_size * GAIN_THRESHOLD_PERCENT:
                if not existed:
                    try:
                        dst.unlink()
                    except OSError:
                        pass
                item.status = "no_gain"
                item.detail = (
                    f"webp {human(item.dst_size)} 未低于原图 95% "
                    f"({human(item.src_size)})，已丢弃 webp 并保留原图"
                    if not existed
                    else f"已有 webp {human(item.dst_size)} 未低于原图 95%，保留原图"
                )
                no_gain.append(item)
                print(f"  [{index}/{len(items)}] NOGAIN {item.rel}: {item.detail}")
                continue

            # archive original
            try:
                archived = archive_original(src)
            except Exception as exc:  # noqa: BLE001
                item.status = "failed"
                item.detail = f"归档失败（webp 已生成，原图未删）: {exc}"
                failed.append(item)
                print(f"  [{index}/{len(items)}] FAIL {item.rel}: {item.detail}")
                continue

            item.status = "converted"
            converted.append(item)
            validated.add(os.path.normcase(str(dst.resolve())))
            print(
                f"  [{index}/{len(items)}] OK {item.rel}  "
                f"{human(item.src_size)} -> {human(item.dst_size)}  "
                f"({item.dst_size * 100 / item.src_size:.1f}%)  "
                f"archive={archived.relative_to(ROOT)}"
            )

    extra = collect_existing_webp(validated)
    if extra:
        print(f"accepted existing sibling webp for HTML: {extra}")

    print()
    print("== rewriting index.html ==")
    html_files, html_tags, samples = rewrite_html(validated, dry_run=False)
    if samples:
        print("  sample changes:")
        for sample in samples:
            print("  " + sample.replace("\n", "\n  "))

    # ------------------------------------------------------------------ report
    after_total = resources_total_bytes()
    remaining = [
        p
        for p in RESOURCES.rglob("*")
        if p.is_file() and p.suffix.lower() in SOURCE_EXTS and in_scope(p)
    ]
    remaining_bytes = sum(p.stat().st_size for p in remaining)
    missing = check_missing_refs()

    converted_src_bytes = sum(i.src_size for i in converted)
    converted_webp_bytes = sum(i.dst_size for i in converted)
    fresh_src_bytes = sum(i.src_size for i in fresh)
    fresh_webp_bytes = sum(i.dst_size for i in fresh)

    print()
    print("================ SUMMARY ================")
    print(f"in-scope source images : {len(items)}")
    print(f"converted              : {len(converted)}  ({human(converted_src_bytes)} -> {human(converted_webp_bytes)})")
    if fresh:
        print(f"reused fresh webp      : {len(fresh)}  ({human(fresh_src_bytes)} -> {human(fresh_webp_bytes)})")
    print(f"failed                 : {len(failed)}")
    for item in failed:
        print(f"  - {item.rel}: {item.detail}")
    print(f"no-gain skipped        : {len(no_gain)}")
    for item in no_gain:
        print(f"  - {item.rel}: {item.detail}")
    print(f"html files changed     : {html_files}")
    print(f"img tags changed       : {html_tags}")
    print(f"remaining source images: {len(remaining)}  ({human(remaining_bytes)})")
    for path in remaining:
        print(f"  - {path.relative_to(RESOURCES).as_posix()}")
    print(f"missing img refs       : {len(missing)}")
    for line in missing:
        print(f"  - {line}")
    print(f"resources total before : {human(before_total)}")
    print(f"resources total after  : {human(after_total)}")
    if before_total:
        print(f"resources delta        : {human(after_total - before_total)}  ({(after_total - before_total) * 100 / before_total:+.2f}%)")
    print(f"elapsed                : {time.perf_counter() - started:.1f}s")
    print("=========================================")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true", help="list the plan, write nothing")
    parser.add_argument("--only", default=None, help="only paths containing this substring")
    parser.add_argument("--html-only", action="store_true", help="rewrite HTML using existing .webp siblings")
    args = parser.parse_args()

    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except AttributeError:
        pass
    return run(args)


if __name__ == "__main__":
    raise SystemExit(main())
