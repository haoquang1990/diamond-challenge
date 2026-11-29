# Story 090: 3S là "Bán hàng, chăm sóc, bảo trợ"

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: Config/Data
> **Estimate**: XS
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-11-29

## Context

**GDD**: `design/lessons/outline.md` (bài 32 `three-s`, bài 46 `what-to-learn`)
**Requirement**: Phản hồi 2026-11-29: đáp án chuẩn của "3S là gì?" là "Bán hàng, chăm sóc, bảo trợ"; "khách hàng" là thừa vì không chỉ chăm sóc khách hàng.

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] Hai câu "3S là gì?" (bài 10 nội dung cần học) và "3S gồm những gì?" (bài 3S): đáp án "Bán hàng, chăm sóc, bảo trợ".
- [x] Câu "Vì sao chăm sóc khách hàng nằm trong 3S?" thành "Vì sao chăm sóc nằm trong 3S?", đáp án "Người được chăm sóc thì gắn bó lâu dài", giải thích thêm "chăm sóc cả khách hàng lẫn nhà phân phối".
- [x] `design/lessons/outline.md` cập nhật. Có test chặn cách viết cũ.

## Files

- `src/content/lessons.json`, `design/lessons/outline.md`
- `tests/unit/lessons/three-s.test.ts` (2 tests, seen failing first)

## Completion Notes
**Completed**: 2026-11-29
**Criteria**: 3/3 passing (none deferred)
**Deviations**: None
**Test Evidence**: unit tests above; full suite 898 passing; build passes
**Reviewed by**: self, no independent review
