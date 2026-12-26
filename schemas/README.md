# Contract en herkomst

Gebruik als datasetroot de checkout met [catalog.json](../catalog.json).
Een verwijzing bestaat uit de volledige Git-SHA, id, versie en SHA-256 van het
ongewijzigde manifest inclusief afsluitende newline. Pin de gewenste revisie met
`git+https://github.com/hydra-mesh/benchmark-data.git#<volledige-SHA>` en commit het lockbestand.
Controleer de data in een checkout van die revisie met `npm run validate -- fleurs-smoke 1.0.0`.
De manifesthash van fleurs-smoke is `fdfdfe1bbe45c0cb96ce50efa3b6b3d5ddb5c20995e22d074d5f924b314826b0`.
Pin ook de runner. De versie van de software is geen datasetversie.

### Contract v1

[Catalogus](../schemas/catalog.schema.json) en [manifest](../schemas/manifest.schema.json)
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
