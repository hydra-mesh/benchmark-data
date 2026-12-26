# Audio-fusion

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
De [convolutie](../src/living-room.ts) telt de bronnen per toestel op vóór filtering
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
De [bronpaden](../src/recipes/lounge.ts) zijn benaderingen op het rooster van 21 responsen.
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
De [omzetter](../src/recipes/impulses.ts) sommeert deze kanalen als monobenadering en
hersampelt met een gecentreerd filter van 48 naar 16 kHz met behoud van de
overdrachtsversterking. De posities worden bij weergave gebruikt als virtuele
ontvangerposities rond één bron. Dit is een benadering vanwege de richtwerking
van de oorspronkelijke bron. Er is geen afzonderlijke volumenormalisatie.
De [21 WAV-bestanden](../data/living-room-ir/1.0.0/manifest.json) bevatten elk
800 ms. Met `npm run rebuild -- living-room-ir 1.0.0` controleer je de
afleiding tegen het oorspronkelijke archief van 52,6 MB. Voor de speelsessies
en losse geluiden blijven ook de hieronder beschreven licenties gelden.
