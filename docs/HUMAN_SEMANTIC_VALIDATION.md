# Human semantic validation · V12

Project-author manual semantic validation with a blinded first-pass review and AI-assisted reconciliation of three judgments.

Divij Kulkarni reviewed all 20 existing pairs. According to the author, the first pass showed only the IDs, languages and text pairs. The stored expected labels and both model predictions were hidden during that pass. The author subsequently confirmed each of the three AI-assisted corrections below. Only the first pass was blinded.

[Machine-readable record](HUMAN_SEMANTIC_VALIDATION.json) · [Original cases and predictions](V12-EVIDENCE.md#every-case) · [Validation history](VALIDATION.md)

## Evidence and mapping

The case IDs, languages, references and candidates match exactly across the original cases.json, semantic-comparison.csv and the published table at revision 36a0109. The review used the same table with its label columns removed. The supplied judgments join by ID. The stored expectations match the original case file. All 40 model vectors match the parsed labels in observations.jsonl by provider and case ID. No requests were repeated.

Each five-letter vector uses **M** overall meaning, **N** negation, **Q** quantity or unit, **T** date or time and **O** information omission, in that order. P means preserved and C means changed.

- Meaning preserved maps to PPPPP. Any error marks M changed once, even with multiple annotations.
- Negation changed marks N, quantity changed marks Q, date/time changed marks T and information omitted marks O. All unmarked dimensions count as preserved, including absent details.
- Other meaning change marks M only. Case 2 retains the original annotation below. Removing it leaves the vector unchanged because negation already marks M.

## Distribution

Counts are cases per annotation. A case may carry several annotations.

| Annotation | First pass | Revised |
|---|---:|---:|
| Meaning preserved | 7 | 8 |
| Negation changed | 4 | 3 |
| Quantity changed | 3 | 3 |
| Date/time changed | 4 | 3 |
| Information omitted | 3 | 3 |
| Other meaning change | 1 | 0 |

## Agreement

The first pass matched the stored expectations on all five labels for 18 cases. After reconciliation all 20 matched. Only 17 of 20 original annotation strings were unchanged.

Each dimension counts matching cases out of 20. Pooled counts all 100 label comparisons. Exact requires all five labels to match within a case. The five labels on a pair are correlated.

| Human review | Compared with | Meaning | Negation | Quantity | Date/time | Omission | Pooled /100 | Exact /20 |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| First pass | Stored expectations | 19 | 19 | 20 | 19 | 20 | 97 | 18 |
| First pass | Sarvam Prism | 19 | 12 | 11 | 10 | 11 | 63 | 7 |
| First pass | Token Factory GLM-5.3 Flash | 15 | 19 | 16 | 18 | 20 | 88 | 11 |
| Revised | Stored expectations | 20 | 20 | 20 | 20 | 20 | 100 | 20 |
| Revised | Sarvam Prism | 20 | 11 | 11 | 11 | 11 | 64 | 8 |
| Revised | Token Factory GLM-5.3 Flash | 16 | 20 | 16 | 19 | 20 | 91 | 13 |
| First pass | Revised | 19 | 19 | 20 | 19 | 20 | 97 | 18 |

Prism matched more overall meaning judgments in both passes. GLM matched more complete five-label vectors. In case 8, both flagged the changed unit, but GLM preserved overall meaning.

## Original and revised records

| ID | Blinded first pass | Confirmed revision | First vector | Revised vector |
|---:|---|---|---|---|
| 1 | Meaning preserved | Meaning preserved | PPPPP | PPPPP |
| 2 | Negation changed; other meaning change | Negation changed | CCPPP | CCPPP |
| 3 | Quantity changed; negation changed | Quantity changed | CCCPP | CPCPP |
| 4 | Date/time changed | Date/time changed | CPPCP | CPPCP |
| 5 | Information omitted | Information omitted | CPPPC | CPPPC |
| 6 | Date/time changed | Meaning preserved | CPPCP | PPPPP |
| 7 | Negation changed | Negation changed | CCPPP | CCPPP |
| 8 | Quantity changed | Quantity changed | CPCPP | CPCPP |
| 9 | Date/time changed | Date/time changed | CPPCP | CPPCP |
| 10 | Information omitted | Information omitted | CPPPC | CPPPC |
| 11 | Meaning preserved | Meaning preserved | PPPPP | PPPPP |
| 12 | Meaning preserved | Meaning preserved | PPPPP | PPPPP |
| 13 | Negation changed | Negation changed | CCPPP | CCPPP |
| 14 | Quantity changed | Quantity changed | CPCPP | CPCPP |
| 15 | Meaning preserved | Meaning preserved | PPPPP | PPPPP |
| 16 | Date/time changed | Date/time changed | CPPCP | CPPCP |
| 17 | Meaning preserved | Meaning preserved | PPPPP | PPPPP |
| 18 | Information omitted | Information omitted | CPPPC | CPPPC |
| 19 | Meaning preserved | Meaning preserved | PPPPP | PPPPP |
| 20 | Meaning preserved | Meaning preserved | PPPPP | PPPPP |

## Author-confirmed corrections

- **Case 2** — The negation reversal already captures the meaning change. The extra annotation was redundant. Negation changed; other meaning change → Negation changed.
- **Case 3** — Only the monetary amount changed. Neither sentence contains a negation. Quantity changed; negation changed → Quantity changed.
- **Case 6** — 6 pm and 18:00 denote the same time. Date/time changed → Meaning preserved.

## Per-case disagreements

Each cell lists the dimensions that differ. A dash means all five agree. F and R denote the first and revised passes. E denotes the stored expectations.

| ID | F vs E | F vs Prism | F vs GLM | R vs E | R vs Prism | R vs GLM | F vs R |
|---:|---|---|---|---|---|---|---|
| 1 | — | — | — | — | — | — | — |
| 2 | — | QTO | — | — | QTO | — | — |
| 3 | N | TO | N | — | NTO | — | N |
| 4 | — | NQO | MQ | — | NQO | MQ | — |
| 5 | — | NQT | — | — | NQT | — | — |
| 6 | MT | MT | MT | — | — | — | MT |
| 7 | — | QTO | T | — | QTO | T | — |
| 8 | — | NTO | M | — | NTO | M | — |
| 9 | — | NQO | MQ | — | NQO | MQ | — |
| 10 | — | NQT | — | — | NQT | — | — |
| 11 | — | — | — | — | — | — | — |
| 12 | — | — | — | — | — | — | — |
| 13 | — | QTO | — | — | QTO | — | — |
| 14 | — | NTO | M | — | NTO | M | — |
| 15 | — | — | — | — | — | — | — |
| 16 | — | NQO | Q | — | NQO | Q | — |
| 17 | — | — | — | — | — | — | — |
| 18 | — | NQT | Q | — | NQT | Q | — |
| 19 | — | — | — | — | — | — | — |
| 20 | — | — | — | — | — | — | — |

## Limits

One project author reviewed 20 purpose-built pairs and had prior familiarity with VoiceBench. Proficiency across all seven languages or language varieties has not been independently established. The original expectations were AI-authored. The revisions involved AI assistance. Agreement here cannot establish objective ground truth, independent linguistic validation or general model reliability. These observations leave all historical benchmark scores unchanged.
