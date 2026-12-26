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

[Catalogus](catalog.json) · [Inventaris](inventory/README.md) · [Bronindex](inventory/inventory.json) ·
[Catalogusschema](schemas/catalog.schema.json) · [Manifestschema](schemas/manifest.schema.json) ·
[Brondigests](sources.json) · [Gebruik en herkomst](#contract-en-herkomst)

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

## Contract en herkomst

Gebruik als datasetroot de checkout met [catalog.json](catalog.json).
Een verwijzing bestaat uit de volledige Git-SHA, id, versie en SHA-256 van het
ongewijzigde manifest inclusief afsluitende newline. De validator drukt de laatste
drie waarden en het pad af. Voor de eerste gepubliceerde proef werkt bijvoorbeeld

```sh
git clone https://github.com/hydra-mesh/benchmark-data.git
cd benchmark-data
git checkout --detach 7cda989cf66093f63bf5edc0386a76bc1dc09055
python3 dataset.py fleurs-smoke 1.0.0
```

De manifesthash is `fdfdfe1bbe45c0cb96ce50efa3b6b3d5ddb5c20995e22d074d5f924b314826b0`.
De eerste commit bevat alleen de korte set. Gebruik voor alle andere sets een latere vastgepinde commit.
Pin ook de runner. De versie van de software is geen datasetversie.

### Contract v1

[Catalogus](schemas/catalog.schema.json) en [manifest](schemas/manifest.schema.json)
gebruiken JSON Schema 2020-12. De sleutel is het paar id en version. Het manifestpad
vertrekt bij de root. Alle bestandsnamen vertrekken bij de manifestmap. Gebruik relatieve
POSIX-paden zonder links, lege segmenten of bovenliggende mappen. Controleer bytes en
SHA-256 vóór decodering. Een ontbrekend of onleesbaar bestand is een fout.
Een expliciete null-referentie betekent dat een referentiegebaseerde score zoals WER ontbreekt.
UTF-8-referenties zijn bronmateriaal. Modelleer normalisatie en scoring in de runner.

`origins` bevat alle oorspronkelijke bronnen van een geval, ook bij combinatie, compressie,
gain en simulatie. De validator vergelijkt deze sleutels en invoerhashes over de hele catalogus.
Gebruik dezelfde split voor verwante gevallen. Dubbele bron-IDs uit onderzoeksprojecten zijn
samengevoegd. Gelijke bestanden kunnen in afzonderlijke lokaal voorbereide datasets terugkomen
om iedere manifestmap zelfstandig leesbaar te houden. Geen set in v1 is een blinde evaluatie.
Beperk tuning tot ontwikkeling en reserveer nieuwe, gescheiden bronnen voor evaluation.

### Spraak en simulaties

* `speech-transcription` heeft één opname. `audio-fusion` heeft hier twee sporen in vaste
  microfoonvolgorde. WAV is mono PCM16. De duur in seconden is samples gedeeld door sampleRateHz.
  startSample is de positie van het eerste sample op de gedeelde 16 kHz-tijdas.
  De bronidentiteiten bij FLEURS zijn bestandsnummers, geen persoonsidentiteiten.
  De tabel geeft een geslachtslabel, geen stabiele spreker-ID.
* [FLEURS](https://huggingface.co/datasets/google/fleurs/tree/70bb2e84b976b7e960aa89f1c648e09c59f894dd)
  van Conneau et al. (2022), Google, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
  De exacte partitie en onbewerkte WAV-hash staan bij de losse opname.
  Bronpaden zijn data/locale/partition.tsv en data/locale/audio/partition.tar.gz.
  Groepen zijn aaneengesloten zonder tussenruimte, in de volgorde van origins.
  segments telt samples per deel. Verbind de ruwe transcripties met één spatie.
  De eerste twee groepen per taal zijn eerder gebruikt voor niveaukeuzes.
  De afzonderlijke balanced-variant schaalt elk PCM16-deel naar RMS 0,02 van volle schaal
  en rondt opnieuw af. Historisch werd float32 vóór kwantisatie gebruikt.
  Resultaten zijn daardoor en door tekstnormalisatie niet zonder meer vergelijkbaar.
* [LibriSpeech](https://www.openslr.org/12/), Vassil Panayotov et al., CC BY 4.0.
  Zie SPEAKERS.TXT in het bronarchief voor credits. De id geeft lezer, hoofdstuk en uiting.
  dev-clean FLAC is zonder gain of knippen gedecodeerd. Tekst komt uit het bijbehorende
  trans.txt-bestand zonder de identificatieprefix. De SHA van het archief dient als revisie.
* room-pair is een nieuwe simulatie uit de eerste twee geselecteerde Nederlandse smoke-bronnen
  in de volgorde van origins. A start op 0, B op 4000 samples. Microfoon 0 ontvangt
  ¾ A en ¼ B met 24 extra samples vertraging voor B. Microfoon 1 ontvangt ¼ A met 32 samples
  vertraging en ¾ B. Vul met nullen en rond omlaag. Beide tracks starten op sample 0.
  De stoellabels beschrijven posities. Er is geen gevalideerde woordvolgorde bij overlap.
  Schakel in de integratierunner secondTrack uit om een derde spoor te voorkomen.
* Bij clock-pair zijn de periodes 256 en 512 samples. Herhaal de blokken van 320 samples
  met tijdstap 20 ms maal (1 + ppm/1000000) voor de klokproef. De bestanden zelf zijn synchroon.
  De taalvelden bij stilte en driehoeksgolven zijn alleen voor routering.
* `environmental-audio` bewaart de originele 44,1 kHz WAV-bestanden van
  [ESC-50, Karol J. Piczak](https://github.com/karolpiczak/ESC-50/tree/33c8ce9eb2cf0b1c2f8bcf322eb349b6be34dbb6).
  Gebruik alleen niet-commercieel, met [CC BY-NC 3.0 en de individuele credits](https://github.com/karolpiczak/ESC-50/blob/33c8ce9eb2cf0b1c2f8bcf322eb349b6be34dbb6/LICENSE).
  Geen muziek of historische mengsels toegevoegd.

### Tekst, apparaten en netwerk

* `text-sizing` gebruikt [CRD3](https://github.com/RevanthRameshkumar/CRD3/tree/7fd4515eea411f0f9c5d0a03a8b6b8b2da464e81),
  Rameshkumar & Bailey (ACL 2020), Critical Role, CRTranscript en Critical Role Wiki,
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). De lokale afleiding valt onder
  dezelfde voorwaarden. Voeg UTTERANCES samen zonder sprekerlabels, verwijder blokhaken met inhoud
  en normaliseer witruimte. C1E114 bevat 40388 woorden en C2E012 bevat er 39716.
* `question-answering` gebruikt originele Nederlandse UTF-8-vragen en korte antwoorden.
  `scene-facts` heeft UTF-8-invoer met een JSON-feitenlijst of twee lijsten compact en full.
  Een lege lijst betekent geen nieuw feit. De prompt is geen onderdeel van de referentie.
* `layer-placement` geeft per gebeurtenis een JSON-object met contextlengte in tokens,
  apparaten als [budget MiB, ms per laag, grensvertraging ms], modelafmetingen in bytes
  en extra reserve. De referentie is het verwachte aantal stages, nul bij onvoldoende geheugen.
  De acht gebeurtenissen staan op volgorde. Dit zijn testasserties uit tests/scenarios.mjs.
* `device-arrays` levert row-major little-endian float64-matrices A en B volgens
  (index modulo 17)/17 en (index modulo 19)/19 of 4096 uint32-nullen.
  `network-frames` levert per geval één blok met typebyte, big-endian uint32 nummer 1,
  gevolgd door (31 × offset + 17) modulo 256. Type 4 heeft op offset 5 een vaste
  float64-tijd 0 en 640 bytes synthetische inhoud. Types 1, 3 en 6 zijn echo, bulk en mixed.
* `ui-actions` bevat per bestand een JSON-lijst van [operatie, slot, id, bits, vertraging]
  voor het DOM-model uit brand. Geen schermafbeeldingen of apparaatlogs.

### Grenzen en toevoegen

De vijf eigenaarstests vereisen synthetic.zip en Hydra-Vlaamse-proeven.zip.
Volg uitsluitend lokaal met toestemming de [oorspronkelijke instructies](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/docs/quality/README.md).
De Vlaamse opnamen vl07332 en vl11949 komen uit de
[Parquet-port](https://huggingface.co/datasets/fibleep/flemish-mozilla-common-voice/tree/7c0dc761e69b4f058514b07fbcf6324d673ab9d3).
De kaart noemt MPL-2.0, de oorspronkelijke bron CC0. Alleen lokaal na rechtencontrole
via research/dutch/check.py. De testpartitie is gecontroleerd tegen SHA-256
`a34e10ff316713b5cd4a5ab9e3a38c33a74cc58961b56f4a06f755a7b19d7810`.
Zie de [inventaris](inventory/README.md) voor de overige onderzoeksvarianten.

1. Kies een nieuwe id of versie en maak data/id/version/manifest.json. Laat gepubliceerde
   versies intact. Leg taak, bron, revisie, toestemming, credits, afleidingen en splits vast.
2. Voeg de verwijzing toe aan catalog.json. Gebruik kleine gecontroleerde bestanden of
   external met een eigen recept in prepare.py en digests in sources.json. Negeer lokale
   payloads in Git. Voeg taakregels, negatieve tests en documentatie toe.
3. Controleer eerst `python3 dataset.py` en `python3 -m unittest -v`.
   Installeer jsonschema 4.26.0 voor de extra schematest. Herhaal de voorbereiding op
   een schone checkout. De workflow Collection heeft ook een handmatige externe controle.
4. Gebruik de root alleen in ontwikkel- of integratietests. Geef de integratie-agent de SHA,
   id, versie, split en manifesthash. De runner beheert scores, meetprotocollen en modellen.
