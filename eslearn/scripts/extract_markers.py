from __future__ import annotations

import argparse
import io
import os
import re
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Iterable

try:
    import fitz
except ImportError:  # pragma: no cover - exercised when dependencies are missing
    fitz = None

try:
    from dotenv import load_dotenv
except ImportError:  # pragma: no cover
    load_dotenv = None

try:
    from PIL import Image
except ImportError:  # pragma: no cover
    Image = None

try:
    from supabase import create_client
except ImportError:  # pragma: no cover
    create_client = None

TRACK_RE = re.compile(r"\b\d+(?:-\d+)?\b")
DEFAULT_MIN_SIZE = 15.0
DEFAULT_MAX_SIZE = 50.0
DEFAULT_THRESHOLD = 10


@dataclass(frozen=True)
class ImageCandidate:
    page_num: int
    xref: int
    rect: Any
    width: float
    height: float
    file_path: Path | None = None


class MarkerExtractionError(RuntimeError):
    pass


def normalize_track_number(text: str) -> str | None:
    match = TRACK_RE.search(text)
    if not match:
        return None
    return match.group(0)


def is_headphone_size(
    width: float,
    height: float,
    min_size: float = DEFAULT_MIN_SIZE,
    max_size: float = DEFAULT_MAX_SIZE,
) -> bool:
    return min_size <= width <= max_size and min_size <= height <= max_size


def hamming_distance(left: int, right: int) -> int:
    return (left ^ right).bit_count()


def perceptual_hash(image_bytes: bytes, hash_size: int = 8) -> int:
    ensure_pillow()
    with Image.open(io.BytesIO(image_bytes)) as image:
        grayscale = image.convert("L").resize(
            (hash_size, hash_size),
            Image.Resampling.LANCZOS,
        )
        pixels = list(grayscale.getdata())

    average = sum(pixels) / len(pixels)
    value = 0
    for pixel in pixels:
        value = (value << 1) | int(pixel >= average)
    return value


def extract_image_bytes(doc: Any, xref: int) -> bytes:
    pixmap = fitz.Pixmap(doc, xref)
    try:
        if pixmap.alpha or pixmap.n >= 5:
            pixmap = fitz.Pixmap(fitz.csRGB, pixmap)
        return pixmap.tobytes("png")
    finally:
        pixmap = None


def matches_headphone_template(
    doc: Any,
    xref: int,
    template_hash: int,
    threshold: int = DEFAULT_THRESHOLD,
) -> bool:
    image_hash = perceptual_hash(extract_image_bytes(doc, xref))
    return hamming_distance(image_hash, template_hash) <= threshold


def find_track_number(page: Any, icon_rect: Any) -> str | None:
    search_rect = fitz.Rect(
        icon_rect.x0,
        icon_rect.y0,
        icon_rect.x1 + 60,
        icon_rect.y1 + 30,
    )
    words = page.get_text("words", clip=search_rect)
    text = " ".join(str(word[4]) for word in words)
    return normalize_track_number(text)


def detect_candidates(
    pdf_path: Path,
    output_dir: Path,
    pages_to_scan: int = 5,
    min_size: float = DEFAULT_MIN_SIZE,
    max_size: float = DEFAULT_MAX_SIZE,
) -> list[ImageCandidate]:
    ensure_fitz()
    ensure_pdf_exists(pdf_path)
    output_dir.mkdir(parents=True, exist_ok=True)
    candidates: list[ImageCandidate] = []

    with fitz.open(pdf_path) as doc:
        page_count = min(pages_to_scan, len(doc))
        for page_index in range(page_count):
            page = doc.load_page(page_index)
            page_num = page_index + 1
            image_list = page.get_images(full=True)
            image_index = 1

            for image_info in image_list:
                xref = int(image_info[0])
                for rect in page.get_image_rects(xref):
                    if not is_headphone_size(rect.width, rect.height, min_size, max_size):
                        continue

                    file_path = output_dir / f"img_p{page_num}_{image_index:03d}.png"
                    file_path.write_bytes(extract_image_bytes(doc, xref))
                    candidate = ImageCandidate(
                        page_num=page_num,
                        xref=xref,
                        rect=rect,
                        width=rect.width,
                        height=rect.height,
                        file_path=file_path,
                    )
                    candidates.append(candidate)
                    image_index += 1

    return candidates


def extract_headphone_markers(
    pdf_path: Path,
    template_path: Path,
    threshold: int = DEFAULT_THRESHOLD,
    min_size: float = DEFAULT_MIN_SIZE,
    max_size: float = DEFAULT_MAX_SIZE,
) -> list[dict[str, Any]]:
    ensure_fitz()
    ensure_pillow()
    ensure_pdf_exists(pdf_path)
    if not template_path.exists():
        raise MarkerExtractionError(f"模板图片不存在: {template_path}")

    template_hash = perceptual_hash(template_path.read_bytes())
    markers: list[dict[str, Any]] = []

    with fitz.open(pdf_path) as doc:
        for page_index, page in enumerate(doc):
            page_num = page_index + 1
            page_width = page.rect.width
            page_height = page.rect.height

            for image_info in page.get_images(full=True):
                xref = int(image_info[0])
                for rect in page.get_image_rects(xref):
                    if not is_headphone_size(rect.width, rect.height, min_size, max_size):
                        continue
                    if not matches_headphone_template(doc, xref, template_hash, threshold):
                        continue

                    track_number = find_track_number(page, rect)
                    markers.append(
                        {
                            "page_num": page_num,
                            "x_ratio": rect.x0 / page_width,
                            "y_ratio": rect.y0 / page_height,
                            "width_ratio": rect.width / page_width,
                            "height_ratio": rect.height / page_height,
                            "track_number": track_number,
                            "marker_type": "audio_trigger",
                        }
                    )

    return markers


def to_supabase_record(marker: dict[str, Any], unit_id: str) -> dict[str, Any]:
    return {
        "unit_id": unit_id,
        "page_num": marker["page_num"],
        "marker_type": "audio_trigger",
        "x_ratio": marker["x_ratio"],
        "y_ratio": marker["y_ratio"],
        "width_ratio": marker["width_ratio"],
        "height_ratio": marker["height_ratio"],
        "metadata": {
            "track_number": marker["track_number"],
            "audio_path": None,
            "confirmed": False,
        },
    }


def write_markers_to_supabase(markers: Iterable[dict[str, Any]], unit_id: str) -> None:
    if load_dotenv is None:
        raise MarkerExtractionError("缺少 python-dotenv，请先运行: pip install -r scripts/requirements.txt")
    if create_client is None:
        raise MarkerExtractionError("缺少 supabase，请先运行: pip install -r scripts/requirements.txt")

    load_dotenv(".env.local")
    supabase_url = os.getenv("NEXT_PUBLIC_SUPABASE_URL")
    supabase_key = os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY")

    if not supabase_url or not supabase_key:
        raise MarkerExtractionError(
            "缺少 Supabase 环境变量，请在 .env.local 中设置 NEXT_PUBLIC_SUPABASE_URL 和 NEXT_PUBLIC_SUPABASE_ANON_KEY"
        )

    records = [to_supabase_record(marker, unit_id) for marker in markers]
    if not records:
        print("没有可写入的音频触发点。")
        return

    client = create_client(supabase_url, supabase_key)
    response = client.table("page_markers").insert(records).execute()
    if getattr(response, "data", None) is None:
        raise MarkerExtractionError(f"Supabase 写入失败: {response}")


def format_marker_line(marker: dict[str, Any]) -> str:
    track_number = marker.get("track_number") or "未识别"
    return (
        f"页 {marker['page_num']}  轨道 {track_number}  "
        f"位置 (x={marker['x_ratio']:.3f}, y={marker['y_ratio']:.3f})  ✓"
    )


def print_candidates(candidates: list[ImageCandidate]) -> None:
    for candidate in candidates:
        rect = candidate.rect
        print(
            f"页 {candidate.page_num}  "
            f"位置 (x={rect.x0:.1f}, y={rect.y0:.1f})  "
            f"尺寸 {candidate.width:.1f}x{candidate.height:.1f}px  "
            f"文件 {candidate.file_path}"
        )
    print(f"共输出 {len(candidates)} 个候选图片。")


def print_markers(markers: list[dict[str, Any]], unit_id: str) -> None:
    for marker in markers:
        print(format_marker_line(marker))
    print(f"共识别 {len(markers)} 个音频触发点，写入 unit_id: {unit_id}")


def ensure_fitz() -> None:
    if fitz is None:
        raise MarkerExtractionError("缺少 pymupdf，请先运行: pip install -r scripts/requirements.txt")


def ensure_pillow() -> None:
    if Image is None:
        raise MarkerExtractionError("缺少 Pillow，请先运行: pip install -r scripts/requirements.txt")


def ensure_pdf_exists(pdf_path: Path) -> None:
    if not pdf_path.exists():
        raise MarkerExtractionError(f"PDF 文件不存在: {pdf_path}")
    if not pdf_path.is_file():
        raise MarkerExtractionError(f"PDF 路径不是文件: {pdf_path}")


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Extract EsLearn audio trigger markers from a native PDF.",
    )
    parser.add_argument("--pdf", required=True, type=Path, help="教材 PDF 文件路径")
    parser.add_argument("--detect", action="store_true", help="扫描前 5 页并输出小图片候选")
    parser.add_argument("--template", type=Path, help="已确认的耳机图标模板图片")
    parser.add_argument("--unit-id", help="写入 page_markers 使用的 Supabase unit_id")
    parser.add_argument("--dry-run", action="store_true", help="只打印结果，不写入数据库")
    parser.add_argument("--threshold", type=int, default=DEFAULT_THRESHOLD, help="感知哈希汉明距离阈值")
    parser.add_argument("--min-size", type=float, default=DEFAULT_MIN_SIZE, help="候选图片最小宽高")
    parser.add_argument("--max-size", type=float, default=DEFAULT_MAX_SIZE, help="候选图片最大宽高")
    parser.add_argument(
        "--candidates-dir",
        type=Path,
        default=Path("scripts/candidates"),
        help="探测模式输出候选图片目录",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    configure_utf8_output()
    parser = build_parser()
    args = parser.parse_args(argv)

    try:
        if args.detect:
            candidates = detect_candidates(
                args.pdf,
                args.candidates_dir,
                min_size=args.min_size,
                max_size=args.max_size,
            )
            print_candidates(candidates)
            return 0

        if args.template is None:
            parser.error("正式提取模式必须提供 --template")
        if not args.unit_id:
            parser.error("正式提取模式必须提供 --unit-id")

        markers = extract_headphone_markers(
            args.pdf,
            args.template,
            threshold=args.threshold,
            min_size=args.min_size,
            max_size=args.max_size,
        )

        print_markers(markers, args.unit_id)

        if args.dry_run:
            return 0

        write_markers_to_supabase(markers, args.unit_id)
        print("Supabase 写入完成。")
        return 0
    except MarkerExtractionError as error:
        print(f"错误: {error}", file=sys.stderr)
        return 1


def configure_utf8_output() -> None:
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8")


if __name__ == "__main__":
    raise SystemExit(main())
