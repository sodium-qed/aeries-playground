# Scheduled prereleases

## December 27 zero-point extra-credit prerelease

| Publication | Pacific execution window | UTC execution window |
| --- | --- | --- |
| v3.2.1 documentation | Wednesday, December 23, 2026, 7–8 p.m. PST | December 24, 03:00–04:00 UTC |
| v3.2.1 public GitHub prerelease | Sunday, December 27, 2026, 7–8 p.m. PST | December 28, 03:00–04:00 UTC |

The v3.2.1 documentation is published on December 23; its code remains scheduled for December 27. This follows the December 20 release. The separate ChatGPT tasks use flexible evening windows in **America/Los_Angeles**. The update fixes neutral 0/0 assignments and earned-only extra credit in Grade Lab, targets, ranges and the offline viewer. It preserves the stable Latest release. [v3.2.1 notes](RELEASE-3.2.1.md)

## December 20 offline gradebook prerelease

| Publication | Pacific time | UTC |
| --- | --- | --- |
| Offline score backup documentation | Wednesday, December 16, 2026, 11:59 p.m. PST | December 17, 07:59 UTC |
| v3.2.0 public GitHub prerelease | Sunday, December 20, 2026, 11:59 p.m. PST | December 21, 07:59 UTC |

The earlier documentation was published in [commit 9640e74](https://github.com/sodium-qed/aeries-playground/commit/9640e74b051e7adf3e3246e6462c28ede444f920). GitHub published the [v3.2.0 prerelease](https://github.com/sodium-qed/aeries-playground/releases/tag/v3.2.0) on December 21, 2026 at 12:08:38 a.m. PST (08:08:38 UTC). The planned times above remain as schedule history. The prerelease includes the backup-enabled userscript and a standalone offline viewer. [v3.2.0 notes](RELEASE-3.2.0.md) · [Offline backup guide](OFFLINE-SCORES.md)

## December 13 category totals prerelease

**v3.1.5** is planned for **Sunday, December 13, 2026 at 11:59 p.m. PST** (Monday, December 14 at 07:59 UTC). This prerelease builds on v3.1.4 and adds [unlisted category points](CALCULATIONS.md#unlisted-category-points-in-the-v315-candidate) to Grade Lab. The stable channel continues to serve v3.0.0. [Prerelease notes](RELEASE-3.1.5.md)

## December 6 maintenance prerelease

GitHub published the [v3.1.4 prerelease](https://github.com/sodium-qed/aeries-playground/releases/tag/v3.1.4) on December 7, 2026 at 12:00 AM PST. It includes the Grade Lab features from v3.1.3 and the release-workflow correction from [PR #6](https://github.com/sodium-qed/aeries-playground/pull/6). [Download the userscript](https://github.com/sodium-qed/aeries-playground/releases/download/v3.1.4/aeries-playground.user.js) or read the [release notes](RELEASE-3.1.4.md).

The tag points to `2f88e476a44740602569c6d404d3b2ac62f3ab32`. The downloaded userscript matched the candidate byte for byte (394,602 bytes, SHA-256 `dec2eb79413a8024ca42f320c158141d626984025190a13e15cc958f61bc74dd`). GitHub continued to serve v3.0.0 as the stable Latest release. [Publication workflow](https://github.com/sodium-qed/aeries-playground/actions/runs/47776281159)

## November prereleases

The Developer/public integration and its bonus-band follow-up are **prereleases**. Publishing either version must leave **v3.0.0** as the stable **Latest** release. This policy supersedes earlier preparation text describing 3.1.0 or 3.1.1 as a future stable release or Latest promotion; the 3.0.0 audit and publication records remain historical evidence for that stable artifact.

## Dates and scope

| Version | Scope | Earliest execution | UTC equivalent | Candidate |
| --- | --- | --- | --- | --- |
| **v3.1.0 prerelease** | Developer/public integration: assignment multipliers, native forecasts, validated precision recovery, and bounded rounding estimates | **Sunday, November 1, 2026, 11:59 p.m. PST** | **2026-11-02T07:59:00Z** | [PR #10](https://github.com/sodium-qed/aeries-playground/pull/10) |
| **v3.1.1 prerelease** | Separate configurable purple **5 · bonus band** for grades above the configured percentage or average cutoff | **Sunday, November 8, 2026, 11:59 p.m. PST** | **2026-11-09T07:59:00Z** | [PR #12](https://github.com/sodium-qed/aeries-playground/pull/12) |

Both dates use **America/Los_Angeles**. Daylight saving time ends earlier on November 1, so both scheduled times are Pacific Standard Time (UTC−08:00). The time starts execution; checks, merge processing, and asset verification can finish later. A failed check or changed candidate blocks the run rather than authorizing a substitute or an early publication.

Both prereleases are published. The [3.1.0 merge result](MERGE-RESULT.md) records the first release. GitHub published [v3.1.1](https://github.com/sodium-qed/aeries-playground/releases/tag/v3.1.1) on November 9, 2026 at 12:56:39 a.m. PST (2026-11-09T08:56:39Z). Its tag points to [merge commit ad676a3](https://github.com/sodium-qed/aeries-playground/commit/ad676a3673a714b716e078e8e0b7edc07ce502ce), whose second parent is the approved PR #12 head `8fad3af92e680e67d6872f52dc998cbfde14d7fc`. The [release workflow](https://github.com/sodium-qed/aeries-playground/actions/runs/42589547347) verified the [attached userscript](https://github.com/sodium-qed/aeries-playground/releases/download/v3.1.1/aeries-playground.user.js), **383784 bytes**, SHA-256 `3920c6c72f6b0d4ddfac82dad5d6f3bb560510cfe1d1ed193d43e3bb28136c4b`.

## Execution

The authoritative publisher is [publish-scheduled-prereleases.py](../scripts/publish-scheduled-prereleases.py), used by the [scheduled prerelease workflow](../.github/workflows/scheduled-prereleases.yml). The legacy [release workflow](../.github/workflows/release.yml) must remain disabled: the frozen candidates contain its older stable-publication code, which must not publish either scheduled version.

- **November 1:** The [scheduled merge workflow](../.github/workflows/scheduled-merge.yml) merges the approved PR #10 and invokes the prerelease publisher directly at the exact merge commit.
- **November 8:** The existing two-occurrence ChatGPT task merges the approved PR #12 at its second scheduled occurrence. The resulting userscript-source push starts the scheduled prerelease workflow, which publishes the exact triggering merge commit.

The accidental early `v3.1.0-preview.1` and `v3.1.1-preview.1` releases were withdrawn to drafts and must never be republished. The authorized scheduled tags are separately **`v3.1.0`** and **`v3.1.1`**; neither schedule authorizes reusing or publishing a withdrawn preview record.

## Downloads and verification

Use the [stable Latest release](https://github.com/sodium-qed/aeries-playground/releases/latest) for **v3.0.0**. For the purple bonus band, download the verified v3.1.1 asset linked above. The moving `main` source can contain prerelease code and is not a stable-release shortcut. Keep only one installation enabled and follow the [upgrade guidance](MERGE-PLAN.md#upgrade-from-either-edition).

At each scheduled publication, verify the approved candidate and resulting merge commit, the exact tag target, and the attached userscript's bytes, size, and SHA-256. The resulting release must be public with `draft: false`, **`prerelease: true`**, and **`make_latest: false`**; independently confirm that the stable Latest endpoint still selects **v3.0.0**. Do not move historical tags, replace conflicting assets, or promote either prerelease to Latest.

Completion documentation must identify the published version as a prerelease, link its verified artifact and merge evidence, and retain the v3.0.0 stable download. A merge with failed publication or verification is a partial outcome. Keep the [integration runbook](MERGE-PLAN.md) and tracking issue aligned with that outcome; a scheduled date alone is not evidence of success.
