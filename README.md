# State Of The Art DataViz

**[Open the interactive portfolio →](https://rufinomartin.github.io/state-of-the-art-dataviz/)**

**One visual, three decisions.** A platform-agnostic portfolio of business intelligence and visualisation skills by Rufino Martin. Explore 12 visual forms through 36 interactive cases in AI, banking, finance and engineering. The parks case uses published counts. The other cases are synthetic scenarios, not client results.

## Choose a question

The first link in each row opens its source folder. The case links open the interactive charts. Try the highlighted suggestion below a chart, inspect the linked values and reset. **Why this visual?** compares two familiar alternatives for each case and explains when to keep them. **Data & sources** gives the current table, assumptions and visual credits. **View code** shows the exact source bundled with this edition.

| Visual / source | Cases | Try this |
|---|---|---|
| [01 Streamgraph](src/visuals/streamgraph/) | [LLM usage](https://rufinomartin.github.io/state-of-the-art-dataviz/#tokens) · [Bank support](https://rufinomartin.github.io/state-of-the-art-dataviz/#support) · [National parks](https://rufinomartin.github.io/state-of-the-art-dataviz/#parks) | What changed outside Code assist in launch week? |
| [02 Ternary trail](src/visuals/ternary/) | [Engineering](https://rufinomartin.github.io/state-of-the-art-dataviz/#engineering) · [Corpus](https://rufinomartin.github.io/state-of-the-art-dataviz/#corpus) · [Liquidity](https://rufinomartin.github.io/state-of-the-art-dataviz/#liquidity) | Did feature hours fall as their share shrank? |
| [03 Outcome fan + density](src/visuals/fan/) | [ETL](https://rufinomartin.github.io/state-of-the-art-dataviz/#etl) · [Machining](https://rufinomartin.github.io/state-of-the-art-dataviz/#machining) · [Inference](https://rufinomartin.github.io/state-of-the-art-dataviz/#inference) | Can identical speed changes create different deadline misses? |
| [04 Vertical Sankey](src/visuals/sankey/) | [Invoices](https://rufinomartin.github.io/state-of-the-art-dataviz/#invoices) · [Routing](https://rufinomartin.github.io/state-of-the-art-dataviz/#routing) · [Payments](https://rufinomartin.github.io/state-of-the-art-dataviz/#payments) | Which channel has the most late invoices, and which has the highest rate? |
| [05 Sensitivity strips](src/visuals/strips/) | [Automation](https://rufinomartin.github.io/state-of-the-art-dataviz/#automation) · [Prompt cache](https://rufinomartin.github.io/state-of-the-art-dataviz/#cache) · [GPU pool](https://rufinomartin.github.io/state-of-the-art-dataviz/#capacity) | Can a lower cache hit rate erase the savings? |
| [06 Temporal arcs](src/visuals/arcs/) | [Releases](https://rufinomartin.github.io/state-of-the-art-dataviz/#releases) · [Ledger](https://rufinomartin.github.io/state-of-the-art-dataviz/#ledger) · [Training](https://rufinomartin.github.io/state-of-the-art-dataviz/#training) | Which corrections posted at close touch earlier months? |
| [07 Target dumbbell](src/visuals/dumbbell/) | [LLM evaluations](https://rufinomartin.github.io/state-of-the-art-dataviz/#evals) · [Settlement](https://rufinomartin.github.io/state-of-the-art-dataviz/#settlement) · [Reliability](https://rufinomartin.github.io/state-of-the-art-dataviz/#uptime) | Which skill improved but still missed its gate? |
| [08 Paired Voronoi](src/visuals/voronoi/) | [GPU spend](https://rufinomartin.github.io/state-of-the-art-dataviz/#gpu) · [Exposure](https://rufinomartin.github.io/state-of-the-art-dataviz/#exposure) · [API traffic](https://rufinomartin.github.io/state-of-the-art-dataviz/#traffic) | Does a workload cost more than its share of GPU time suggests? |
| [09 Treemap](src/visuals/treemap/) | [Model files](https://rufinomartin.github.io/state-of-the-art-dataviz/#weights) · [Lakehouse](https://rufinomartin.github.io/state-of-the-art-dataviz/#storage) · [Portfolio](https://rufinomartin.github.io/state-of-the-art-dataviz/#holdings) | Can one issuer outweigh a sector? |
| [10 Ranked trends](src/visuals/ranked/) | [API demand](https://rufinomartin.github.io/state-of-the-art-dataviz/#serving) · [Bank flows](https://rufinomartin.github.io/state-of-the-art-dataviz/#transfers) · [CI jobs](https://rufinomartin.github.io/state-of-the-art-dataviz/#builds) | Which client drove the batch spike? |
| [11 Small multiples](src/visuals/multiples/) | [Validation loss](https://rufinomartin.github.io/state-of-the-art-dataviz/#loss) · [Arrears](https://rufinomartin.github.io/state-of-the-art-dataviz/#arrears) · [CPU peaks](https://rufinomartin.github.io/state-of-the-art-dataviz/#load) | Which run lost the most ground after its best checkpoint? |
| [12 Bar matrix](src/visuals/matrix/) | [LLM choice](https://rufinomartin.github.io/state-of-the-art-dataviz/#models) · [Payment routes](https://rufinomartin.github.io/state-of-the-art-dataviz/#rails) · [SQL pools](https://rufinomartin.github.io/state-of-the-art-dataviz/#engines) | Do any models clear all three limits under tighter constraints? |

## Run locally

From this folder, with Python 3.11 or newer:

```sh
python -B scripts/serve.py
```

Open **http://127.0.0.1:48717/**. Scroll down or filter **Index** by AI / ML, Finance or Engineering. Some cases span multiple topics. Stop the local server with Ctrl+C. For the portable offline version, run `python -B scripts/build.py` and open `dist/index.html`. No third-party packages, accounts, keys, external fonts or network data calls are required.

## Find your way around

- [Catalogue](src/catalog.json): order, stable case identifiers and references. [Case comparisons](src/alternatives.json): alternatives and selection advice. [Layout](src/site/style.css) · [Identity](src/site/glacier.css) · [Collection styles](src/site/collection.css).
- [Navigation and controls](src/site/collection.js) · [Streamgraph controls](src/site/app.js) · [Reading desk](src/site/panels.js) · [Shell and logo](src/site/index.html).
- `src/visuals/<name>/`: each renderer, dated fixtures or deterministic scenarios, and tests. The streamgraph keeps its [three source folders](src/visuals/streamgraph/cases/) including the [NPS extract](src/visuals/streamgraph/cases/parks/visits.json) and [preparation script](src/visuals/streamgraph/cases/parks/prepare.py).
- [Reference ledger](docs/references.md) · [Data, credits and security](docs/method.md) · [Collection checks](docs/collection.md).

## Check or extend

```sh
python -B -m unittest discover -s tests -v
node --test src/visuals/*/tests/*.test.js tests/contract.test.js
```

Use Node 22+ and a shell that expands globs. The Python suite rebuilds and checks the portable page, bundled sources, catalogue, published data slice and loopback boundary. Node tests check the models and control transitions. Neither command refreshes the data.

For a new exhibit, add three cases with distinct questions, a pure `view` for the readout and evidence table, `valid` for URL state, and an SVG `draw` function. Update the [build allowlist](scripts/build.py), catalogue, gallery registry, icons and tests. Keep counted values separate from decorative geometry. Inspect narrow layouts, both directions of navigation, the source reader and a counterexample before release.

## Deployment

GitHub Pages serves the root of `gh-pages`. It contains only the built `index.html` and an empty `.nojekyll`. The `main` branch holds the source. To update the site, test and build the new revision, publish the new HTML to `gh-pages`, then compare the live file with the build. Pushing source alone does not change the site.
