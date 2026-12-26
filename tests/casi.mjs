/*
 * Casi difficili, uno per abilità. Ogni caso ha la versione sbagliata e la gemella giusta:
 * la prima va segnalata, la seconda no. Le prove li usano da soli, a coppie, a triplette e tutti insieme.
 */
export const COERENZA = {
  data: { segno: /^Data che non esiste/, casi: [
    ["La consegna è fissata al 31 novembre 2025, salvo proroghe.", "La consegna è fissata al 30 novembre 2025, salvo proroghe."],
    ["Il censimento si chiuse il 29 febbraio 1900.", "Il censimento si chiuse il 29 febbraio 2000."],
    ["Firmato il 31/04/2023 davanti al notaio.", "Firmato il 30/04/2023 davanti al notaio."],
    ["Il 30° giorno cade il 31 settembre.", "Il 30° giorno cade il 30 settembre."]] },
  giorno: { segno: /^Giorno della settimana/, casi: [
    ["L'incontro è lunedì 25 dicembre 2024 alle 9.", "L'incontro è mercoledì 25 dicembre 2024 alle 9."],
    ["Si vota il 2 giugno 2024, sabato, nelle scuole.", "Si vota il 2 giugno 2024, domenica, nelle scuole."],
    ["L'anno 2022, giovedì 15 marzo, si riunisce la giunta.", "L'anno 2022, martedì 15 marzo, si riunisce la giunta."]] },
  percentuale: { segno: /^Percentuale/, casi: [
    ["Hanno risposto 84 aziende su 120, pari al 60%.", "Hanno risposto 84 aziende su 120, pari al 70%."],
    ["Le domande arrivate sono 640. Di queste, 160 (il 35%) sono state respinte.", "Le domande arrivate sono 640. Di queste, 160 (il 25%) sono state respinte."],
    ["I soci sono 900. Hanno versato la quota in 300, cioè la metà.", "I soci sono 900. Hanno versato la quota in 300, cioè un terzo."],
    ["Il fondo conta 5.000 volumi. I restaurati sono 1.000, ossia uno su tre.", "Il fondo conta 5.000 volumi. I restaurati sono 1.000, ossia uno su cinque."]] },
  anni: { segno: /^Anni in ordine/, casi: [
    ["Fu direttore del museo dal 1987 al 1978, con molte polemiche.", "Fu direttore del museo dal 1978 al 1987, con molte polemiche."],
    ["Il cantiere (1931-1913) costò più del previsto.", "Il cantiere (1913-1931) costò più del previsto."],
    ["Tra il 1960 e il 1954 il paese si svuotò.", "Tra il 1954 e il 1960 il paese si svuotò."]] },
  vita: { segno: /^Date diverse/, casi: [
    ["Teresa Gambardelli (1880-1951) insegnò a Pesaro. Una targa ricorda «Teresa Gambardelli, 1880-1957, maestra».", "Teresa Gambardelli (1880-1951) insegnò a Pesaro. Una targa ricorda «Teresa Gambardelli, 1880-1951, maestra»."],
    ["Achille Dorigatti nacque a Trento nel 1902. Sulla scheda si legge: Achille Dorigatti (1904-1970).", "Achille Dorigatti nacque a Trento nel 1902. Sulla scheda si legge: Achille Dorigatti (1902-1970)."],
    ["Il pittore Ulderico Fanzaghi, morto nel 1933, espose poco. Il catalogo riporta «U. Fanzaghi, 1861-1938».", "Il pittore Ulderico Fanzaghi, morto nel 1933, espose poco. Il catalogo riporta «U. Fanzaghi, 1861-1933»."]] },
  nome: { segno: /^Forse lo stesso nome/, casi: [
    ["Parla la direttrice Mastrangelo. Secondo Mastrangelo i fondi bastano. La relazione di Mastrengelo arriva domani.", "Parla la direttrice Mastrangelo. Secondo Mastrangelo i fondi bastano. La relazione di Mastrangelo arriva domani."],
    ["La sede è a Castelfranco. Da Castelfranco si parte presto. Il treno per Castellfranco è in ritardo.", "La sede è a Castelfranco. Da Castelfranco si parte presto. Il treno per Castelfranco è in ritardo."],
    ["Ha scritto Pietrangeli. Poi Pietrangeli ha smentito. Ieri sera Pietrageli taceva.", "Ha scritto Pietrangeli. Poi Pietrangeli ha smentito. Ieri sera Pietrangeli taceva."]] },
  citazione: { segno: /bibliografia: /, casi: [
    ["Il metodo è discusso altrove (Ferlinghetti 2016).", "Il metodo è discusso altrove (Ferlinghetti 2014)."],
    ["Lo conferma uno studio (cfr. Quaranta e Bonfiglio 2019, p. 12).", "Lo conferma uno studio (cfr. Bonfiglio 2019, p. 12)."],
    ["Il punto è già in Bonfiglio 2017 e non è nuovo.", "Il punto è già in Bonfiglio 2019 e non è nuovo."]] },
  doppia: { segno: /^Parola ripetuta/, casi: [
    ["Nessuno ha detto che che cosa manca.", "Nessuno ha detto che cosa manca."],
    ["La chiave è nella nella cassetta.", "La chiave è nella cassetta."],
    ["Chi arriva per per primo apre.", "Chi arriva per primo apre."]] },
  chiusura: { segno: /^Manca la chiusura/, casi: [
    ["La guida disse «guardate in alto, e tutti alzarono la testa.", "La guida disse «guardate in alto», e tutti alzarono la testa."],
    ["Il prezzo (compresa la consegna a domicilio è invariato.", "Il prezzo (compresa la consegna a domicilio) è invariato."],
    ["Sul muro c'era scritto \"vietato correre e nessuno correva.", "Sul muro c'era scritto \"vietato correre\" e nessuno correva."]] },
};
export const BIBLIOGRAFIA = ["Bibliografia", "Bonfiglio, R. 2019. Le parole in piazza. Milano: Farfalla.", "Ferlinghetti, A. 2014. Contare i passi. Torino: Sentiero.", "Ombrosi, L. 2008. Il silenzio dei campi. Roma: Aratro."];

/** Frasi vere e scomode che non vanno mai segnalate. */
export const TRANQUILLE = [
  "Il pianoforte, piano piano, tornò a suonare.", "Lo sconto è del 20% su 150 euro, quindi si pagano 120 euro.", "Nel 2024 i soci erano 310, il 12% in più dell'anno prima.",
  "Paolo e Paola abitano in via Francesco Crispi, vicino a Francesca.", "Tel. 0532 1999-1989, interno 4.", "Un terzo degli edifici è vuoto; un altro terzo, no.",
  "Suo nonno, che si chiamava come lui, era nato nel 1870.", "Gli orari sono 9-13 e 15-19, il sabato 9-12.", "Vedi la norma ISO 9001-2015 e l'allegato 3 (pp. 1204-1198 del vecchio registro).",
];

export const CONFRONTO = {
  numero: { segno: /^Numero (diverso|tolto|aggiunto)/, casi: [["Il canone è di 1.250 euro al mese.", "Il canone è di 1.520 euro al mese."], ["Al corteo c'erano trentadue bande.", "Al corteo c'erano ventitré bande."], ["Il pacco pesa 3,5 kg.", "Il pacco pesa 35 kg."], ["Il biglietto costa 18 euro.", "Il biglietto costa 18 dollari."]] },
  data: { segno: /^Data/, casi: [["La mostra apre il 14 marzo 2025.", "La mostra apre il 14 maggio 2025."], ["Il bando scade il 07/09/2026.", "Il bando scade il 09/07/2026."]] },
  orario: { segno: /^Orario/, casi: [["Il cancello chiude alle 19:45.", "Il cancello chiude alle 17:45."], ["La visita comincia alle 08:15.", "La visita comincia alle 08:50."]] },
  precisazione: { segno: /^Precisazione/, casi: [["Servono almeno 40 firme.", "Servono al massimo 40 firme."], ["La gita dura circa 90 minuti.", "La gita dura 90 minuti."]] },
  negazione: { segno: /^Negazione/, casi: [["Il farmaco non va preso a digiuno.", "Il farmaco va preso a digiuno."], ["Le chiavi vanno lasciate al custode.", "Le chiavi non vanno lasciate al custode."], ["Il vaccino può essere somministrato ai neonati.", "Il vaccino non può essere somministrato ai neonati."]] },
  obbligo: { segno: /^Possibilità/, casi: [["Il socio può presentare ricorso.", "Il socio deve presentare ricorso."], ["I candidati devono allegare una foto.", "I candidati possono allegare una foto."]] },
  nome: { segno: /^Nome/, casi: [["La lettera è firmata da Ottavia Sgarbossa.", "La lettera è firmata da Ottavia Sgarbozza."], ["Il treno ferma anche a Rovereto.", "Il treno ferma anche a Bolzano."], ["Ha vinto la squadra di Cesena.", "Ha vinto la squadra di Cesenatico."]] },
  citazione: { segno: /^Citazione/, casi: [["La preside ha detto: «Abbiamo bisogno di aule, non di promesse».", "La preside ha detto: «Abbiamo bisogno di aule e di promesse»."], ["Si legge sul cartello: «Chi entra pulito esce contento».", "Si legge sul cartello: «Chi entra pulito esce felice»."]] },
};
/** Stessa cosa detta in un altro modo: non è un cambiamento. */
export const RISCRITTE = [
  ["La pausa è di 30 minuti.", "La pausa è di mezz'ora."], ["Il municipio apre alle 9:00.", "Il municipio apre alle 9."], ["Il restauro è costato 45.000 euro.", "Il restauro è costato 45mila euro."],
  ["Il conducente deve spegnere il motore.", "Il conducente è tenuto a spegnere il motore."], ["Ha aspettato una settimana.", "Ha aspettato sette giorni."], ["La cena è alle 20:30.", "La cena è alle otto e mezza di sera."],
  ["«Torno presto», ha scritto la zia.", "“Torno presto”, ha scritto la zia."], ["Pagano tutti, tranne i bambini.", "Pagano tutti, ma non i bambini."],
];
