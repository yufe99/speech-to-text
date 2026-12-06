# Speech to Text production release record

This file is updated by `.github/workflows/release.yml` after each production attempt. The workflow refuses to deploy when the selected quality report is missing, is not `PASS`, or identifies a target SHA other than the requested deployment SHA.

## Latest configured release target

| Field | Value |
| --- | --- |
| Target SHA | `08687e0da9ff22be9381dd0017acb7700f91db98` |
| Quality report path | `docs/shipsite/changes/speech-to-text/quality-review.md` |
| Quality result | PASS (required by the workflow; not asserted by this source file) |
| Production URL | `https://speechtotext.biz` |
| Post-release smoke result | Pending — written by the release workflow |

## Required recorded evidence

A completed release record contains the exact target SHA, quality report path, production URL, deployment URL, and post-release smoke result. The workflow also uploads the record and machine-readable smoke output as the `production-release-<target-sha>` CI artifact.

The smoke suite covers the live-dictation entry, audio import, clipboard copy, TXT/DOCX/SRT export, the sitemap and robots configuration, shared resources, major internal links, HTTP responses, and unexpected network requests.
