import unittest

from scripts.link_audio import (
    build_match_summary,
    extract_track_key,
    match_audio_to_markers,
    normalized_track_values,
)


class LinkAudioTests(unittest.TestCase):
    def test_extracts_track_key_from_filenames(self):
        self.assertEqual(extract_track_key("track_07.mp3"), "07")
        self.assertEqual(extract_track_key("pista_10.mp3"), "10")
        self.assertEqual(extract_track_key("07-08.mp3"), "07-08")
        self.assertIsNone(extract_track_key("intro.mp3"))

    def test_normalizes_single_and_range_tracks(self):
        self.assertEqual(normalized_track_values("7"), {7})
        self.assertEqual(normalized_track_values("07"), {7})
        self.assertEqual(normalized_track_values("07-08"), {7, 8})

    def test_matches_exact_zero_padded_and_range_tracks(self):
        audio_files = [
            "audio/track_07-08.mp3",
            "audio/pista_10.mp3",
            "audio/15.mp3",
        ]
        markers = [
            {"id": "m1", "metadata": {"track_number": "07-08"}},
            {"id": "m2", "metadata": {"track_number": "7"}},
            {"id": "m3", "metadata": {"track_number": "08"}},
            {"id": "m4", "metadata": {"track_number": "10"}},
            {"id": "m5", "metadata": {"track_number": "12"}},
        ]

        matches = match_audio_to_markers(audio_files, markers)

        self.assertEqual(
            matches,
            [
                ("m1", "audio/track_07-08.mp3"),
                ("m2", "audio/track_07-08.mp3"),
                ("m3", "audio/track_07-08.mp3"),
                ("m4", "audio/pista_10.mp3"),
            ],
        )

    def test_prefers_exact_single_track_over_range_file(self):
        audio_files = [
            "audio/track_07-08.mp3",
            "audio/07.mp3",
        ]
        markers = [
            {"id": "m1", "metadata": {"track_number": "7"}},
            {"id": "m2", "metadata": {"track_number": "07-08"}},
        ]

        matches = match_audio_to_markers(audio_files, markers)

        self.assertEqual(
            matches,
            [
                ("m1", "audio/07.mp3"),
                ("m2", "audio/track_07-08.mp3"),
            ],
        )

    def test_builds_summary_by_marker_track(self):
        markers = [
            {"id": "m1", "metadata": {"track_number": "07-08"}},
            {"id": "m2", "metadata": {"track_number": "07-08"}},
            {"id": "m3", "metadata": {"track_number": "10"}},
            {"id": "m4", "metadata": {"track_number": "15"}},
        ]
        matches = [
            ("m1", "audio/track_07-08.mp3"),
            ("m2", "audio/track_07-08.mp3"),
            ("m3", "audio/pista_10.mp3"),
        ]

        summary = build_match_summary(markers, matches)

        self.assertEqual(summary[0].track_number, "07-08")
        self.assertEqual(summary[0].audio_path, "audio/track_07-08.mp3")
        self.assertEqual(summary[0].matched_count, 2)
        self.assertEqual(summary[-1].track_number, "15")
        self.assertIsNone(summary[-1].audio_path)


if __name__ == "__main__":
    unittest.main()
