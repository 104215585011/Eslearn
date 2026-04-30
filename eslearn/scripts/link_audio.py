from __future__ import annotations

import argparse
import mimetypes
import os
import re
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Iterable

try:
    from dotenv import load_dotenv
except ImportError:  # pragma: no cover
    load_dotenv = None

try:
    from supabase import create_client
except ImportError:  # pragma: no cover
    create_client = None

AUDIO_EXTENSIONS = {".mp3", ".m4a", ".wav", ".ogg", ".aac"}
TRACK_RE = re.compile(r"(\d+)(?:\s*-\s*(\d+))?")
DEFAULT_BUCKET = "audio"


@dataclass(frozen=True)
class MatchSummary:
    track_number: str
    audio_path: str | None
    matched_count: int


class LinkAudioError(RuntimeError):
    pass


def extract_track_key(file_name: str) -> str | None:
    stem = Path(file_name).stem
    match = TRACK_RE.search(stem)
    if not match:
        return None
    start = match.group(1)
    end = match.group(2)
    if end:
        return f"{start}-{end}"
    return start


def normalized_track_values(track_number: str | None) -> set[int]:
    if not track_number:
        return set()
    match = TRACK_RE.search(track_number)
    if not match:
        return set()
    start = int(match.group(1))
    end = match.group(2)
    if end:
        return {start, int(end)}
    return {start}


def tracks_match(marker_track: str | None, audio_track: str | None) -> bool:
    return track_match_score(marker_track, audio_track) is not None


def track_match_score(marker_track: str | None, audio_track: str | None) -> int | None:
    marker_values = normalized_track_values(marker_track)
    audio_values = normalized_track_values(audio_track)
    if not marker_values or not audio_values:
        return None
    if marker_values == audio_values:
        return 0
    if not marker_values.isdisjoint(audio_values):
        return 1
    return None


def marker_track_number(marker: dict[str, Any]) -> str | None:
    metadata = marker.get("metadata")
    if not isinstance(metadata, dict):
        return None
    track_number = metadata.get("track_number")
    if track_number is None:
        return None
    return str(track_number)


def match_audio_to_markers(
    audio_files: list[str],
    markers: list[dict[str, Any]],
) -> list[tuple[str, str]]:
    audio_tracks = [
        (audio_file, extract_track_key(audio_file))
        for audio_file in sorted(audio_files, key=lambda value: Path(value).name.lower())
    ]
    matches: list[tuple[str, str]] = []

    for marker in markers:
        marker_id = str(marker["id"])
        marker_track = marker_track_number(marker)
        best_match: tuple[int, str] | None = None
        for audio_file, audio_track in audio_tracks:
            score = track_match_score(marker_track, audio_track)
            if score is None:
                continue
            if best_match is None or score < best_match[0]:
                best_match = (score, audio_file)
            if score == 0:
                break
        if best_match is not None:
            matches.append((marker_id, best_match[1]))

    return matches


def build_match_summary(
    markers: list[dict[str, Any]],
    matches: list[tuple[str, str]],
) -> list[MatchSummary]:
    audio_by_marker_id = dict(matches)
    order: list[str] = []
    grouped: dict[str, list[str]] = {}

    for marker in markers:
        track_number = marker_track_number(marker) or "unknown"
        if track_number not in grouped:
            order.append(track_number)
            grouped[track_number] = []
        grouped[track_number].append(str(marker["id"]))

    summary: list[MatchSummary] = []
    for track_number in order:
        marker_ids = grouped[track_number]
        matched_paths = [
            audio_by_marker_id[marker_id]
            for marker_id in marker_ids
            if marker_id in audio_by_marker_id
        ]
        audio_path = matched_paths[0] if matched_paths else None
        matched_count = len(matched_paths)
        summary.append(MatchSummary(track_number, audio_path, matched_count))

    return summary


def collect_audio_files(audio_dir: Path) -> list[Path]:
    if not audio_dir.exists():
        raise LinkAudioError(f"Audio directory does not exist: {audio_dir}")
    if not audio_dir.is_dir():
        raise LinkAudioError(f"Audio path is not a directory: {audio_dir}")
    return [
        path
        for path in sorted(audio_dir.rglob("*"))
        if path.is_file() and path.suffix.lower() in AUDIO_EXTENSIONS
    ]


def load_supabase_client() -> Any:
    if load_dotenv is None:
        raise LinkAudioError("Missing python-dotenv. Run: pip install -r scripts/requirements.txt")
    if create_client is None:
        raise LinkAudioError("Missing supabase. Run: pip install -r scripts/requirements.txt")

    load_dotenv(".env.local")
    supabase_url = os.getenv("NEXT_PUBLIC_SUPABASE_URL")
    supabase_key = os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY")

    if not supabase_url or not supabase_key:
        raise LinkAudioError(
            "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local"
        )

    return create_client(supabase_url, supabase_key)


def fetch_audio_markers(client: Any, unit_id: str) -> list[dict[str, Any]]:
    response = (
        client.table("page_markers")
        .select("id,metadata")
        .eq("unit_id", unit_id)
        .eq("marker_type", "audio_trigger")
        .execute()
    )
    data = getattr(response, "data", None)
    if data is None:
        raise LinkAudioError(f"Failed to fetch page_markers: {response}")
    return list(data)


def upload_audio_files(
    client: Any,
    audio_paths: Iterable[Path],
    audio_dir: Path,
    unit_id: str,
    bucket: str,
) -> dict[str, str]:
    uploaded: dict[str, str] = {}

    for audio_path in audio_paths:
        storage_path = build_storage_path(audio_path, audio_dir, unit_id)
        content_type = mimetypes.guess_type(audio_path.name)[0] or "audio/mpeg"
        with audio_path.open("rb") as audio_file:
            client.storage.from_(bucket).upload(
                storage_path,
                audio_file,
                {"content-type": content_type, "upsert": "true"},
            )
        uploaded[str(audio_path)] = get_public_audio_url(client, bucket, storage_path)

    return uploaded


def get_public_audio_url(client: Any, bucket: str, storage_path: str) -> str:
    public_url = client.storage.from_(bucket).get_public_url(storage_path)
    if isinstance(public_url, str):
        return public_url
    if isinstance(public_url, dict) and "publicUrl" in public_url:
        return str(public_url["publicUrl"])
    return str(public_url)


def build_storage_path(audio_path: Path, audio_dir: Path, unit_id: str) -> str:
    relative_path = audio_path.relative_to(audio_dir)
    return f"{unit_id}/{relative_path.as_posix()}"


def update_marker_audio_paths(
    client: Any,
    markers: list[dict[str, Any]],
    matches: list[tuple[str, str]],
    uploaded_paths: dict[str, str],
) -> None:
    marker_by_id = {str(marker["id"]): marker for marker in markers}
    for marker_id, local_audio_path in matches:
        marker = marker_by_id[marker_id]
        metadata = marker.get("metadata")
        next_metadata = dict(metadata) if isinstance(metadata, dict) else {}
        next_metadata["audio_path"] = uploaded_paths[local_audio_path]
        response = (
            client.table("page_markers")
            .update({"metadata": next_metadata})
            .eq("id", marker_id)
            .execute()
        )
        if getattr(response, "data", None) is None:
            raise LinkAudioError(f"Failed to update marker {marker_id}: {response}")


def print_summary(summary: list[MatchSummary], total_markers: int) -> None:
    matched_markers = sum(item.matched_count for item in summary)
    for item in summary:
        if item.audio_path:
            file_name = Path(item.audio_path).name
            print(
                f"Track {item.track_number:<6} -> {file_name:<20} "
                f"OK ({item.matched_count} marker{'s' if item.matched_count != 1 else ''})"
            )
        else:
            print(f"Track {item.track_number:<6} -> no matching file      X")

    rate = int((matched_markers / total_markers) * 100) if total_markers else 0
    unmatched = total_markers - matched_markers
    print("---")
    print(f"Match rate: {matched_markers}/{total_markers} ({rate}%), unmatched {unmatched}")


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Link local audio files to EsLearn page markers.")
    parser.add_argument("--audio-dir", required=True, type=Path, help="Local audio directory")
    parser.add_argument("--unit-id", required=True, help="Supabase unit_id")
    parser.add_argument("--dry-run", action="store_true", help="Print matches without uploading or updating")
    parser.add_argument("--bucket", default=DEFAULT_BUCKET, help="Supabase Storage bucket name")
    return parser


def configure_utf8_output() -> None:
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8")


def main(argv: list[str] | None = None) -> int:
    configure_utf8_output()
    parser = build_parser()
    args = parser.parse_args(argv)

    try:
        audio_paths = collect_audio_files(args.audio_dir)
        client = load_supabase_client()
        markers = fetch_audio_markers(client, args.unit_id)
        matches = match_audio_to_markers([str(path) for path in audio_paths], markers)
        print_summary(build_match_summary(markers, matches), len(markers))

        if args.dry_run:
            return 0

        matched_audio_paths = {Path(audio_path) for _, audio_path in matches}
        uploaded_paths = upload_audio_files(
            client,
            matched_audio_paths,
            args.audio_dir,
            args.unit_id,
            args.bucket,
        )
        update_marker_audio_paths(client, markers, matches, uploaded_paths)
        print("Audio upload and marker updates complete.")
        return 0
    except LinkAudioError as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
