/**
 * Missatges que retornen a la interfície les funcions de servidor de pòdcasts,
 * sol·licituds d'accés i l'edició amb IA. Es tradueixen amb la llengua de la
 * galeta de la petició (vegeu src/lib/i18n/server.ts).
 */
import { defineMessages } from "../index";

export const serverPodcastsMessages = defineMessages({
  // podcasts.functions.ts
  schoolNotFound: {
    ca: "Aquesta escola no existeix.",
    es: "Este centro no existe.",
    en: "This school does not exist.",
  },
  classCodeUnknown: {
    ca: "Aquest codi no correspon a cap classe.",
    es: "Este código no corresponde a ninguna clase.",
    en: "This code does not match any class.",
  },
  docentOnly: {
    ca: "Aquest panell només és per a docents o coordinadors.",
    es: "Este panel es solo para docentes o coordinadores.",
    en: "This panel is for teachers or coordinators only.",
  },

  invalidAudio: {
    ca: "El fitxer no és un àudio que puguem acceptar.",
    es: "El archivo no es un audio que podamos aceptar.",
    en: "The file is not an audio format we can accept.",
  },
  invalidCover: {
    ca: "La caràtula ha de ser una imatge JPG, PNG, GIF o WEBP.",
    es: "La carátula tiene que ser una imagen JPG, PNG, GIF o WEBP.",
    en: "The cover must be a JPG, PNG, GIF or WEBP image.",
  },
  podcastGone: {
    ca: "Aquest pòdcast ja no existeix.",
    es: "Este pódcast ya no existe.",
    en: "This podcast no longer exists.",
  },
  editForbidden: {
    ca: "Només qui l'ha publicat (o el coordinador del seu centre) pot fer aquest canvi.",
    es: "Solo quien lo ha publicado (o el coordinador de su centro) puede hacer este cambio.",
    en: "Only the person who published it (or their school coordinator) can make this change.",
  },
  deleteForbidden: {
    ca: "Només qui l'ha publicat, el docent de la classe o el coordinador del seu centre poden esborrar-lo.",
    es: "Solo quien lo ha publicado, el docente de la clase o el coordinador de su centro pueden borrarlo.",
    en: "Only the person who published it, the class teacher or their school coordinator can delete it.",
  },
  reviewForbidden: {
    ca: "No pots revisar aquest pòdcast: no és de les teves classes ni del teu centre.",
    es: "No puedes revisar este pódcast: no es de tus clases ni de tu centro.",
    en: "You cannot review this podcast: it is not from your classes or your school.",
  },
  reviewInvalid: {
    ca: "La revisió no és vàlida (estat o data incorrectes).",
    es: "La revisión no es válida (estado o fecha incorrectos).",
    en: "The review is not valid (wrong status or date).",
  },

  // accessRequests.functions.ts
  nameRequired: {
    ca: "Posa-hi el teu nom.",
    es: "Escribe tu nombre.",
    en: "Enter your name.",
  },
  emailInvalid: {
    ca: "Posa-hi un correu vàlid.",
    es: "Escribe un correo válido.",
    en: "Enter a valid email address.",
  },
  schoolNameRequired: {
    ca: "Posa-hi el nom del centre.",
    es: "Escribe el nombre del centro.",
    en: "Enter the name of the school.",
  },
  superAdminOnly: {
    ca: "Aquest panell només és per al super admin.",
    es: "Este panel es solo para el superadministrador.",
    en: "This panel is for the super admin only.",
  },

  // routes/api/ai-edit.ts
  aiMissingAudio: {
    ca: "Falta l'àudio",
    es: "Falta el audio",
    en: "The audio is missing",
  },
  aiDefaultTitle: { ca: "El meu pòdcast", es: "Mi pódcast", en: "My podcast" },
  aiNoVoiceTitle: {
    ca: "Gravació sense veu detectada",
    es: "Grabación sin voz detectada",
    en: "Recording with no voice detected",
  },
  /** Última línia de la instrucció a la IA: la llengua en què ha d'escriure. */
  aiWriteIn: {
    ca: "Escriu sempre en català.",
    es: "Escribe siempre en castellano.",
    en: "Always write in English.",
  },
});
