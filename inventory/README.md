# Inventaris Hydra Mesh

## Woonkamerakoestiek

Voor de [woonkamerproef](../examples/README.md#een-woonkamer-met-vier-toestellen) is
[DTU v1](https://doi.org/10.11583/DTU.9746324.v1) gebruikt. De vroege
reflecties uit [het ODEON-model](https://ndownloader.figshare.com/files/17458403)
geven voor de drie afstanden circa 4,08, 7,00 en 9,91 ms tot het directe geluid.
De pieken van de afgeleide mono-impulsen liggen binnen één sample van de
verwachte looptijd. De proef gebruikt alle 21 gesimuleerde responsen als
keuzemogelijkheden. Hergebruikte audio en de afgeleide paren blijven bij elkaar.

Ook onderzocht zijn de [MIT-veldmetingen](https://mcdermottlab.mit.edu/Reverb/IR_Survey.html)
met één vaste afstand van 1,5 m en [voiceHome](https://doi.org/10.5281/zenodo.1314195)
met een microfoonarray in woningen. MIT biedt hier geen afstandsreeks binnen
dezelfde woonkamer. De Zenodo-downloadpagina’s voor de [woonkamer van Oldenburg](https://doi.org/10.5281/zenodo.5747753)
en [BRUDEX](https://doi.org/10.5281/zenodo.7986447) gaven HTTP 403 vanuit de
testomgeving. Deze metingen zijn niet in de proef verwerkt.

## Gesprekken met meerdere microfoons en Nederlandse voorleesdata

| Bron | Onderzocht | Besluit |
|---|---|---|
| [AMI Meeting Corpus](https://groups.inf.ed.ac.uk/ami/corpus/) | ES2004a, IS1009a en TS3003a, elk met twee arraykanalen, vier headsets en annotaties 1.6.2 | Download op aanvraag onder [CC BY 4.0](https://groups.inf.ed.ac.uk/ami/corpus/license.shtml). Alle drie de gesprekken en twee uitvoeringen van 24 momenten staan in de [catalogus](../data/README.md#ami-meeting-corpus). |
| [Multilingual LibriSpeech Nederlands](https://huggingface.co/datasets/facebook/multilingual_librispeech/tree/2e83e61823b4c47dcbcb1980bb88601274127609/data/mls_dutch/test) | Alle elf testarchieven, segments.txt, transcripts.txt en bronlicentie | Alle 3.075 opnamen en referenties zijn lokaal reproduceerbaar onder CC BY 4.0. Training en ontwikkeling vallen buiten deze selectie. |
| [Vlaamse Common Voice-port](https://huggingface.co/datasets/fibleep/flemish-mozilla-common-voice) | Hercontrole van de licentievermelding op de datasetkaart | De afwijkende vermeldingen blijven bestaan. Er zijn geen aanvullende Vlaamse gevallen uit deze port gepubliceerd. |

De [bronhashes](../sources.json) horen bij de paden in de manifesten.
De AMI-selectie gebruikt de spreker-kanaaltoewijzing in corpusResources/meetings.xml
en de tijden in words/*.words.xml. De sprekerlabels A–D gelden alleen binnen een
gesprek. De fysieke opnamen lenen zich voor tests van overspraak, energieverschillen
en overlappende spraak. De opstelling meet geen klokdrift tussen aparte telefoons.
De Nederlandstalige voorleesdata zijn geen vervanging voor spontane Vlaamse
gesprekken met Engelse speltermen.

## Opnamen en transcripties van speelsessies

De [zeven volledige MP3’s](../data/dnd-originals/1.0.0/manifest.json) zijn gecontroleerd tegen de archiefmetadata en per bestand op SHA-256 vastgelegd. Alle 75 bereiken zijn ook tegen de volledige bronbestanden gecontroleerd. De duur komt uit ffprobe.

De [collectie](../data/README.md#echte-dd-sessies) bevat twee selecties van zeven
openbare opnamen. Internet Archive leverde MP3-bereiken voor alle zeven.
De [korte](../data/dnd-live/1.0.0/manifest.json) en [lange](../data/dnd-long/1.0.0/manifest.json)
manifesten koppelen iedere uitsnede aan het origineel. De rechtenvermelding komt
van de uploader. Gebruik de audiomixen voor streaming en duurmetingen. Individuele
microfoonsporen en gecontroleerde transcripties ontbreken. Een automatische
taalsteekproef per opname diende alleen om de selectie te controleren.

De [CRD3-import](../data/crd3-sessions/1.0.0/manifest.json) dekt de volledige
map cleaned data van de gepinde revisie. De oorspronkelijke splits staan in
[aligned data](https://github.com/RevanthRameshkumar/CRD3/tree/7fd4515eea411f0f9c5d0a03a8b6b8b2da464e81/data/aligned%20data).
De twee reeds aanwezige lengteproeven behouden dezelfde herkomst en tuning-split.

### Nederlandse en Vlaamse podcasts

De [afleveringenindex](podcasts-nl.json) gebruikt de publieke RSS-feeds van de
uitgevers. De GUID identificeert de aflevering binnen de feed. De duur komt uit
itunes:duration. De index vermeldt ook extra afleveringen en andere spelsystemen.
De links zijn luisterpagina’s en kunnen wijzigen. De controle betrof alle drie
feeds en een voorbeeldpagina per feed.

| Uitgever | Afleveringen | Beslissing |
|---|---:|---|
| [DND Vlaanderen](https://anchor.fm/s/b5a9ff28/podcast/rss) | 1 | Ambrosia, Vlaamse kandidaat |
| [Pack of Dice](https://anchor.fm/s/7b2c54f4/podcast/rss) | 88 | Nederlandse reeks met meerdere seizoenen |
| [DND met een zachte G](https://rss.buzzsprout.com/2317351.rss) | 104 | Inclusief bonusafleveringen. CC BY-vermeldingen betreffen muziek |

Er is in deze feeds geen algemene toestemming gevonden voor de beoogde
benchmarkimport. Daarom bevat deze index alleen vindplaatsen. De 193 vermeldingen
tellen niet mee in de gevalideerde collectie. Voor een volgende opname zijn met
toestemming gedeelde ruwe sporen en een tijdgecodeerde transcriptie per spreker
het nuttigst, vooral bij wissels tussen Nederlands en Engels.

## Hercontrole bij de uitbreiding voor speelsessies

De organisatie-API gaf twaalf publieke repositories op twee pagina’s. Geen daarvan is een fork of archief. De enige aangetroffen release is brand v1.1.0. File-storage is nu zichtbaar. Model-cache staat niet meer in de lijst en gaf HTTP 404. De reden is onbekend. [Hydra-issue 2](https://github.com/hydra-mesh/hydra/issues/2) beschrijft de proef met meersporengeluid. In [inventory.json](inventory.json) bevat `currentReview` de hercontrole en `repositories` de eerdere bronindex.

| Project en revisie | Gecontroleerde bronnen | Beslissing en vervolg |
|---|---|---|
| [audio-fusion](https://github.com/hydra-mesh/audio-fusion/tree/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f) | [research/table/check.py](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/table/check.py) · [research/dutch/check.py](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/dutch/check.py) · [research/party/scene.py](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/party/scene.py) | Twee microfoonposities, afzonderlijke achtergrondbronnen, rustige en overlappende beurten. Een echte ruimte met gelijktijdige apparaten ontbreekt. |
| [transcription](https://github.com/hydra-mesh/transcription/tree/a8ad5d16f672908726d34e2fd3546afc3af7bef3) | [research/streaming/contract.ts](https://github.com/hydra-mesh/transcription/blob/a8ad5d16f672908726d34e2fd3546afc3af7bef3/research/streaming/contract.ts) · [fixtures.py](https://github.com/hydra-mesh/transcription/blob/a8ad5d16f672908726d34e2fd3546afc3af7bef3/fixtures.py) | Woordgrenzen voor montage, NL/EN-woordlijsten en beide talen in één beurt. Meet later herstart midden in een woord. |
| [distributed-llm](https://github.com/hydra-mesh/distributed-llm/tree/3a0793d7dd34c405baa350b28fad4608c2c3c353) | [lab/cases.mjs](https://github.com/hydra-mesh/distributed-llm/blob/3a0793d7dd34c405baa350b28fad4608c2c3c353/lab/cases.mjs) · [src/storage/README.md](https://github.com/hydra-mesh/distributed-llm/blob/3a0793d7dd34c405baa350b28fad4608c2c3c353/src/storage/README.md) | Acht nieuwe Nederlandstalige feitenproeven met correcties, ontkenningen en tafelgesprek. Volgende stap is herstel van eerdere context na een onderbreking. |
| [file-storage](https://github.com/hydra-mesh/file-storage/tree/6da11205cb9fb8e6610021cd69c2dfe92e610313) | [src/library/contract.ts](https://github.com/hydra-mesh/file-storage/blob/6da11205cb9fb8e6610021cd69c2dfe92e610313/src/library/contract.ts) · [scripts/consumer-library.mjs](https://github.com/hydra-mesh/file-storage/blob/6da11205cb9fb8e6610021cd69c2dfe92e610313/scripts/consumer-library.mjs) · [tests/library.md](https://github.com/hydra-mesh/file-storage/blob/6da11205cb9fb8e6610021cd69c2dfe92e610313/tests/library.md) | storage-boundary gebruikt de grens van 256 KiB en gedwongen random access. Nog te testen zijn een volle schijf en afgebroken schrijfacties. |
| [workload-scheduler](https://github.com/hydra-mesh/workload-scheduler/tree/f547c1d0262b7593a7357c0627d82e11f1688e37) | [scripts/scheduler.mjs](https://github.com/hydra-mesh/workload-scheduler/blob/f547c1d0262b7593a7357c0627d82e11f1688e37/scripts/scheduler.mjs) · [tests/scheduler.test.mjs](https://github.com/hydra-mesh/workload-scheduler/blob/f547c1d0262b7593a7357c0627d82e11f1688e37/tests/scheduler.test.mjs) | worker-shares toetst gelijke restwaarden, ontbrekende scores en minder taken dan apparaten. Voeg later veranderende prestaties toe. |
| [device-profiler](https://github.com/hydra-mesh/device-profiler/tree/582a39a858d183c63d9c62df4fce9e1f23e591b4) | [research/probes.mjs](https://github.com/hydra-mesh/device-profiler/blob/582a39a858d183c63d9c62df4fce9e1f23e591b4/research/probes.mjs) · [README.md](https://github.com/hydra-mesh/device-profiler/blob/582a39a858d183c63d9c62df4fce9e1f23e591b4/README.md) | Hergebruik device-arrays voor concurrerende belasting. Schedulerproeven zijn naar workload-scheduler verhuisd. |
| [peer-network](https://github.com/hydra-mesh/peer-network/tree/417eb567d9d34809d522dd0add0045004a953e23) | [benchmarks/page.js](https://github.com/hydra-mesh/peer-network/blob/417eb567d9d34809d522dd0add0045004a953e23/benchmarks/page.js) · [benchmarks/run.mjs](https://github.com/hydra-mesh/peer-network/blob/417eb567d9d34809d522dd0add0045004a953e23/benchmarks/run.mjs) | Combineer peer-frames met de tijdlijn van tabletop-room. Leg later pakketverlies, jitter en herverbinding afzonderlijk vast. |
| [brand](https://github.com/hydra-mesh/brand/tree/2b4ed6146c396d471e48ac2e19c3777df293dff2) | [tests/fixtures/corpus.json](https://github.com/hydra-mesh/brand/blob/2b4ed6146c396d471e48ac2e19c3777df293dff2/tests/fixtures/corpus.json) · [LICENSE](https://github.com/hydra-mesh/brand/blob/2b4ed6146c396d471e48ac2e19c3777df293dff2/LICENSE) | De regressiereeksen zijn bytegelijk aan de vorige bron. Versie 1.1.0 van brand-actions is ingebed onder MIT. |
| [integration-tests](https://github.com/hydra-mesh/integration-tests/tree/4b417bb326857adc5ad41f2e168a8f51f10cddf4) | [src/collection.ts](https://github.com/hydra-mesh/integration-tests/blob/4b417bb326857adc5ad41f2e168a8f51f10cddf4/src/collection.ts) · [src/verify.ts](https://github.com/hydra-mesh/integration-tests/blob/4b417bb326857adc5ad41f2e168a8f51f10cddf4/src/verify.ts) · [src/data.ts](https://github.com/hydra-mesh/integration-tests/blob/4b417bb326857adc5ad41f2e168a8f51f10cddf4/src/data.ts) | Gebruik de checkout voor nieuwe manifesten zolang de geïnstalleerde package nog een eerdere SHA vastpint. Resultaten blijven in deze runner. |
| [hydra](https://github.com/hydra-mesh/hydra/tree/d83122f63f087cba23ec674ba024b6b8b34c205a) | [README.md](https://github.com/hydra-mesh/hydra/blob/d83122f63f087cba23ec674ba024b6b8b34c205a/README.md) | Issue #2 geeft prioriteit aan dezelfde meersporenopnamen met en zonder ruis. Hiervoor zijn fleurs-room en tabletop-variants toegevoegd. |
| [prompts](https://github.com/hydra-mesh/prompts/tree/d5e3438c6100887470a2d4c51dbc92859900eade) | [library-review/README.md](https://github.com/hydra-mesh/prompts/blob/d5e3438c6100887470a2d4c51dbc92859900eade/library-review/README.md) | Reviewproces zonder testinvoer. |
| [benchmark-data](https://github.com/hydra-mesh/benchmark-data/tree/805d613e7e497877f7a71b7d07328904c1ea8410) | [catalog.json](https://github.com/hydra-mesh/benchmark-data/blob/805d613e7e497877f7a71b7d07328904c1ea8410/catalog.json) · [src/recipes.ts](https://github.com/hydra-mesh/benchmark-data/blob/805d613e7e497877f7a71b7d07328904c1ea8410/src/recipes.ts) | Startpunt vóór deze uitbreiding. Bestaande versies blijven intact. |

## Eerdere inventaris en historische metingen

[Machineleesbare inventaris](inventory.json) met bronindex en [selecties en bronhashes](../sources.json).
De gekoppelde GitHub-account gaf 12 zichtbare projecten en daarna een lege pagina.
De organisatie-API bevestigde dit met twee pagina’s van zes, inclusief forks en archieven.
Alle twaalf waren publiek en bereikbaar. Geen forks, archieven, GitHub-releases of LFS-pointers
op deze snapshots. Alle gevolgde bestanden zijn op LFS-signaturen gecontroleerd.
De bronindex bevat hashes van test-, onderzoeks- en documentatiepaden, inclusief bestanden
die alleen automatisch zijn geïndexeerd. Inhoudelijke beslissingen staan per groep hieronder.
Issues en PR’s omvatten open en gesloten items. Niet onderzocht zijn verborgen projecten,
andere branches, verwijderde historie, niet-gepubliceerde artefacten en privéarchieven.
De integratierepository is opnieuw gelezen nadat de eerste README was uitgebreid.

Historische links zijn kandidaatmetingen voor de integratie-agent. Controleer eerst broncommit,
model, browser, apparaat, selectie, niveaus en scoringsprotocol. Gebruik nooit hypotheses,
timings, logs of gekozen modellen als juiste antwoorden. Alle oude proefreeksen gelden als
ontwikkelmateriaal. Een latere score op dezelfde bron is geen onafhankelijke evaluatie.

## transcription

Whisper in browsers, streaming en CPU/WebGPU. [README op a891f583470084638c1050cd9057136f9eeac2f9](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/README.md). 69 bestanden.

- [fixtures.py](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/fixtures.py), [bench/groups.json](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/bench/groups.json), [bench/app.js](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/bench/app.js) — Acht smoke-opnamen, 42 losse clips en 16 vensters uit FLEURS. Tests en promptgroepen zijn eerder bekeken. TSV-veld 3 blijft letterlijk.
- [research/quality/corpus.py](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/research/quality/corpus.py), [research/quality/balance.py](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/research/quality/balance.py) — fleurs-paired en fleurs-balanced houden volgorde en grenzen bij. RMS op PCM16 wijkt licht af van float32. Ook 12 s stilte. Dialogue, overlap, noise, gate en cellar vereisen eigenaarsarchieven.
- [research/quality/score.py](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/research/quality/score.py), [research/quality/test_score.py](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/research/quality/test_score.py), [research/quality/run.py](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/research/quality/run.py), [research/quality/test_run.py](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/research/quality/test_run.py), [research/quality/report.py](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/research/quality/report.py), [research/quality/matrix.py](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/research/quality/matrix.py) — Scoring, protocolvoorbeelden, decoder en tellingen blijven bij uitvoering. Geen hypotheses als waarheid.
- [research/quality/stage.py](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/research/quality/stage.py), [docs/models.json](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/docs/models.json), [docs/precision-assets.json](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/docs/precision-assets.json), [research/load.js](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/research/load.js), [research/replay.py](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/research/replay.py) — Modeldownloads, concurrerende SmolLM-belasting en replay horen bij de runner.

Historische bronnen [docs/BENCHMARK-REPORT.md](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/docs/BENCHMARK-REPORT.md), [docs/quality/README.md](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/docs/quality/README.md), [docs/quality/INDEX.md](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/docs/quality/INDEX.md), [docs/quality/probes.json](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/docs/quality/probes.json), [docs/lab/browser-index.json](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/docs/lab/browser-index.json), [docs/lab/browser-quality.json](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/docs/lab/browser-quality.json), [docs/results.json](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/docs/results.json), [docs/parallel-result.json](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/docs/parallel-result.json)

Vijf lokale ZIP-gevallen ontbreken. Geen onafhankelijke hold-out of langdurige spontane spraak.

## audio-fusion

Tijdstempels en menging van lokale microfoons. [README op 6daa4dc4feeca9144a597feb6b330b07e4ca9e2f](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/README.md). 142 bestanden.

- [research/dutch/fetch.sh](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/dutch/fetch.sh), [research/dutch/check.py](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/dutch/check.py), [research/dutch/neural.py](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/dutch/neural.py) — Twee FLEURS dev-clips als fleurs-dutch. Vlaamse vl07332 en vl11949 lokaal geïnspecteerd, geen kopie. Geen Piper-gewichten of zinnen zonder expliciete toestemming.
- [research/table/fetch.sh](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/table/fetch.sh), [research/table/check.py](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/table/check.py), [research/table/esc.sha256](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/table/esc.sha256), [research/spatial/compare.py](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/spatial/compare.py), [research/blind/compare.py](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/blind/compare.py) — Zes LibriSpeech-bronnen en negen ESC-clips. Blind gebruikt dezelfde tafelparen 1, 3 en 4. Geen extra onafhankelijke gevallen.
- [research/generalization/check.py](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/generalization/check.py), [research/generalization/recognition.py](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/generalization/recognition.py), [research/methods/check.py](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/methods/check.py), [research/validation/heldout.py](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/validation/heldout.py) — 12 generalisatieclips, 4 low-clips en 6 eerder apart gehouden validatieclips als tuning. Bewaar volledige droge signalen.
- [research/party/scene.py](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/party/scene.py), [research/party/sweep.py](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/party/sweep.py), [research/party/encounter.py](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/party/encounter.py), [research/party/near.py](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/party/near.py) — Acht aanvullende lezers. Bewegende tafel en sweep zijn scenario’s, geen grondwaarheid. Optionele muziek uitgesloten.
- [research/score.py](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/score.py), [research/mix.mjs](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/mix.mjs), [research/neural/compare.py](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/neural/compare.py), [research/browser/sepformer.mjs](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/browser/sepformer.mjs) — eSpeak-scripts zonder algemene licentie blijven lokaal. SepFormer en Whisper zijn modellen.
- [diagnostics/long.mjs](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/diagnostics/long.mjs), [diagnostics/session-8h.jsonl](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/diagnostics/session-8h.jsonl) — clock-pair bewaart twee periodenpatronen met driftparameters. Geen sessielog.

Issues en PR’s [#2](https://github.com/hydra-mesh/audio-fusion/issues/2), [#1](https://github.com/hydra-mesh/audio-fusion/issues/1)

Historische bronnen [docs/BENCHMARK-REPORT.md](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/docs/BENCHMARK-REPORT.md), [docs/OVERLAP.md](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/docs/OVERLAP.md), [research/score.tsv](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/score.tsv), [research/overlap.tsv](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/overlap.tsv), [research/blind/README.md](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/blind/README.md), [research/browser/README.md](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/browser/README.md), [research/dutch/README.md](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/dutch/README.md), [research/generalization/README.md](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/generalization/README.md), [research/methods/README.md](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/methods/README.md), [research/neural/README.md](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/neural/README.md), [research/party/README.md](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/party/README.md), [research/spatial/README.md](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/spatial/README.md), [research/table/README.md](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/table/README.md), [research/validation/README.md](https://github.com/hydra-mesh/audio-fusion/blob/6daa4dc4feeca9144a597feb6b330b07e4ca9e2f/research/validation/README.md)

Geen fysieke ruimteopname, geen betrouwbare gezamenlijke WER. Twee Vlaamse takes alleen met eigen rechten. Historische renders zijn niet identiek aan room-pair.

## distributed-llm

Browserinferentie, notities en verdeling over apparaten. [README op dc2c15fbacc25d14fb24a1ca3b9050620eec1063](https://github.com/hydra-mesh/distributed-llm/blob/dc2c15fbacc25d14fb24a1ca3b9050620eec1063/README.md). 136 bestanden.

- [lab/corpus.mjs](https://github.com/hydra-mesh/distributed-llm/blob/dc2c15fbacc25d14fb24a1ca3b9050620eec1063/lab/corpus.mjs), [lab/README.md](https://github.com/hydra-mesh/distributed-llm/blob/dc2c15fbacc25d14fb24a1ca3b9050620eec1063/lab/README.md) — crd3-sizing herhaalt twee tokenisatiepilots zonder sprekers of annotaties. Alleen lokale tekst, zonder samenvattingsreferentie.
- [lab/cases.mjs](https://github.com/hydra-mesh/distributed-llm/blob/dc2c15fbacc25d14fb24a1ca3b9050620eec1063/lab/cases.mjs), [lab/revised.mjs](https://github.com/hydra-mesh/distributed-llm/blob/dc2c15fbacc25d14fb24a1ca3b9050620eec1063/lab/revised.mjs), [lab/detail.mjs](https://github.com/hydra-mesh/distributed-llm/blob/dc2c15fbacc25d14fb24a1ca3b9050620eec1063/lab/detail.mjs), [lab/score.mjs](https://github.com/hydra-mesh/distributed-llm/blob/dc2c15fbacc25d14fb24a1ca3b9050620eec1063/lab/score.mjs) — nl-scenes importeert zes scènes en een detailproef met feitlijsten uit aangeleverde bronnen. Promptvarianten zijn dezelfde gevallen. nl-facts bevat nieuwe synthetische vragen.
- [tests/scenarios.mjs](https://github.com/hydra-mesh/distributed-llm/blob/dc2c15fbacc25d14fb24a1ca3b9050620eec1063/tests/scenarios.mjs), [lab/layers.json](https://github.com/hydra-mesh/distributed-llm/blob/dc2c15fbacc25d14fb24a1ca3b9050620eec1063/lab/layers.json), [src/profile.ts](https://github.com/hydra-mesh/distributed-llm/blob/dc2c15fbacc25d14fb24a1ca3b9050620eec1063/src/profile.ts) — placement bewaart acht numerieke situaties en verwachte aantallen stages uit testasserties.
- [lab/fetch.py](https://github.com/hydra-mesh/distributed-llm/blob/dc2c15fbacc25d14fb24a1ca3b9050620eec1063/lab/fetch.py), [lab/models.json](https://github.com/hydra-mesh/distributed-llm/blob/dc2c15fbacc25d14fb24a1ca3b9050620eec1063/lab/models.json), [stage/fuzz.test.mjs](https://github.com/hydra-mesh/distributed-llm/blob/dc2c15fbacc25d14fb24a1ca3b9050620eec1063/stage/fuzz.test.mjs), [stage/weights/LICENSE](https://github.com/hydra-mesh/distributed-llm/blob/dc2c15fbacc25d14fb24a1ca3b9050620eec1063/stage/weights/LICENSE), [stage/README.md](https://github.com/hydra-mesh/distributed-llm/blob/dc2c15fbacc25d14fb24a1ca3b9050620eec1063/stage/README.md) — GGUF en MIT Stories-gewichten zijn modellen. Framefuzz en tokenreplay zijn uitvoertests. Geen modeluitvoer als referentie.

Historische bronnen [REPORT.md](https://github.com/hydra-mesh/distributed-llm/blob/dc2c15fbacc25d14fb24a1ca3b9050620eec1063/REPORT.md), [JOURNAL.md](https://github.com/hydra-mesh/distributed-llm/blob/dc2c15fbacc25d14fb24a1ca3b9050620eec1063/JOURNAL.md), [lab/paired-scores.md](https://github.com/hydra-mesh/distributed-llm/blob/dc2c15fbacc25d14fb24a1ca3b9050620eec1063/lab/paired-scores.md), [lab/quality.json](https://github.com/hydra-mesh/distributed-llm/blob/dc2c15fbacc25d14fb24a1ca3b9050620eec1063/lab/quality.json), [lab/recall.json](https://github.com/hydra-mesh/distributed-llm/blob/dc2c15fbacc25d14fb24a1ca3b9050620eec1063/lab/recall.json), [lab/detail.json](https://github.com/hydra-mesh/distributed-llm/blob/dc2c15fbacc25d14fb24a1ca3b9050620eec1063/lab/detail.json), [tests/README.md](https://github.com/hydra-mesh/distributed-llm/blob/dc2c15fbacc25d14fb24a1ca3b9050620eec1063/tests/README.md), [stage/README.md](https://github.com/hydra-mesh/distributed-llm/blob/dc2c15fbacc25d14fb24a1ca3b9050620eec1063/stage/README.md)

Geen vrije overdracht van Hydra-teksten. Geen echte sessiecontext of onafhankelijke Nederlandse evaluatie.

## peer-network

WebRTC, berichten, bestanden en audiotransport. [README op 417eb567d9d34809d522dd0add0045004a953e23](https://github.com/hydra-mesh/peer-network/blob/417eb567d9d34809d522dd0add0045004a953e23/README.md). 58 bestanden.

- [benchmarks/page.js](https://github.com/hydra-mesh/peer-network/blob/417eb567d9d34809d522dd0add0045004a953e23/benchmarks/page.js), [benchmarks/run.mjs](https://github.com/hydra-mesh/peer-network/blob/417eb567d9d34809d522dd0add0045004a953e23/benchmarks/run.mjs), [benchmarks/transports.js](https://github.com/hydra-mesh/peer-network/blob/417eb567d9d34809d522dd0add0045004a953e23/benchmarks/transports.js) — peer-frames bevat zes echoformaten, bulkblok, PCM-achtig pakket en mixed-echo. Volledige 100 MiB, herstel, transportkeuze en timing zijn runnerparameters.

Issues en PR’s [#1](https://github.com/hydra-mesh/peer-network/issues/1)

Historische bronnen [docs/BENCHMARK-REPORT.md](https://github.com/hydra-mesh/peer-network/blob/417eb567d9d34809d522dd0add0045004a953e23/docs/BENCHMARK-REPORT.md), [benchmarks/results/qualification.json](https://github.com/hydra-mesh/peer-network/blob/417eb567d9d34809d522dd0add0045004a953e23/benchmarks/results/qualification.json), [benchmarks/results/facade-final.json](https://github.com/hydra-mesh/peer-network/blob/417eb567d9d34809d522dd0add0045004a953e23/benchmarks/results/facade-final.json), [benchmarks/results/transport.json](https://github.com/hydra-mesh/peer-network/blob/417eb567d9d34809d522dd0add0045004a953e23/benchmarks/results/transport.json)

Geen herbruikbare WAN-traces. Geen live adressen, sessies of hosts.

## device-profiler

Lokale browsercapaciteit en begrensde metingen. [README op db0b7c611b1d6fe9c0fa213b931fc396cd3a56ed](https://github.com/hydra-mesh/device-profiler/blob/db0b7c611b1d6fe9c0fa213b931fc396cd3a56ed/README.md). 66 bestanden.

- [research/probes.mjs](https://github.com/hydra-mesh/device-profiler/blob/db0b7c611b1d6fe9c0fa213b931fc396cd3a56ed/research/probes.mjs), [research/matrix-worker.mjs](https://github.com/hydra-mesh/device-profiler/blob/db0b7c611b1d6fe9c0fa213b931fc396cd3a56ed/research/matrix-worker.mjs) — device-arrays bewaart 96² en 128² A/B-matrices en de nulvector van de affiene proef.
- [research/gpu-memory.mjs](https://github.com/hydra-mesh/device-profiler/blob/db0b7c611b1d6fe9c0fa213b931fc396cd3a56ed/research/gpu-memory.mjs), [research/run.mjs](https://github.com/hydra-mesh/device-profiler/blob/db0b7c611b1d6fe9c0fa213b931fc396cd3a56ed/research/run.mjs), [research/results.json](https://github.com/hydra-mesh/device-profiler/blob/db0b7c611b1d6fe9c0fa213b931fc396cd3a56ed/research/results.json) — Geheugenallocatie is een bewerking. Alleen link naar historische resultaten, geen onbewerkte logs.

Issues en PR’s [#1](https://github.com/hydra-mesh/device-profiler/issues/1)

Historische bronnen [docs/RESEARCH.md](https://github.com/hydra-mesh/device-profiler/blob/db0b7c611b1d6fe9c0fa213b931fc396cd3a56ed/docs/RESEARCH.md), [research/results.json](https://github.com/hydra-mesh/device-profiler/blob/db0b7c611b1d6fe9c0fa213b931fc396cd3a56ed/research/results.json)

Geen vergelijkbare echte laptop- of mobiele vloot. Software-GPU meet geen hardwarecapaciteit.

## brand

Visuele componenten en animaties. [README op fc4b5ad84215e67585f821b070301e70e9394fe8](https://github.com/hydra-mesh/brand/blob/fc4b5ad84215e67585f821b070301e70e9394fe8/README.md). 150 bestanden.

- [scripts/corpus.json](https://github.com/hydra-mesh/brand/blob/fc4b5ad84215e67585f821b070301e70e9394fe8/scripts/corpus.json), [scripts/model.js](https://github.com/hydra-mesh/brand/blob/fc4b5ad84215e67585f821b070301e70e9394fe8/scripts/model.js) — brand-actions leest de drie lokale regressiereeksen na hashcontrole.
- [scripts/load.js](https://github.com/hydra-mesh/brand/blob/fc4b5ad84215e67585f821b070301e70e9394fe8/scripts/load.js), [scripts/fuzz.js](https://github.com/hydra-mesh/brand/blob/fc4b5ad84215e67585f821b070301e70e9394fe8/scripts/fuzz.js), [scripts/exercise.js](https://github.com/hydra-mesh/brand/blob/fc4b5ad84215e67585f821b070301e70e9394fe8/scripts/exercise.js) — Parameters voor smoke, stress en endurance en seeds 42 en 0x48594452. DOM-gedrag en vormgeving blijven bij de library.

Historische bronnen [scripts/qualification.md](https://github.com/hydra-mesh/brand/blob/fc4b5ad84215e67585f821b070301e70e9394fe8/scripts/qualification.md), [scripts/capacity.md](https://github.com/hydra-mesh/brand/blob/fc4b5ad84215e67585f821b070301e70e9394fe8/scripts/capacity.md), [scripts/fuzz.md](https://github.com/hydra-mesh/brand/blob/fc4b5ad84215e67585f821b070301e70e9394fe8/scripts/fuzz.md)

Geen distributietoestemming voor de gedragsreeksen. Geen visuele referentiebeelden opgenomen.

## prompts

Opdrachten voor libraryreviews. [README op d5e3438c6100887470a2d4c51dbc92859900eade](https://github.com/hydra-mesh/prompts/blob/d5e3438c6100887470a2d4c51dbc92859900eade/README.md). 2 bestanden.

- [README.md](https://github.com/hydra-mesh/prompts/blob/d5e3438c6100887470a2d4c51dbc92859900eade/README.md), [library-review/README.md](https://github.com/hydra-mesh/prompts/blob/d5e3438c6100887470a2d4c51dbc92859900eade/library-review/README.md) — Procesdocumentatie, geen modelinvoer of uit te voeren instructies.

Geen benchmarkreferenties.

## integration-tests

Uitvoering en vergelijking. [README op 072cba10d989867a368492b4865579f43b1a14cb](https://github.com/hydra-mesh/integration-tests/blob/072cba10d989867a368492b4865579f43b1a14cb/README.md). 27 bestanden.

- [src/data.ts](https://github.com/hydra-mesh/integration-tests/blob/072cba10d989867a368492b4865579f43b1a14cb/src/data.ts), [src/fuse.ts](https://github.com/hydra-mesh/integration-tests/blob/072cba10d989867a368492b4865579f43b1a14cb/src/fuse.ts), [test/suite.ts](https://github.com/hydra-mesh/integration-tests/blob/072cba10d989867a368492b4865579f43b1a14cb/test/suite.ts), [examples/smoke.json](https://github.com/hydra-mesh/integration-tests/blob/072cba10d989867a368492b4865579f43b1a14cb/examples/smoke.json), [examples/room.json](https://github.com/hydra-mesh/integration-tests/blob/072cba10d989867a368492b4865579f43b1a14cb/examples/room.json), [examples/silence.json](https://github.com/hydra-mesh/integration-tests/blob/072cba10d989867a368492b4865579f43b1a14cb/examples/silence.json), [assets.sha256](https://github.com/hydra-mesh/integration-tests/blob/072cba10d989867a368492b4865579f43b1a14cb/assets.sha256) — Voorbeeld pint de eerste selectie. Tests maken tijdelijke WAV-bestanden. Configuraties, mocks en modelhashes blijven hier.

Historische bronnen [reports/README.md](https://github.com/hydra-mesh/integration-tests/blob/072cba10d989867a368492b4865579f43b1a14cb/reports/README.md), [reports/tiny.md](https://github.com/hydra-mesh/integration-tests/blob/072cba10d989867a368492b4865579f43b1a14cb/reports/tiny.md), [reports/tiny.json](https://github.com/hydra-mesh/integration-tests/blob/072cba10d989867a368492b4865579f43b1a14cb/reports/tiny.json)

Bij inspectie alleen transcriptie en audio-fusion in de datalezer.

## hydra

Coördinatie, issue over bevestigde context. [README op d83122f63f087cba23ec674ba024b6b8b34c205a](https://github.com/hydra-mesh/hydra/blob/d83122f63f087cba23ec674ba024b6b8b34c205a/README.md). 1 bestanden.

- [README.md](https://github.com/hydra-mesh/hydra/blob/d83122f63f087cba23ec674ba024b6b8b34c205a/README.md) — Alleen README, geen invoer.

Issues en PR’s [#1](https://github.com/hydra-mesh/hydra/issues/1)

Geen brondata op deze revisie.

## model-cache

Modelcache volgens naam. [README op d83e366f766b348d4b4520dd0b3e18b53cd81489](https://github.com/hydra-mesh/model-cache/blob/d83e366f766b348d4b4520dd0b3e18b53cd81489/README.md). 1 bestanden.

- [README.md](https://github.com/hydra-mesh/model-cache/blob/d83e366f766b348d4b4520dd0b3e18b53cd81489/README.md) — Alleen README, geen invoer.

Geen brondata op deze revisie.

## workload-scheduler

Taakverdeling volgens naam. [README op f1e854e81617ecef71ad3d1d03cf4f8da4e0fb86](https://github.com/hydra-mesh/workload-scheduler/blob/f1e854e81617ecef71ad3d1d03cf4f8da4e0fb86/README.md). 1 bestanden.

- [README.md](https://github.com/hydra-mesh/workload-scheduler/blob/f1e854e81617ecef71ad3d1d03cf4f8da4e0fb86/README.md) — Alleen README, geen invoer.

Geen brondata op deze revisie.

## benchmark-data

Deze collectie vóór inrichting. [README op fe23693839469aabdc6cf4fe5049e8984c37afe1](https://github.com/hydra-mesh/benchmark-data/blob/fe23693839469aabdc6cf4fe5049e8984c37afe1/README.md). 1 bestanden.

- [README.md](https://github.com/hydra-mesh/benchmark-data/blob/fe23693839469aabdc6cf4fe5049e8984c37afe1/README.md) — Alleen README, geen invoer.

Geen brondata op deze revisie.

## Nog niet beschikbaar

| Bron | Afgebakende gevallen | Reden |
|---|---:|---|
| transcription | 5 | dialogue, overlap, noise, gate en cellar vereisen lokale eigenaarstests |
| audio-fusion | 2 | bij de Vlaamse bronnen vl07332 en vl11949 verschillen de rechtenvermeldingen |
| distributed-llm | 7 | nl-scenes vereist eigen toegestane bronbestanden |
| brand | 3 | brand-actions 1.0.0 vereist een eigen toegestane kopie van scripts/corpus.json |

De laatste tien gevallen staan als lokale import in de catalogus. De eerste zeven staan
alleen in de inventaris. Deze aantallen gaan over geïdentificeerde invoergevallen.
Optionele muziek, modellen, toekomstige corpora en combinaties van akoestische parameters
zijn niet als afzonderlijke geblokkeerde gevallen meegeteld.
Zie ook [lokale aanlevering en voorwaarden](../data/README.md#grenzen).
