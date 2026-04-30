import unittest
from pathlib import Path

from scripts.upload_textbook_s3 import (
    build_storage_key,
    parse_required_env,
)


class UploadTextbookS3Tests(unittest.TestCase):
    def test_builds_default_storage_key_from_file_name(self):
        key = build_storage_key(Path("local-assets/textbooks/Unidad 1.pdf"), None)

        self.assertEqual(key, "units/Unidad 1.pdf")

    def test_uses_explicit_storage_key(self):
        key = build_storage_key(Path("book.pdf"), "custom/book.pdf")

        self.assertEqual(key, "custom/book.pdf")

    def test_parse_required_env_reports_missing_keys(self):
        with self.assertRaisesRegex(ValueError, "SUPABASE_S3_ENDPOINT"):
            parse_required_env({})

    def test_parse_required_env_accepts_complete_config(self):
        config = parse_required_env(
            {
                "SUPABASE_S3_ENDPOINT": "https://example.storage.supabase.co/storage/v1/s3",
                "SUPABASE_S3_REGION": "ap-southeast-1",
                "SUPABASE_S3_ACCESS_KEY_ID": "access",
                "SUPABASE_S3_SECRET_ACCESS_KEY": "secret",
                "NEXT_PUBLIC_SUPABASE_URL": "https://example.supabase.co",
                "NEXT_PUBLIC_SUPABASE_ANON_KEY": "anon",
            }
        )

        self.assertEqual(config.bucket, "textbooks")
        self.assertEqual(config.region, "ap-southeast-1")


if __name__ == "__main__":
    unittest.main()
