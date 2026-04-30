# EsLearn Offline Scripts

## Install

```bash
pip install -r scripts/requirements.txt
```

## 1. Extract PDF audio markers

Detect small image candidates from the first 5 pages:

```bash
python scripts/extract_markers.py --pdf ./textbook.pdf --detect
```

Pick the headphone icon from `scripts/candidates/`, then dry-run extraction:

```bash
python scripts/extract_markers.py \
  --pdf ./textbook.pdf \
  --template ./scripts/candidates/headphone.png \
  --unit-id your-unit-id \
  --dry-run
```

Write markers to Supabase after checking the result:

```bash
python scripts/extract_markers.py \
  --pdf ./textbook.pdf \
  --template ./scripts/candidates/headphone.png \
  --unit-id your-unit-id
```

If markers are missing, increase `--threshold`, for example `--threshold 14`.
If too many icons are matched, lower the threshold.

## 2. Link audio files to markers

Before uploading, name audio files so each filename contains the track number:

- Single track: `track_07.mp3`, `pista_07.mp3`, `07.mp3`
- Range track: `track_07-08.mp3`, `07-08.mp3`

The script extracts the number or range from the filename and compares it with
`page_markers.metadata.track_number`. Zero padding is tolerated, so marker `7`
can match file `track_07.mp3`.

Dry-run matching:

```bash
python scripts/link_audio.py \
  --audio-dir ./audio \
  --unit-id your-unit-id \
  --dry-run
```

Upload matched audio files to Supabase Storage and update
`page_markers.metadata.audio_path`:

```bash
python scripts/link_audio.py \
  --audio-dir ./audio \
  --unit-id your-unit-id
```

By default, files are uploaded to the `audio` bucket under
`<unit-id>/<relative-audio-path>`. Use `--bucket another-bucket` if needed.

## 3. Upload a large textbook PDF with S3 multipart

Fill in `.env.s3` with the Supabase S3 credentials from Storage > S3
Configuration. Keep this file private.

Upload a PDF and create a `units` record:

```bash
python scripts/upload_textbook_s3.py \
  --pdf ./local-assets/textbooks/unidad-1.pdf \
  --title "Unidad 1" \
  --subtitle "Hola, que tal?" \
  --total-pages 24
```

Update an existing unit instead:

```bash
python scripts/upload_textbook_s3.py \
  --pdf ./local-assets/textbooks/unidad-1.pdf \
  --title "Unidad 1" \
  --unit-id existing-unit-id
```

The default Storage object key is `units/<pdf filename>`. Override it with
`--object-key custom/path.pdf` if needed.

## Environment

Create `.env.local` in the project root before writing to Supabase:

```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```
