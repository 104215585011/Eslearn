from __future__ import annotations

import argparse
import mimetypes
import os
import sys
import json
from dataclasses import dataclass
from pathlib import Path
from typing import Mapping
from urllib import request
from urllib.error import HTTPError

try:
    import boto3
    from boto3.s3.transfer import TransferConfig
except ImportError:  # pragma: no cover
    boto3 = None
    TransferConfig = None

try:
    from dotenv import load_dotenv
except ImportError:  # pragma: no cover
    load_dotenv = None

DEFAULT_BUCKET = "textbooks"
DEFAULT_PREFIX = "units"
MULTIPART_THRESHOLD = 5 * 1024 * 1024
MULTIPART_CHUNKSIZE = 5 * 1024 * 1024


@dataclass(frozen=True)
class S3UploadConfig:
    endpoint: str
    region: str
    access_key_id: str
    secret_access_key: str
    supabase_url: str
    supabase_key: str
    bucket: str


class UploadTextbookError(RuntimeError):
    pass


def parse_required_env(env: Mapping[str, str | None]) -> S3UploadConfig:
    required = [
        "SUPABASE_S3_ENDPOINT",
        "SUPABASE_S3_REGION",
        "SUPABASE_S3_ACCESS_KEY_ID",
        "SUPABASE_S3_SECRET_ACCESS_KEY",
        "NEXT_PUBLIC_SUPABASE_URL",
        "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    ]
    missing = [key for key in required if not env.get(key)]
    if missing:
        raise ValueError(f"Missing required env keys: {', '.join(missing)}")

    return S3UploadConfig(
        endpoint=str(env["SUPABASE_S3_ENDPOINT"]),
        region=str(env["SUPABASE_S3_REGION"]),
        access_key_id=str(env["SUPABASE_S3_ACCESS_KEY_ID"]),
        secret_access_key=str(env["SUPABASE_S3_SECRET_ACCESS_KEY"]),
        supabase_url=str(env["NEXT_PUBLIC_SUPABASE_URL"]),
        supabase_key=str(env["NEXT_PUBLIC_SUPABASE_ANON_KEY"]),
        bucket=str(env.get("SUPABASE_TEXTBOOK_BUCKET") or DEFAULT_BUCKET),
    )


def build_storage_key(pdf_path: Path, object_key: str | None) -> str:
    if object_key:
        return object_key.replace("\\", "/").lstrip("/")
    return f"{DEFAULT_PREFIX}/{pdf_path.name}"


def load_config(env_file: Path) -> S3UploadConfig:
    if load_dotenv is None:
        raise UploadTextbookError("Missing python-dotenv. Run: pip install -r scripts/requirements.txt")
    if not env_file.exists():
        raise UploadTextbookError(f"Env file does not exist: {env_file}")
    load_dotenv(env_file, override=True)
    try:
        return parse_required_env(os.environ)
    except ValueError as error:
        raise UploadTextbookError(str(error)) from error


def ensure_dependencies() -> None:
    if boto3 is None or TransferConfig is None:
        raise UploadTextbookError("Missing boto3. Run: pip install -r scripts/requirements.txt")


def upload_pdf(config: S3UploadConfig, pdf_path: Path, object_key: str) -> None:
    content_type = mimetypes.guess_type(pdf_path.name)[0] or "application/pdf"
    s3_client = boto3.client(
        "s3",
        endpoint_url=config.endpoint,
        region_name=config.region,
        aws_access_key_id=config.access_key_id,
        aws_secret_access_key=config.secret_access_key,
        config=boto3.session.Config(
            connect_timeout=30,
            read_timeout=120,
            retries={"max_attempts": 10, "mode": "standard"},
            s3={"addressing_style": "path"},
        ),
    )
    transfer_config = TransferConfig(
        multipart_threshold=MULTIPART_THRESHOLD,
        multipart_chunksize=MULTIPART_CHUNKSIZE,
        max_concurrency=1,
        use_threads=True,
    )

    try:
        s3_client.upload_file(
            str(pdf_path),
            config.bucket,
            object_key,
            ExtraArgs={"ContentType": content_type},
            Config=transfer_config,
            Callback=ProgressPrinter(pdf_path.stat().st_size),
        )
    except Exception as error:
        raise UploadTextbookError(f"S3 upload failed: {error}") from error
    print()


def upsert_unit(
    config: S3UploadConfig,
    title: str,
    subtitle: str | None,
    pdf_path: str,
    total_pages: int | None,
    unit_id: str | None,
) -> str:
    payload = {
        "title": title,
        "subtitle": subtitle,
        "pdf_path": pdf_path,
        "total_pages": total_pages,
    }
    if unit_id:
        payload["id"] = unit_id

    data = postgrest_upsert(config, "units", payload, "id")
    return str(data[0]["id"])


def postgrest_upsert(
    config: S3UploadConfig,
    table: str,
    payload: dict[str, object],
    on_conflict: str,
) -> list[dict[str, object]]:
    url = f"{config.supabase_url.rstrip('/')}/rest/v1/{table}?on_conflict={on_conflict}"
    body = json.dumps(payload).encode("utf-8")
    req = request.Request(
        url,
        data=body,
        method="POST",
        headers={
            "apikey": config.supabase_key,
            "Authorization": f"Bearer {config.supabase_key}",
            "Content-Type": "application/json",
            "Prefer": "resolution=merge-duplicates,return=representation",
        },
    )

    try:
        with request.urlopen(req, timeout=30) as response:
            response_body = response.read().decode("utf-8")
    except HTTPError as error:
        detail = error.read().decode("utf-8", errors="replace")
        raise UploadTextbookError(f"Failed to upsert {table}: {error.code} {detail}") from error

    data = json.loads(response_body)
    if not isinstance(data, list) or not data:
        raise UploadTextbookError(f"Failed to upsert {table}: empty response")
    return data


class ProgressPrinter:
    def __init__(self, total_bytes: int) -> None:
        self.total_bytes = total_bytes
        self.seen_bytes = 0

    def __call__(self, bytes_amount: int) -> None:
        self.seen_bytes += bytes_amount
        percent = (self.seen_bytes / self.total_bytes) * 100 if self.total_bytes else 100
        print(f"\rUploading: {percent:6.2f}%", end="")


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Upload a textbook PDF to Supabase Storage via S3 multipart upload.")
    parser.add_argument("--pdf", required=True, type=Path, help="Local textbook PDF path")
    parser.add_argument("--title", required=True, help="Unit title, for example: Unidad 1")
    parser.add_argument("--subtitle", help="Optional unit subtitle")
    parser.add_argument("--unit-id", help="Existing unit id to update")
    parser.add_argument("--total-pages", type=int, help="Optional total page count")
    parser.add_argument("--object-key", help="Storage object key, default: units/<pdf filename>")
    parser.add_argument("--env-file", type=Path, default=Path(".env.s3"), help="S3 env file path")
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)

    try:
        ensure_dependencies()
        if not args.pdf.exists() or not args.pdf.is_file():
            raise UploadTextbookError(f"PDF file does not exist: {args.pdf}")

        config = load_config(args.env_file)
        object_key = build_storage_key(args.pdf, args.object_key)

        print(f"Bucket: {config.bucket}")
        print(f"Object: {object_key}")
        upload_pdf(config, args.pdf, object_key)

        unit_id = upsert_unit(
            config=config,
            title=args.title,
            subtitle=args.subtitle,
            pdf_path=object_key,
            total_pages=args.total_pages,
            unit_id=args.unit_id,
        )
        print(f"Unit saved: {unit_id}")
        print(f"pdf_path: {object_key}")
        return 0
    except UploadTextbookError as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
