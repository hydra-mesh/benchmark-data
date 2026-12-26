# @hydra-mesh/benchmark-data

Laad gecontroleerde testgegevens vanuit TypeScript. Gebruik de package als
ontwikkelafhankelijkheid in een Hydra-library. De [integratierunner](https://github.com/hydra-mesh/integration-tests)
beheert modellen, snelheidsmetingen en scores.

## Een opname testen

Installeer met Git en Node.js 24. Het pakket bevat de gebouwde ES-modules en TypeScript-declaraties.

```sh
npm install -D git+https://github.com/hydra-mesh/benchmark-data.git
```

```ts
import { loadSpeech } from '@hydra-mesh/benchmark-data'

const [clip] = await loadSpeech({ language: 'nl', limit: 1 })
console.log(clip.id, clip.pcm.length / clip.sampleRateHz, clip.reference)
```

Zonder argumenten geeft `loadSpeech()` acht echte FLEURS-opnamen terug, vier per taal.
De mono PCM staat in een `Float32Array` op 16 kHz. De referentie is de letterlijke
UTF-8-tekst of `null`. De korte set zit in de package en werkt offline.

### Streaming naar transcription

Het [streamingcontract van transcription](https://github.com/hydra-mesh/transcription/blob/210523beb063ac708adeb491ec1c7e2ee0f71ce7/research/streaming/contract.ts)
beschrijft een geconfigureerde `StreamingRecognizer`. Op deze revisie is er nog geen
runtime-export. Onderstaand voorbeeld gebruikt een reeds beschikbare `recognizer`.

```ts
const resume = { epoch: clip.id, nextSample: 0, nextSequence: 0 }
const input = clip.frames({ epoch: resume.epoch, fromSample: resume.nextSample })
for await (const event of recognizer.transcribe(input, { resume })) {
  if (event.kind === 'interrupted') throw new Error(event.reason)
  console.log(event.segments)
}
```

Elke aanroep van `frames()` maakt een nieuwe asynchrone iterator. Hij levert per verzoek
320 samples (20 ms), met een eventueel korter laatste frame. De consument bepaalt het tempo.
Gebruik `frameSamples`, `signal` en `fromSample` voor andere blokgroottes, annulering en hervatten.

### Externe en andere datasets

```ts
import { loadDataset, loadSpeech, decode } from '@hydra-mesh/benchmark-data'

const [windowNL] = await loadSpeech('fleurs-paired', { caseId: 'nl1' })
const { cases: [room] } = await loadDataset('room-pair')
const [left, right] = room.tracks
const { cases: [question] } = await loadDataset('nl-facts')
console.log(windowNL.reference, left.startSample, right.startSample)
console.log(decode(question.inputs[0]), question.reference)
```

* `listDatasets()` geeft id, versie en manifestpad. `loadDataset(id, options)` geeft
  het volledige manifest, `manifestSha256` en de geselecteerde `cases`. Elk geval heeft
  invoerbytes, geordende audiotracks, de referentie en de oorspronkelijke metadata.
  `frames(track)` werkt ook voor een afzonderlijk 16 kHz-microfoonspoor.
* Selecteer met `version` (standaard `1.0.0`), `language`, `split`, `caseId` en `limit`.
  Een lege selectie geeft een fout. Geef `manifestSha256` mee om de pin af te dwingen.
* Node leest uit de package of een vertrouwde checkout in `root`. Ontbrekende externe
  invoer wordt op aanvraag opgehaald en gecontroleerd. De cache bevat bronarchieven en
  afgeleide bestanden op SHA-256 onder `~/.cache/hydra-mesh/benchmark-data`. Kies een andere
  map met `cacheDir`, blokkeer netwerk met `offline: true` of annuleer met `signal`.
  De eerste aanvraag voor nl1 haalt circa 159 MB op. Andere Nederlandse gevallen kunnen
  hetzelfde archief hergebruiken. LibriSpeech gebruikt een dynamisch geladen WASM-decoder.
* Gebruik `sourceDir` voor de eigen bronnen van nl-scenes en brand-actions 1.0.0. De API voert
  geen aangeleverde scripts uit en bewaart deze afleidingen buiten de gedeelde cache.
  Alleen voor toegestaan niet-commercieel gebruik kun je ESC-50 ophalen met `nonCommercial: true`.
* `prepareDataset(id, { root })` schrijft de geselecteerde bestanden naast het manifest voor
  de integratierunner of een lokale testserver. `validateDataset(id, { root })` vereist de
  lokale bestanden. `validateCollection()` controleert alle metadata en de ingebedde data.

### Browser

Serveer in de testomgeving `catalog.json`, de manifesten en de benodigde bestanden onder
één URL met dezelfde mappenstructuur. Gebruik HTTPS of localhost. Bereid externe bestanden
in de Node-testopstelling voor met `prepareDataset` en serveer alleen toegestane bestanden.
De browser haalt de geselecteerde bestanden op en controleert ze met Web Crypto.

```ts
import { loadSpeech } from '@hydra-mesh/benchmark-data/browser'

const [clip] = await loadSpeech({ root: '/fixtures/', language: 'en', limit: 1 })
```

Bij direct gebruik van `dist/browser.js` naast de collectie is `root` optioneel.
De browsermodule bevat geen Node-imports. De download- en schrijf-API voor bronarchieven draait in Node.

## Collectie v1

[Catalogus](catalog.json) · [Inventaris](inventory/README.md) · [Bronindex](inventory/inventory.json) ·
[Catalogusschema](schemas/catalog.schema.json) · [Manifestschema](schemas/manifest.schema.json) ·
[Brondigests](sources.json) · [Gebruik en herkomst](#contract-en-herkomst)

Elke rij zonder versienummer heeft versie `1.0.0`. De omvang telt de uitgepakte invoer en referenties in bytes.
Er zijn 84 gevallen in Git en 3527 lokaal voor te bereiden. Een venster, de losse delen en de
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
| [words-nl](data/words-nl/1.0.0/manifest.json) |1|5104598|Download · OpenTaal |
| [words-en](data/words-en/1.0.0/manifest.json) |1|3618488|Download · CMUdict |
| [storage-boundary](data/storage-boundary/1.0.0/manifest.json) |4|786445|Git · opslag rond 256 KiB |
| [worker-shares](data/worker-shares/1.0.0/manifest.json) |4|169|Git · werkverdeling |
| [brand-actions 1.1.0](data/brand-actions/1.1.0/manifest.json) |3|215|Git · MIT-versie van dezelfde regressies |
| [tabletop-lines](data/tabletop-lines/1.0.0/manifest.json) |4|193769|Git · spelzinnen uit losse woorden |
| [tabletop-noise](data/tabletop-noise/1.0.0/manifest.json) |3|544132|Git · hond, ventilator en dobbelstenen |
| [tabletop-room](data/tabletop-room/1.0.0/manifest.json) |1|640144|Git · twee microfoons met alle geluiden |
| [tabletop-variants](data/tabletop-variants/1.0.0/manifest.json) |5|3200496|Offline generatie · controlecondities |
| [tabletop-notes](data/tabletop-notes/1.0.0/manifest.json) |8|1340|Git · spelfeiten uit tekst |
| [fleurs-room](data/fleurs-room/1.0.0/manifest.json) |4|9258318|Offline generatie · langere NL- en EN-fragmenten |
| [dnd-originals](data/dnd-originals/1.0.0/manifest.json) |7|1931888622|Download · volledige MP3-opnamen |
| [dnd-live](data/dnd-live/1.0.0/manifest.json) |70|268803080|Download · echte speelsessies, korte fragmenten |
| [dnd-long](data/dnd-long/1.0.0/manifest.json) |5|288000220|Download · echte speelsessies, duurtest |
| [crd3-sessions](data/crd3-sessions/1.0.0/manifest.json) |159|43703458|Download · gespreksbeurten met sprekerlabels |
| [ami-array](data/ami-array/1.0.0/manifest.json) |24|9690665|Download · echte tafelopnamen met twee arraykanalen |
| [ami-headsets](data/ami-headsets/1.0.0/manifest.json) |24|9690665|Download · dezelfde momenten via twee headsets |
| [ami-meetings](data/ami-meetings/1.0.0/manifest.json) |3|217215920|Download · volledige tweesporenopnamen |
| [mls-nl](data/mls-nl/1.0.0/manifest.json) |1152|551834686|Download · Nederlandse voorleesfragmenten, zes lezers |
| [mls-nl-4626](data/mls-nl-4626/1.0.0/manifest.json) |973|468524879|Download · vervolg, boek 4626 |
| [mls-nl-3991](data/mls-nl-3991/1.0.0/manifest.json) |950|450490106|Download · vervolg, boek 3991 |
| [living-room-ir](data/living-room-ir/1.0.0/manifest.json) |21|538524|Git · berekende woonkamerimpulsen |
| [dnd-living-room](data/dnd-living-room/1.0.0/manifest.json) |14|108237976|Lokale simulatie · 7 echte D&D-fragmenten, elk twee microfoonparen |
| [tabletop-living-room](data/tabletop-living-room/1.0.0/manifest.json) |4|2765248|Offline simulatie · twee spelers met en zonder bijgeluiden |

## Een woonkamer met vier toestellen

Maak een lokale luisterproef met `node examples/listen.ts` na `npm ci`.
Open het gegenereerde `living-room.html` in een browser. Kies een scène en klik tijdens
het afspelen op een ander toestel. De eerste scène gebruikt 15–30 s van `tko-01`
en biedt ook de oorspronkelijke monomix aan. De andere scènes laten de twee posities
van de spelers horen. De pagina bevat de audio en werkt na generatie offline.

Voor eigen tests kun je elk 16 kHz-monospoor door de woonkamer laten klinken.

```ts
import {
  loadDataset, loadSpeech, simulateLivingRoom, livingRoomBlocks,
} from '@hydra-mesh/benchmark-data'

const bank = await loadDataset('living-room-ir')
const [clip] = await loadSpeech('dnd-live', { caseId: 'tko-01' })
const tracks = simulateLivingRoom([{ track: clip }], bank)
for (const track of tracks) console.log(track.device, track.pcm.length)

// Voor lange invoer kan de uitvoer ook blok voor blok worden verwerkt.
for (const group of livingRoomBlocks([{ track: clip }], bank)) {
  console.log(group[0].startSample, group.length)
}
```

| Toestel bij één bron | Richting | Afstand | Respons | Profiel |
|---|---:|---:|---|---|
| laptop-left | −90° | 1,4 m | IR01 | laptop |
| phone-right | +90° | 1,4 m | IR07 | phone |
| laptop-back | −30° | 2,4 m | IR10 | laptop |
| phone-back | +30° | 3,4 m | IR19 | phone |

Het derde argument accepteert een eigen lijst van `{ id, profile, response }`.
Kies `flat` om zonder toestelfilter te vergelijken. De twee andere profielen
gebruiken een hoog- en laagdoorlaat op respectievelijk 95/7200 Hz en 180/5200 Hz.
Het telefoonprofiel heeft bovendien een versterking van 1,3 en zachte begrenzing.
Deze vereenvoudigde filters zijn niet op specifieke merken of modellen gemeten.
Iedere bron kan een eigen `gain`, `track.startSample` en `paths` krijgen.
`paths` koppelt een toestel-ID aan een afwijkende impulsrespons voor die bron.
De [convolutie](src/living-room.ts) telt de bronnen per toestel op vóór filtering
en houdt 12.799 extra samples voor de uitklank. De blokken zijn geschikt voor
offline voorbereiding. Ze gebruiken één klok zonder drift of netwerkverlies.

### Vaste scenario’s voor audio-fusion

Bij `dnd-living-room` komt het eerste fragment van twee minuten uit elk van
de zeven opnamen van `dnd-live`. Bijvoorbeeld `tko-01-near` en `tko-01-back`
vormen samen vier gelijktijdige sporen. Elk paar bevat eerst de laptop en dan
de telefoon. De invoer is een bestaande monomix met eigen nagalm, afgespeeld
vanuit één virtueel punt. De simulatie kan afzonderlijke spelers daarin niet
lokaliseren. Alle gevallen blijven in tuning en hebben geen WER-referentie.

Bij `tabletop-living-room` simuleren `quiet-near` en `quiet-back` twee
spelers met de losse opnamen van `tabletop-lines`. De linker laptop ligt
akoestisch op 1,4 m van A en 3,4 m van B. Voor de rechter telefoon geldt
het omgekeerde. De achterste toestellen gebruiken afstanden van 2,4 en 3,4 m.
`busy-near` en `busy-back` voegen dobbelstenen, een ventilator en geblaf toe.
De [bronpaden](src/lounge.ts) zijn benaderingen op het rooster van 21 responsen.
Dezelfde tekst hoort bij alle vier de gevallen. Tel de paren niet dubbel als
onafhankelijke waarnemingen.

```sh
npm run data -- tabletop-living-room 1.0.0
npm run data -- dnd-living-room 1.0.0
```

### Herkomst van de impulsresponsen

Axel Ahrens en Kasper Duemose Lund, [A room acoustics model and simulated
impulse responses of a living room](https://doi.org/10.11583/DTU.9746324.v1),
DTU 2019, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
ODEON simuleerde zeven bronhoeken per afstand bij één ontvanger. De
64 AVIL-luidsprekerkanalen per respons representeren ruimtelijke weergave.
De [omzetter](src/impulses.ts) sommeert deze kanalen als monobenadering en
hersampelt met een gecentreerd filter van 48 naar 16 kHz met behoud van de
overdrachtsversterking. De posities worden bij weergave gebruikt als virtuele
ontvangerposities rond één bron. Dit is een benadering vanwege de richtwerking
van de oorspronkelijke bron. Er is geen afzonderlijke volumenormalisatie.
De [21 WAV-bestanden](data/living-room-ir/1.0.0/manifest.json) bevatten elk
800 ms. Met `npm run rebuild -- living-room-ir 1.0.0` controleer je de
afleiding tegen het oorspronkelijke archief van 52,6 MB. Voor de speelsessies
en losse geluiden blijven ook de hieronder beschreven licenties gelden.

## Echte microfoons en Nederlandse spraak

```ts
import { loadDataset, loadSpeech } from '@hydra-mesh/benchmark-data'

const [nl] = await loadSpeech('mls-nl', { caseId: '3798_4727_000006' })
console.log(nl.pcm.length, nl.reference)

for (const id of ['ami-array', 'ami-headsets']) {
  const { cases: [clip] } = await loadDataset(id, { caseId: 'ES2004a-01' })
  console.log(clip.metadata.inputs.map(f => f.channel), clip.reference)
  const [first, second] = clip.tracks
  console.log(first.startSample, second.startSample)
}
```

### AMI Meeting Corpus

In drie Engelstalige ontwerpvergaderingen speelden vier deelnemers per groep
een rol in een productteam. Hun echte gesprekken zijn gelijktijdig opgenomen
via tafelmicrofoons en headsets. De drie volledige opnamen in `ami-meetings`
duren samen 56 minuten en 34 seconden. Het zijn geen D&D-sessies.

* Dezelfde case-ID in `ami-array` en `ami-headsets` selecteert hetzelfde interval.
  Vergelijk per moment beide sporen en het resultaat van audio-fusion.
  De 24 momenten zijn uitsneden van de drie langere opnamen. Alle varianten blijven
  in evaluation. De [import](src/meetings.ts) behoudt PCM16 op 16 kHz zonder
  niveaucorrectie. `sourceStartSample` ligt op de oorspronkelijke tijdas. Binnen
  een uitsnede starten beide kanalen op nul.
* `inputs[].channel` geeft de bronvolgorde. Array1-01 en Array1-05 behoren tot
  één microfoonarray. De headsetkanalen 0–3 horen bij A–D binnen die vergadering.
  Bij solospraak is de tweede headset van een andere deelnemer. De kanalen zijn
  numeriek gesorteerd. In ES2004a-02 heeft de headset van de andere deelnemer
  meer energie over het hele fragment. Bewaar dit verschil bij tests.
* Bij de 16 gevallen met `condition: "solo"` geeft `speaker` de spreker aan.
  De referentie komt uit de handmatige woordannotaties, zonder leestekenelementen,
  met één spatie tussen tokens. `wordSamples` geeft per token [begin, einde]
  relatief aan de uitsnede. De tijdaanduidingen volgen de nauwkeurigheid van de
  annotaties. Bij acht gevallen met `condition: "overlap"` geeft `wordActivity`
  per woord [spreker, begin, einde]. Overlap en volledige vergaderingen hebben
  geen lineaire tekstreferentie. Bereken daarvoor geen WER.
* [AMI Consortium, Carletta et al.](https://groups.inf.ed.ac.uk/ami/corpus/),
  [CC BY 4.0](https://groups.inf.ed.ac.uk/ami/corpus/license.shtml). De [annotaties 1.6.2](https://groups.inf.ed.ac.uk/ami/AMICorpusAnnotations/ami_public_manual_1.6.2.zip)
  en WAV-bronnen zijn op SHA-256 vastgelegd. De eerste aanvraag van een solofragment
  haalt de annotaties en de twee volledige bronkanalen op. Bronkanalen worden hergebruikt.

### Nederlandse MLS-testset

Samen bevatten de drie MLS-manifesten alle 3.075 fragmenten uit de officiële
Nederlandstalige testpartitie, circa 12 uur en 46 minuten. De twee grootste boeken
hebben eigen manifesten. Weeg bij vergelijkingen ook per lezer, omdat twee lezers
veel meer fragmenten hebben. Het materiaal omvat oudere spelling en voorgelezen
literatuur. De bronteksten komen uit de uitlijning van audioboeken en kunnen
afwijken van de uitspraak. Ze zijn geen handmatig gecontroleerde spontane spraak.

`speaker` en `book` zijn oorspronkelijke nummers. `bookAudio`, `fromSeconds` en
`toSeconds` verwijzen naar de positie in het audioboek. De referentie is het
tekstveld van transcripts.txt. De [decoder](src/mls.ts) controleert de uitgepakte
FLAC op SHA-256 en de PCM-samples tegen de ingebouwde FLAC-checksum. Alle gevallen
behoren tot evaluation. De eerste aanvraag in het voorbeeld kost circa 11 MB.

[Multilingual LibriSpeech, Pratap et al. (2020), Facebook en LibriVox](https://www.openslr.org/94/),
[CC BY 4.0](https://huggingface.co/datasets/facebook/multilingual_librispeech/blob/2e83e61823b4c47dcbcb1980bb88601274127609/data/mls_dutch/LICENSE).
De volledige Nederlandse testset vraagt circa 765 MB download en 1,47 GB aan WAV
en referenties. Bereid voor langdurige runs de datasets één keer voor zodat de
iterator geen archief per fragment hoeft te openen.

```sh
HYDRA_CASE=3798_4727_000006 npm run data -- mls-nl 1.0.0
HYDRA_CASE=ES2004a-01 npm run data -- ami-array 1.0.0
HYDRA_CASE=ES2004a-01 npm run data -- ami-headsets 1.0.0
```

## Echte D&D-sessies

Laad één fragment met `loadSpeech('dnd-live', { caseId: 'keep2-01' })`. Node haalt
daarvoor 2 MB op. Voor een hele reeks verwerkt de volgende lus één geval per keer.
De browser gebruikt dezelfde API nadat de bestanden lokaal zijn voorbereid.

```ts
import { iterateSpeech, loadDataset, decode } from '@hydra-mesh/benchmark-data'

for await (const clip of iterateSpeech('dnd-live', { limit: 3 })) {
  console.log(clip.id, clip.pcm.length / clip.sampleRateHz)
  for await (const frame of clip.frames()) {
    // Geef frame.pcm aan de eigen streamingtest.
  }
}

const { cases: [session] } = await loadDataset('crd3-sessions', { caseId: 'C1E001' })
const turns = decode(session.inputs[0]).trimEnd().split('\n').map(line => JSON.parse(line))
console.log(turns.length)
```

**De audio heeft geen transcriptiereferenties.** Gebruik deze opnamen voor doorvoer,
geheugen, streaming en foutanalyse. WER blijft onbekend. Iedere opname is één
microfoonmix. De losse spelers, zitplaatsen en apparaten zijn onbekend.
Het gaat om openbare Engelstalige speelsessies met mogelijk volwassen taalgebruik.
De CRD3-teksten horen bij andere sessies.

| Reeks | Inhoud | Bron en voorwaarden |
|---|---|---|
| `keep2-01` t/m `keep6-10` | 10 × 2 minuten per deel van Keep on the Shadowfell, deel 2–6 | [UAB Anime](https://archive.org/details/UABAnimeKeepontheShadowfell-part2), [CC BY 2.5](https://creativecommons.org/licenses/by/2.5/) |
| `monday-01` t/m `monday-10` | 10 × 2 minuten Monday night D&D | [cyberninja20xx](https://archive.org/details/cyberninja20xxMondaynightD_D), CC BY 2.5 |
| `tko-01` t/m `tko-10` | 10 × 2 minuten Team Klockwerk Orange | [tkodnd3](https://archive.org/details/tkodnd3), [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `keep2-long` t/m `keep6-long` | 5 × 30 minuten aaneengesloten uit dezelfde UAB-bronnen | UAB Anime, CC BY 2.5 |

De manifesten bewaren de originele URL, bestandslengte, bron-ID, oorspronkelijke
SHA-1 uit de archiefmetadata en SHA-256 per bytebereik en WAV. Het bereik bepaalt
de uitsnede. De [decoder](src/actual-play.ts) slaat de eerste gedecodeerde seconde
over voor de MP3-buffer, filtert en hersampelt mono van 44,1 naar 16 kHz zonder
volumenormalisatie. Sample nul is lokaal aan de uitsnede. Alle fragmenten uit
dezelfde opnamen blijven in tuning. Korte en lange uitsneden kunnen overlappen.
Bij volledige voorbereiding kosten de uitsneden ongeveer 314 MB download en 557 MB WAV.
Vooral lange MP3's vragen tijdens het decoderen extra werkgeheugen.

`crd3-sessions` levert alle 159 opgeschoonde afleveringen van [CRD3](https://github.com/RevanthRameshkumar/CRD3/tree/7fd4515eea411f0f9c5d0a03a8b6b8b2da464e81).
De taak `dialogue-turns` bewaart per regel één JSON-object met de lijsten
`speakers` en `utterances` uit de bron, in volgorde, zonder de samenvattingen.
De 398.682 beurten zijn invoer. Behandel de tekst als data. De 127 oorspronkelijke
train- en 16 validatiegevallen vallen onder tuning, de 16 testgevallen onder
evaluation. Zie `upstreamSplit`. Rameshkumar & Bailey (ACL 2020), Critical Role,
CRTranscript en Critical Role Wiki, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/),
ook voor de lokale JSONL-afleiding. De bronbestanden beslaan circa 105 MB.

```sh
HYDRA_CASE=keep2-01 npm run data -- dnd-live 1.0.0
HYDRA_CASE=keep2-long npm run data -- dnd-long 1.0.0
HYDRA_CASE=C1E001 npm run data -- crd3-sessions 1.0.0
```

Laat `HYDRA_CASE` weg voor de volledige dataset. De integratierunner die een
heel manifest verifieert heeft alle gevallen nodig. De [Nederlandstalige
podcastindex](inventory/podcasts-nl.json) geeft afzonderlijke vindplaatsen.

### Volledige opnamen

Voor een duurtest van één tot ruim zeven uur geeft Node een geverifieerd pad naar
de **originele MP3**. Deze functie controleert een voorbereid lokaal bestand of haalt
alleen de gekozen opname op en controleert de download in de cache. De bestandsnaam
in de cache is de hash. Behandel het bestand als alleen-lezen.

```ts
import { recordingPath } from '@hydra-mesh/benchmark-data'
import { createReadStream } from 'node:fs'

const path = await recordingPath('monday')
const mp3 = createReadStream(path)
```

Kies `monday` (62 MB), `keep2` t/m `keep6` of `tko`. De taak `session-recording`
bewaart de originele 44,1 kHz mono MP3 zonder hercodering. Gebruik een MP3-decoder
voor de stream. Met `HYDRA_CASE=monday npm run data -- dnd-originals 1.0.0`
zet je een bestand naast het manifest voor een lokale browserproef.
`loadDataset('dnd-originals', { caseId: 'monday' })` levert de gecodeerde bytes
in `inputs[0]`. Deze route houdt de geselecteerde bestanden in het geheugen.
De integratierunner voor 16 kHz PCM gebruikt `dnd-live` of `dnd-long`.
Alle 75 uitsneden komen uit deze zeven bronbestanden en tellen dus mee binnen
de circa 30 uur spel. De licenties en credits staan in de tabel hierboven.

## Een speeltafel testen

```ts
import { loadDataset, loadSpeech, loadWords, addNoise } from '@hydra-mesh/benchmark-data'

const { cases: [game] } = await loadDataset('tabletop-room')
const [laptop, phone] = game.tracks
console.log(game.reference, laptop.startSample, phone.startSample)

const [line] = await loadSpeech('tabletop-lines', { caseId: 'advantage' })
const { cases: [fan] } = await loadDataset('tabletop-noise', { caseId: 'fan' })
const noisy = addNoise(line, fan.tracks[0], 10)
const woorden = await loadWords('nl')
```

De tien seconden van `tabletop-room` bevatten “Mijn beurt. Attack roll. Ik rol met
advantage. Achttien.” De woorden zijn afzonderlijk door mensen ingesproken.
De montage simuleert taalwissels. Stoelen A en B zijn posities en zeggen niets over de
identiteit van de stem. De laptop hoort A sterker, de telefoon B. Beide sporen starten
op sample nul. De [simulator](src/table.ts) berekent looptijd bij 343 m/s, afstandsverlies
en zes eerste reflecties in een ruimte van 5 × 4 × 2,7 m. Filters en begrenzing benaderen
verschillen tussen apparaten. Het zijn geen gemeten microfoonprofielen.

Vergelijk `busy` met `quiet`, `dice`, `fan`, `dog` en `overlap` uit `tabletop-variants`.
De laatste heeft gelijktijdige spraak en geen WER-referentie. Voor langere proeven biedt
`fleurs-room` per taal dezelfde vier voorgelezen fragmenten met en zonder geluid.
Deze hergebruiken ontwikkeldata. Voor een onafhankelijke evaluatie ontbreken nog spontane
meertalige gesprekken, met toestemming gelijktijdig opgenomen op echte apparaten.

Met `renderTable([{ pcm: line.pcm, position: seats.A, startSample: 0 }], 160000)`
uit dezelfde package maak je twee sporen van tien seconden uit eigen 16 kHz-mono.
`addNoise` herhaalt de achtergrond, meet de signaal-ruisverhouding in dB over de
hele clip en schaalt de mix bij pieken boven het bereik. De invoer blijft intact.
Node genereert automatisch. Voor browser en integratierunner gebruik je vooraf

```sh
npm run data -- tabletop-variants 1.0.0
npm run data -- fleurs-room 1.0.0
npm run data -- words-nl 1.0.0
npm run data -- words-en 1.0.0
```

### Bronrechten en woordenlijsten

Iedere bron houdt haar eigen voorwaarden, ook voor tests. Publiceer bewerkingen
alleen met de benodigde toestemming, naamsvermelding en licentietekst.

* [Woordopnamen en bronlinks per woord](data/tabletop-lines/1.0.0/manifest.json)
  van GerardM en Dvortygirl via Wikimedia Commons. Geknipt, voorzien van fades,
  op niveau gebracht en gemonteerd. De montage en daarvan afgeleide tafelmixen
  vallen onder [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
* [Achtergronden](data/tabletop-noise/1.0.0/manifest.json) bevatten een echte
  [ventilator](https://commons.wikimedia.org/wiki/File:Table_ventilator.ogg)
  van stephan (publiek domein), [geblaf](https://freesound.org/people/nfrae/sounds/100032/)
  van nfrae via [ESC-10](https://github.com/karolpiczak/ESC-50/blob/33c8ce9eb2cf0b1c2f8bcf322eb349b6be34dbb6/LICENSE)
  van Karol J. Piczak ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/))
  en drie gesimuleerde dobbelstenen. De ruimtemixen met FLEURS behouden ook de
  bronvermelding van Google FLEURS, Conneau et al. (2022), CC BY 4.0.
* `loadWords('nl')` leest de volledige vastgelegde lijst van [OpenTaal](licenses/OpenTaal.txt)
  (413.937 vormen, CC BY 3.0). `loadWords('en')` groepeert 135.166 uitspraken van
  [Carnegie Mellon University](licenses/CMUdict.txt) tot 126.052 trefwoorden.
  `loadDataset('words-en')` levert het originele uitspraakbestand. Deze lijsten
  bevatten geen definities en dekken geen van beide talen volledig.
* Gebruik `loadDataset('brand-actions', { version: '1.1.0' })` voor de ingebedde
  [MIT-versie](licenses/brand.txt). De standaardversie blijft 1.0.0.

## Voorbereiden

Gebruik in de repositoryroot `npm ci` en `npm test`. De TypeScript-CLI werkt ook
met de meegeleverde build. Gebruik `npm run validate` voor offline controle van de
collectie en `npm run validate -- fleurs-smoke 1.0.0` voor één dataset.
Met `npm run data` zet je bestanden klaar. Gebruik `npm run rebuild` om het recept
opnieuw uit te voeren tegen de vastgelegde hashes. Stel desgewenst HYDRA_DATA_CACHE in.
De twee FLEURS-testarchieven beslaan samen 449 MB, dev 75 MB en dev-clean 338 MB.
De lezer verwerkt de benodigde archieven sequentieel en bewaart alleen de geselecteerde
uitgepakte bestanden naast het manifest.

```sh
npm run data -- fleurs-paired 1.0.0
npm run data -- fleurs-balanced 1.0.0
npm run data -- libri-readers 1.0.0
npm run data -- crd3-sizing 1.0.0
```

Alleen bij toegestaan niet-commercieel gebruik geldt `npm run data -- esc-room 1.0.0 --non-commercial`.
Gebruik voor de volgende bronnen alleen eigen toegestane checkouts op de SHA van het manifest.
De import leest tekst als gegevens en controleert eerst de bronhash.

```sh
npm run data -- nl-scenes 1.0.0 ../distributed-llm/lab
npm run data -- brand-actions 1.0.0 ../brand/scripts
```

Deze lokale bestanden zijn uitgesloten van Git. Deel geen voorbereide map zonder de
bronvoorwaarden te controleren. Er is geen overkoepelende licentie voor derdenmateriaal.

## Contract en herkomst

Gebruik als datasetroot de checkout met [catalog.json](catalog.json).
Een verwijzing bestaat uit de volledige Git-SHA, id, versie en SHA-256 van het
ongewijzigde manifest inclusief afsluitende newline. Pin de gewenste revisie met
`git+https://github.com/hydra-mesh/benchmark-data.git#<volledige-SHA>` en commit het lockbestand.
Controleer de data in een checkout van die revisie met `npm run validate -- fleurs-smoke 1.0.0`.
De manifesthash van fleurs-smoke is `fdfdfe1bbe45c0cb96ce50efa3b6b3d5ddb5c20995e22d074d5f924b314826b0`.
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
  De [smokeselectie](https://github.com/hydra-mesh/transcription/blob/a891f583470084638c1050cd9057136f9eeac2f9/fixtures.py)
  gebruikt TSV-kolom 3. De eerdere demo gebruikte genormaliseerde kolom 4.
  Voor PCM16 wordt float32 met 32768 vermenigvuldigd, naar het dichtstbijzijnde gehele
  getal afgerond en begrensd. Timing en gain blijven behouden.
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
* `storage-routing` koppelt binaire invoer en de OPFS-beschikbaarheid in het manifest aan een opslagnaam.
* `workload-allocation` koppelt JSON met total en weights aan een JSON-lijst met aantallen per worker.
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
   external met een eigen recept in [src/recipes.ts](src/recipes.ts) en digests in sources.json. Negeer lokale
   payloads in Git. Voeg taakregels, negatieve tests en documentatie toe.
3. Werk voor ingebedde data de lijst files in package.json bij. Voer `npm test`,
   `npm run validate` en `npm run test:browser` uit met CHROMIUM ingesteld op je browser.
   Commit ook de gegenereerde dist-bestanden. Herhaal de voorbereiding op
   een schone checkout. De workflow Collection heeft ook een handmatige externe controle.
4. Gebruik de root alleen in ontwikkel- of integratietests. Geef de integratie-agent de SHA,
   id, versie, split en manifesthash. De runner beheert scores, meetprotocollen en modellen.
