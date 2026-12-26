# benchmark-data

Versioned benchmark inputs. From a pinned checkout with Python 3.10+ run

    python3 dataset.py fleurs-smoke 1.0.0

Use the checkout as local catalog root. Paths in each manifest resolve beside it.
Pin the commit, version and printed manifest SHA-256. No runtime dependency.
Scores and runners belong in [integration-tests](https://github.com/hydra-mesh/integration-tests).

Eight real test recordings (4 Dutch and 4 US English) from
[Google FLEURS](https://huggingface.co/datasets/google/fleurs/tree/70bb2e84b976b7e960aa89f1c648e09c59f894dd),
Conneau et al. (2022), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Selection from [transcription](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/fixtures.py).
Previously benchmarked, reserved for smoke checks. Literal UTF-8 raw transcription
(TSV column 3, not the normalized column 4 used in the original demo).
Float32 converted to mono 16 kHz PCM16 by rounding ×32768 and saturating,
without gain changes, trimming or resampling. No speaker identities supplied.

## Collectie v1

[Catalogus](catalog.json) · [Inventaris](docs/inventory.md) · [Bronindex](docs/inventory.json) ·
[Catalogusschema](schemas/catalog.schema.json) · [Manifestschema](schemas/manifest.schema.json) ·
[Brondigests](sources.json) · [Gebruik en herkomst](docs/protocol.md)

Elke rij heeft versie `1.0.0`. De omvang telt de uitgepakte invoer en referenties in bytes.
Er zijn 36 gevallen in Git en 131 lokaal voor te bereiden. Een venster, de losse delen en de
volumevariant tellen afzonderlijk. Dit zijn geen onafhankelijke steekproeven.

| Dataset | Gevallen | Bytes | Beschikbaarheid en inhoud |
|---|---:|---:|---|
| [fleurs-smoke](data/fleurs-smoke/1.0.0/manifest.json) |8|2155592|Git · 67,32 s NL/EN, eerder gebruikt |
| [fleurs-dutch](data/fleurs-dutch/1.0.0/manifest.json) |2|249806|Git · NL dev, 7,8 s tuning |
| [silence](data/silence/1.0.0/manifest.json) |1|384044|Git · 12 s stiltesignaal |
| [fleurs-paired](data/fleurs-paired/1.0.0/manifest.json) |58|25011570|Download · 42 clips en 16 vensters, samen 390,58 s unieke tijd |
| [fleurs-balanced](data/fleurs-balanced/1.0.0/manifest.json) |16|12505226|Afgeleid van paired · RMS 0,02 per segment |
| [libri-readers](data/libri-readers/1.0.0/manifest.json) |36|6681558|Download · EN dev-clean, 208,66 s |
| [room-pair](data/room-pair/1.0.0/manifest.json) |1|414936|Git · 2 gesimuleerde microfoons, elk 6,482 s |
| [clock-pair](data/clock-pair/1.0.0/manifest.json) |1|10328|Git · 2 herhaalbare cycli van 160 ms |
| [esc-room](data/esc-room/1.0.0/manifest.json) |9|3969396|Download · 45 s achtergrondgeluid, alleen niet-commercieel |
| [nl-facts](data/nl-facts/1.0.0/manifest.json) |3|272|Git · synthetische Nederlandse vragen |
| [placement](data/placement/1.0.0/manifest.json) |8|4362|Git · numerieke scenario’s voor laagverdeling |
| [crd3-sizing](data/crd3-sizing/1.0.0/manifest.json) |2|423057|Download · Engelse lengteproeven |
| [nl-scenes](data/nl-scenes/1.0.0/manifest.json) |7|1316|Eigen bron · synthetische scènes en doelgegevens |
| [peer-frames](data/peer-frames/1.0.0/manifest.json) |9|359053|Git · binaire transportinvoer |
| [device-arrays](data/device-arrays/1.0.0/manifest.json) |3|425984|Git · matrices en nulvector |
| [brand-actions](data/brand-actions/1.0.0/manifest.json) |3|215|Eigen bron · DOM-regressiereeksen |

## Voorbereiden

Voer opdrachten uit in de root. Gebruik een vertrouwde, vastgepinde checkout.
`python3 dataset.py` controleert alle metadata en de ingebedde bestanden offline.
`python3 dataset.py ID 1.0.0` vereist ook alle bestanden van de gekozen set.
`python3 prepare.py ID 1.0.0` bouwt één set opnieuw en controleert alle bytes.
Gebruik curl en voor LibriSpeech ook ffmpeg. De geselecteerde FLEURS-testarchieven
zijn samen 449 MB, dev is 75 MB en dev-clean is 338 MB. Alleen benodigde partities
worden tijdelijk opgehaald. Archieven worden sequentieel gelezen. Alleen geselecteerde
bestanden worden naast het manifest klaargezet. De testarchieven zijn gedeeld door beide talen.

```sh
python3 prepare.py fleurs-paired 1.0.0
python3 prepare.py fleurs-balanced 1.0.0
python3 prepare.py libri-readers 1.0.0
python3 prepare.py crd3-sizing 1.0.0
```

Alleen bij toegestaan niet-commercieel gebruik geldt `python3 prepare.py esc-room 1.0.0`.
Gebruik voor de volgende bronnen alleen eigen toegestane checkouts op de SHA van het manifest.
De import leest tekst als gegevens en controleert eerst de bronhash.

```sh
python3 prepare.py nl-scenes 1.0.0 ../distributed-llm/lab
python3 prepare.py brand-actions 1.0.0 ../brand/scripts
```

Deze lokale bestanden zijn uitgesloten van Git. Deel geen voorbereide map zonder de
bronvoorwaarden te controleren. Er is geen overkoepelende licentie voor derdenmateriaal.
