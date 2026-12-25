# Glacier · industry edition

[Open the collection](https://rufinomartin.github.io/state-of-the-art-dataviz/) · [Design reference ledger](references.md) · [Case-by-case alternatives](../src/alternatives.json)

Use **Index** to select a topic or jump to a case. A topic filters the index, not the underlying observations. **Why this visual?** names two common alternatives and explains the trade-off. Reset affects only the active case. URL fragments store a single selection. The scenarios are synthetic except for National parks. No third-party plotting code is required.

## Decision checks

| Figure | What to check |
|---|---|
| Streamgraph | Launch week: Code assist gains 1,692 million output tokens while all other uses together fall by 314 million. A higher overall total need not mean wider adoption. |
| Ternary trail | Feature share falls from 72% to 42% between S01 and S09, yet hours rise from 288 to 336. In the training mix, B05 crosses the code limit at 39% versus 36%. The liquidity example deliberately leaves July missing. |
| Outcome fan | Replay sets with identical time changes create 10 versus zero new deadline breaches. In inference, 54 of 80 prompts improve overall but only 2 of 12 long prompts do. |
| Vertical Sankey | Portal has 120 late invoices. Post has fewer but a higher rate: 54 of 150. Trace the large model: 112 of its 134 reviews came from Code. |
| Sensitivity strips | Pin 8,000 automated items at the starting exception settings for zero margin. Try a lower cache hit rate: the monthly fee can exceed discounts. |
| Temporal arcs | Of the 43 entries touching 31 March, 34 were posted that day and three of those affect earlier months. |
| Target dumbbell | Citations gain nine points but remain 16 points below the minimum. |
| Paired Voronoi | Training accounts for 32% of hours but 48% of cost; serving takes 40% of hours and 30% of cost. The geometry tests measured a maximum area discrepancy of 0.001074 percentage points, including a 0.2% cell. |
| Treemap | Open Checkpoints. Base is 60.3% of the group and 38.0% of the entire registry. Raw holds the most history in TB, while history takes up the largest share of Serving. |
| Ranked trends | Week 7: Indexing leads with 236 thousand of 518 thousand calls. The batch segment explains most of its traffic. |
| Small multiples | Run B reaches 1.21 nats/token at epoch five, then rises to 2.15. Do not call the lowest validation loss an unbiased test result. |
| Bar matrix | Try Fast + cheap: no LLM clears all constraints. A model can lead on quality without qualifying. |

## Reproduce this edition

```sh
python -B -m unittest discover -s tests -v
node --test src/visuals/*/tests/*.test.js tests/contract.test.js
python -B tests/preview_check.py
```

Open `.local/review/collection-check.html` in an isolated browser. Each width must exercise 36 cases, all suggested actions and the four reading panels. Check for the final PASS line, not just an empty partial error list. This harness is not served.

**Build record.** The single-file build and served bytes matched SHA-256 `64c0ac2f41f591798887eebf9ac807dd6398cea5515a69748c8b1dec6a6d7428`. The gzip size (`gzip -nc`) was 148,936 bytes. The model suites, shared controls contract and four Python release checks passed. No new libraries or runtime dependencies were installed. The source branch excludes reference images, generated output, snapshots and the generated test page.

**Interactive check.** In the served app, selecting **Find the largest shortfall** in LLM evals switched from Retrieval to Citations. Reloading `#evals/1,1` restored the 69% → 78% result against a 94% minimum. Native Back returned to Retrieval at `#evals`. The automated frames measure layout and exercise controls, not pixel quality, assistive technologies, real touch devices or unaided comprehension. External sources are credits and do not load on startup. Their current reachability is not certified.

**Final browser matrix: PASS.** At 1440, 1280, 980, 881, 768, 535, 390, 360 and 320 CSS px, the local preview recorded 324 case runs, 324 suggested actions, 1,296 panel openings and zero reported issues. The checks included the three topic filters, reset, layout and label rectangles, two alternatives per case, table structure, exact displayed sources and action-fragment replay at desktop width. See [browser checks](../tests/browser-check.js) for assertion scope.
