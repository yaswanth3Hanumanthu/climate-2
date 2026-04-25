# ClimateGuard Hackathon Deck

This folder contains a submission-ready PowerPoint deck, speaker notes, and research references for the climate-driven disease forecasting project.

## Files

- `dist/ClimateGuard_Hackathon_Pitch.pptx`: generated presentation deck
- `generate_pitch_deck.js`: PowerPoint generator
- `speaker_notes.md`: what to say on each slide
- `research_sources.md`: cited sources and why they matter

## Rebuild The Deck

From the project root:

```powershell
.\build_pitch_deck.ps1
```

## Final Edits Before Submission

1. Open `dist/ClimateGuard_Hackathon_Pitch.pptx` in PowerPoint.
2. Replace the team member placeholders on slide 1.
3. If you have fresher training metrics from your latest run, update slide 8.
4. If you want to add your university logo, place it on slide 1 and slide 10 only.
5. Export to PDF only if the hackathon specifically allows PDF; otherwise upload the `.pptx`.

## Deck Strategy

- Keep the verbal pitch focused on actionability, not just model accuracy.
- Be explicit that the current validated prototype is dengue-first and city-limited by the DengAI benchmark data.
- Position malaria support and Gemini narrative summaries as the next expansion, not as already-finished features.
