from __future__ import annotations

import argparse
import base64
import mimetypes
import os
import sys
from pathlib import Path

import requests
from dotenv import load_dotenv

from upload_textbook_s3 import (
    DEFAULT_BUCKET,
    build_storage_key,
    load_config,
    upsert_unit,
)

CHUNK_SIZE = 6 * 1024 * 1024
TUS_VERSION = "1.0.0"


class TusUploadError(RuntimeError):
    pass


def resumable_endpoint() -> str:
    endpoint = os.getenv("SUPABASE_TUS_ENDPOINT")
    if endpoint:
        return endpoint

    s3_endpoint = os.getenv("SUPABASE_S3_ENDPOINT")
    if s3_endpoint and s3_endpoint.endswith("/storage/v1/s3"):
        return s3_endpoint[: -len("/storage/v1/s3")] + "/storage/v1/upload/resumable"

    supabase_url = os.getenv("NEXT_PUBLIC_SUPABASE_URL")
    if not supabase_url:
        raise TusUploadError("Missing SUPABASE_TUS_ENDPOINT or NEXT_PUBLIC_SUPABASE_URL")
    return supabase_url.replace(".supabase.co", ".storage.supabase.co").rstrip("/") + "/storage/v1/upload/resumable"


def encode_metadata(metadata: dict[str, str]) -> str:
    parts = []
    for key, value in metadata.items():
        encoded = base64.b64encode(value.encode("utf-8")).decode("ascii")
        parts.append(f"{key} {encoded}")
    return ",".join(parts)


def create_upload_url(
    endpoint: str,
    token: str,
    bucket: str,
    object_key: str,
    pdf_path: Path,
) -> str:
    content_type = mimetypes.guess_type(pdf_path.name)[0] or "application/pdf"
    headers = {
        "Tus-Resumable": TUS_VERSION,
        "Upload-Length": str(pdf_path.stat().st_size),
        "Upload-Metadata": encode_metadata(
            {
                "bucketName": bucket,
                "objectName": object_key,
                "contentType": content_type,
                "cacheControl": "3600",
            }
        ),
        "Authorization": f"Bearer {token}",
        "apikey": token,
        "x-upsert": "true",
    }
    response = requests.post(endpoint, headers=headers, timeout=60)
    if response.status_code not in (200, 201):
        raise TusUploadError(f"Failed to create TUS upload: {response.status_code} {response.text}")
    location = response.headers.get("Location")
    if not location:
        raise TusUploadError("TUS upload creation did not return Location header")
    return location


def get_upload_offset(upload_url: str, token: str) -> int:
    response = requests.head(
        upload_url,
        headers={
            "Tus-Resumable": TUS_VERSION,
            "Authorization": f"Bearer {token}",
            "apikey": token,
        },
        timeout=60,
    )
    if response.status_code not in (200, 204):
        raise TusUploadError(f"Failed to read upload offset: {response.status_code} {response.text}")
    return int(response.headers.get("Upload-Offset", "0"))


def upload_tus(pdf_path: Path, upload_url: str, token: str) -> None:
    total = pdf_path.stat().st_size
    offset = get_upload_offset(upload_url, token)

    with pdf_path.open("rb") as file:
        file.seek(offset)
        while offset < total:
            chunk = file.read(CHUNK_SIZE)
            response = requests.patch(
                upload_url,
                data=chunk,
                headers={
                    "Tus-Resumable": TUS_VERSION,
                    "Upload-Offset": str(offset),
                    "Content-Type": "application/offset+octet-stream",
                    "Authorization": f"Bearer {token}",
                    "apikey": token,
                },
                timeout=180,
            )
            if response.status_code != 204:
                raise TusUploadError(f"Upload chunk failed: {response.status_code} {response.text}")
            offset = int(response.headers.get("Upload-Offset", str(offset + len(chunk))))
            print(f"\rUploading: {(offset / total) * 100:6.2f}%", end="")
    print()


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Upload textbook PDF with Supabase TUS resumable upload.")
    parser.add_argument("--pdf", required=True, type=Path)
    parser.add_argument("--title", required=True)
    parser.add_argument("--subtitle")
    parser.add_argument("--unit-id")
    parser.add_argument("--total-pages", type=int)
    parser.add_argument("--object-key")
    parser.add_argument("--env-file", type=Path, default=Path(".env.s3"))
    return parser


def main() -> int:
    args = build_parser().parse_args()
    try:
        if not args.pdf.exists() or not args.pdf.is_file():
            raise TusUploadError(f"PDF file does not exist: {args.pdf}")

        load_dotenv(args.env_file, override=True)
        config = load_config(args.env_file)
        bucket = os.getenv("SUPABASE_TEXTBOOK_BUCKET") or DEFAULT_BUCKET
        token = config.supabase_key
        object_key = build_storage_key(args.pdf, args.object_key)
        resume_file = Path(f"{args.pdf}.tus-url")

        if resume_file.exists():
            upload_url = resume_file.read_text(encoding="utf-8").strip()
            print("Resuming previous TUS upload.")
        else:
            upload_url = create_upload_url(resumable_endpoint(), token, bucket, object_key, args.pdf)
            resume_file.write_text(upload_url, encoding="utf-8")

        print(f"Bucket: {bucket}")
        print(f"Object: {object_key}")
        upload_tus(args.pdf, upload_url, token)
        resume_file.unlink(missing_ok=True)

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
    except TusUploadError as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
