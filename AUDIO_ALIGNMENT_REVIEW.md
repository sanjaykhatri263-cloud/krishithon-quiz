# KRISHITHON 2026 — Audio-first alignment review

## Governing rule
Existing MP3 recordings are authoritative. Do not regenerate, rename, overwrite, or delete audio. The on-screen question text and option order must match the question recording. The answer key must match the spoken correct letter and the answer explanation recording. Do not force Option A.

## Scope and evidence
- Repository: `sanjaykhatri263-cloud/krishithon-quiz`
- Review branch: `audio-option-a-alignment-review`
- Transcript archive: `KRISHITHON_All_122_Transcripts.zip`
- Audit workbook: `KRISHITHON_Complete_Audio_Audit.xlsx`
- ASR inventory: 122 MP3 files, 301 timestamped segments, about 27.79 minutes.
- Important limitation: transcript evidence is automated Marathi ASR, not a human listening verification. All mappings below remain provisional until listened to against the MP3s.

## High-confidence candidate answer-clip reassociations (verify by listening)
The current same-number answer key associations appear wrong for several Grapes clips:
| Question key | Candidate answer key | Transcript topic / spoken answer |
|---|---|---|
| q_grp01 | r_grp01 | Thompson Seedless; Option D |
| q_grp02 | r_grp02 | खरड छाटणी; Option A |
| q_grp03 | r_grp05 | सब-केन व्यवस्थापन; Option A |
| q_grp04 | r_grp03 | tool sterilisation / disease spread; Option C |
| q_grp05 | r_grp04 | post-harvest bunch handling; Option B |
| q_grp06 | r_grp06 | balanced potash/calcium; Option A |
| q_grp07 | r_grp07 | canopy airflow / disease prevention; Option B |
| q_grp08 | r_grp09 | export bunch grading; Option A |
| q_grp09 | unresolved | repeats April-pruning question from q_grp02; same topic as r_grp02, but no separate unique answer clip identified |
| q_grp10 | r_grp10 | fertigation benefit; Option B |
| q_grp11 | r_grp11 | berry thinning; Option A |
| q_grp12 | r_grp12 | mulching; Option A |
| q_grp13 | r_grp13 | spray safety; ASR suggests Option B |
| q_grp14 | r_grp14 | harvest maturity; Option A |
| q_grp15 | r_grp15 | cold storage; ASR suggests Option A |

Notes:
- `r_grp08` also describes berry thinning but says Option B; it appears to be an alternate/competing take and must not be silently discarded.
- `q_grp09` repeats the April-pruning question and may be an accidental duplicate. Keep it until the owner decides whether it remains in the quiz.
- q_grp05 question audio says Option B is shade / clean low-pressure crates; the current live bank says Option B is immediate pre-cooling. These are not the same wording or answer content. The screen must be corrected to the recorded question, not merely relabelled.
- The question audio's option order must be used as the screen option order. The current live question bank differs materially for multiple Grapes questions, not only the answer letter.

## Onion findings
ASR transcripts for q_oni01 through q_oni15 all indicate the correct choice is spoken as Option A. The answer clips r_oni01 through r_oni15 also generally say Option A and match the respective topic. The current live bank often puts the correct content under B, C, or D. Therefore the Onion screen options need to be reordered to match the spoken question audio and the answer key should follow the spoken letter (currently A according to ASR). Do not just change `ans` to A while leaving the options in their current order.

## Safe implementation sequence
1. Human-listen to each q/r recording pair and verify question wording, all four spoken options, spoken correct letter, and explanation.
2. Build an approved mapping table for all 30 questions, including alternate/duplicate clips and the repeated q_grp09 item.
3. Update the question bank's option text/order, `ans`, and per-question `rKey` only after the mapping is verified.
4. Verify flipQuestion recordings separately; do not reuse a clip whose transcript is for a different question.
5. Run static checks: 15 questions per crop, each `ans` is A/B/C/D, all q/r keys resolve to existing manifest entries, no missing files, and every displayed correct option matches the answer clip's spoken letter/content.
6. Test both crop flows from Q1 to Q15, including answer lock, correct/wrong, timeout, 50:50 and flip lifeline. Keep main untouched until approved.

## Playback
The current source contains a deterministic Q1 reset and awaits manifest readiness before loading the first question. This does not prove the deployed Q14 symptom is fixed on all devices; test the deployed flow separately after content alignment.

## Asset preservation
All 122 MP3s remain untouched. The 29 files not referenced by the manifest must be classified before any cleanup. Exact transcript/duration duplicate candidates are not grounds for deletion.
