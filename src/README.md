# TypeScript API

## Een opname testen

Installeer met Git en Node.js 24. Het pakket bevat de gebouwde ES-modules en TypeScript-declaraties.

```sh
npm install -D git+https://github.com/hydra-mesh/benchmark-data.git#v1.0.0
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

## Downloads en cachebeheer in Node.js

```ts
import { cacheInfo, pruneCache, loadSpeech } from "@hydra-mesh/benchmark-data";

const options = { cacheDir: "/path/to/private-cache" };
await loadSpeech("dnd-live", { ...options, limit: 1, downloadTimeoutMs: 120_000 });
console.log(await cacheInfo(options)); // { files, bytes }
console.log(await pruneCache(2 * 1024 ** 3, options));
```

Gebruik een eigen, vertrouwde cachemap buiten Git. Voer onderhoud uit tussen runs,
nadat ook gebruikers van `recordingPath()` klaar zijn. `pruneCache` verwijdert de
oudst geschreven bestanden eerst tot de opgegeven bytegrens bereikt is.
`pruneCache(0, options)` wist alle herkende objecten. Dit is een eenmalige
opruimactie. Nieuwe downloads kunnen het gebruik daarna weer verhogen.
Alleen reguliere bestanden met een SHA-256-naam in `files/` en `sources/`
tellen mee. Voorbereide datasets, tijdelijke downloads en andere bestanden blijven staan.

De standaardtijdslimiet per downloadpoging is tien minuten. Een verbroken verbinding,
time-out, HTTP 408, 429 of serverfout geeft maximaal drie pogingen. Een verkeerde
hash stopt de download. Bij een beschadigd cachebestand stopt de verwerking ook.
Identieke gelijktijdige aanvragen binnen één proces delen een download als ze
geen eigen `signal` hebben. Gebruik `signal: AbortSignal.timeout(30000)` om ook
de wachttijd en herhalingen binnen een eigen termijn te houden.

## Lange opnamen met beperkt geheugen

```ts
import { iterateSpeechBlocks } from "@hydra-mesh/benchmark-data";

for await (const block of iterateSpeechBlocks("dnd-long", {
  root: "/path/to/benchmark-data", caseId: "keep2-long"
})) {
  console.log(block.epoch, block.startSample, block.pcm.length);
}
```

Bereid de opname eerst voor met `HYDRA_CASE=keep2-long npm run data -- dnd-long 1.0.0`.
Deze Node-iterator leest uitsluitend lokale, canonieke WAV’s met een header van
44 bytes, mono PCM16 op 16 kHz. Hij controleert het volledige bestand vóór het
eerste blok en elk blok opnieuw bij het lezen. Een blok bevat maximaal 65.536
samples. De laatste groep mag korter zijn. `epoch` is de geval-ID.
Gebruik `iterateSpeech` als je een volledig fragment met referentie nodig hebt.
