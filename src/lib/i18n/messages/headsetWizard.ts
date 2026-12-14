/** Assistent «Detectar els cascos» de la taula de mescles. */
import { defineMessages } from "../index";

export const headsetWizardMessages = defineMessages({
  cta: {
    ca: "Fàcil: detectar els cascos parlant",
    es: "Fácil: detectar los cascos hablando",
    en: "Easy: find the headsets by talking",
  },
  ctaHint: {
    ca: "Cada persona parla pel seu casc i l'app ja sap quin micro és de qui. No cal triar res a les llistes.",
    es: "Cada persona habla por su casco y la app ya sabe qué micro es de quién. No hace falta elegir nada en las listas.",
    en: "Each person talks into their headset and the app works out which mic is whose. No need to pick anything from the lists.",
  },
  start: {
    ca: "Detectar els cascos",
    es: "Detectar los cascos",
    en: "Find the headsets",
  },
  title: {
    ca: "Detectar els cascos",
    es: "Detectar los cascos",
    en: "Find the headsets",
  },
  cancel: { ca: "Tancar", es: "Cerrar", en: "Close" },
  loading: {
    ca: "Buscant micròfons…",
    es: "Buscando micrófonos…",
    en: "Looking for microphones…",
  },
  foundN: {
    ca: "Micròfons trobats: {n}",
    es: "Micrófonos encontrados: {n}",
    en: "Microphones found: {n}",
  },
  deviceN: { ca: "Dispositiu {n}", es: "Dispositivo {n}", en: "Device {n}" },
  tooFew: {
    ca: "Només surt un micròfon (o cap). Comprova que els dos cascos estiguin endollats.",
    es: "Solo aparece un micrófono (o ninguno). Comprueba que los dos cascos estén enchufados.",
    en: "Only one microphone (or none) shows up. Check that both headsets are plugged in.",
  },
  plugTips: {
    ca: "Si falta un casc: desendolla'l, espera 3 segons i torna'l a endollar directament a l'ordinador (sense allargadors ni concentradors). La llista s'actualitza sola.",
    es: "Si falta un casco: desenchúfalo, espera 3 segundos y vuelve a enchufarlo directamente al ordenador (sin alargos ni concentradores). La lista se actualiza sola.",
    en: "If a headset is missing: unplug it, wait 3 seconds and plug it straight into the computer (no extension cables or hubs). The list updates by itself.",
  },
  howMany: {
    ca: "Quants cascos fareu servir?",
    es: "¿Cuántos cascos vais a usar?",
    en: "How many headsets will you use?",
  },
  go: { ca: "Començar", es: "Empezar", en: "Start" },
  speak: {
    ca: "Casc {n}: parla ara pel teu micro",
    es: "Casco {n}: habla ahora por tu micro",
    en: "Headset {n}: talk into your mic now",
  },
  speakHint: {
    ca: "Compta en veu alta «u, dos, tres, quatre…». Els altres, en silenci.",
    es: "Cuenta en voz alta «uno, dos, tres, cuatro…». Los demás, en silencio.",
    en: "Count out loud “one, two, three, four…”. Everyone else stays quiet.",
  },
  gotIt: {
    ca: "Casc {n} trobat!",
    es: "¡Casco {n} encontrado!",
    en: "Headset {n} found!",
  },
  headsetN: { ca: "Casc {n}", es: "Casco {n}", en: "Headset {n}" },
  someFailed: {
    ca: "{n} micro(s) no s'han pogut obrir. Si és un dels cascos, desendolla'l i torna'l a endollar.",
    es: "{n} micro(s) no se han podido abrir. Si es uno de los cascos, desenchúfalo y vuelve a enchufarlo.",
    en: "{n} mic(s) could not be opened. If it is one of the headsets, unplug it and plug it back in.",
  },
  help: {
    ca: "No el trobem. Acosta't el micro a la boca i parla més fort. Mira que el micro no estigui silenciat (alguns cascos tenen un botó al cable o aixecant la barreta).",
    es: "No lo encontramos. Acércate el micro a la boca y habla más fuerte. Mira que el micro no esté silenciado (algunos cascos tienen un botón en el cable o al subir la varilla).",
    en: "We can't find it. Bring the mic close to your mouth and talk louder. Check the mic is not muted (some headsets have a button on the cable or mute when the boom is raised).",
  },
  pickManual: {
    ca: "És aquest",
    es: "Es este",
    en: "It's this one",
  },
  pickManualHint: {
    ca: "També pots tocar la barra que es mou quan parles.",
    es: "También puedes tocar la barra que se mueve cuando hablas.",
    en: "You can also tap the bar that moves when you talk.",
  },
  doneTitle: {
    ca: "Fet! Cada casc ja té el seu micro.",
    es: "¡Hecho! Cada casco ya tiene su micro.",
    en: "Done! Each headset has its own mic.",
  },
  save: { ca: "Desar", es: "Guardar", en: "Save" },
  again: { ca: "Tornar a provar", es: "Volver a probar", en: "Try again" },
});
