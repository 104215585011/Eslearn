import unittest

from scripts.extract_markers import (
    format_marker_line,
    hamming_distance,
    is_headphone_size,
    normalize_track_number,
    to_supabase_record,
)


class ExtractMarkerHelperTests(unittest.TestCase):
    def test_normalizes_track_number_as_string(self):
        self.assertEqual(normalize_track_number("Track 7"), "7")
        self.assertEqual(normalize_track_number("Audio 07-08."), "07-08")
        self.assertIsNone(normalize_track_number("Unidad uno"))

    def test_filters_candidate_icon_size(self):
        self.assertTrue(is_headphone_size(20, 30))
        self.assertTrue(is_headphone_size(50, 15))
        self.assertFalse(is_headphone_size(14, 30))
        self.assertFalse(is_headphone_size(51, 20))

    def test_hamming_distance_counts_different_bits(self):
        self.assertEqual(hamming_distance(0b1010, 0b1001), 2)
        self.assertEqual(hamming_distance(0, 0), 0)

    def test_builds_supabase_record_with_metadata(self):
        marker = {
            "page_num": 3,
            "x_ratio": 0.062,
            "y_ratio": 0.187,
            "width_ratio": 0.025,
            "height_ratio": 0.03,
            "track_number": "07-08",
            "marker_type": "audio_trigger",
        }

        record = to_supabase_record(marker, "unit-123")

        self.assertEqual(record["unit_id"], "unit-123")
        self.assertEqual(record["page_num"], 3)
        self.assertEqual(record["marker_type"], "audio_trigger")
        self.assertEqual(record["metadata"]["track_number"], "07-08")
        self.assertIsNone(record["metadata"]["audio_path"])
        self.assertFalse(record["metadata"]["confirmed"])

    def test_formats_dry_run_line(self):
        marker = {
            "page_num": 3,
            "x_ratio": 0.0624,
            "y_ratio": 0.1874,
            "track_number": "07-08",
        }

        self.assertEqual(
            format_marker_line(marker),
            "页 3  轨道 07-08  位置 (x=0.062, y=0.187)  ✓",
        )


if __name__ == "__main__":
    unittest.main()
