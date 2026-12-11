/** Biblioteca de sons personal: panell de "El meu espai", estudi i servidor. */
import { defineMessages } from "../index";

export const sonsMessages = defineMessages({
  title: {
    ca: "Biblioteca de sons",
    es: "Biblioteca de sonidos",
    en: "Sound library",
  },
  intro: {
    ca: "És personal: només tu veus i fas servir aquests sons. Surten sols al teu estudi: els efectes, a «Els meus sons»; la música, a «Música de fons».",
    es: "Es personal: solo tú ves y usas estos sonidos. Salen solos en tu estudio: los efectos, en «Mis sonidos»; la música, en «Música de fondo».",
    en: "It's personal: only you can see and use these sounds. They show up in your studio by themselves: effects under “My sounds” and music under “Background music”.",
  },
  usage: {
    ca: "{count} de {maxSounds} sons · {used} de {maxLibraryMb} MB",
    es: "{count} de {maxSounds} sonidos · {used} de {maxLibraryMb} MB",
    en: "{count} of {maxSounds} sounds · {used} of {maxLibraryMb} MB",
  },
  usageLabel: { ca: "Espai ocupat", es: "Espacio ocupado", en: "Space used" },
  limits: {
    ca: "Màxim {maxSoundMb} MB per so.",
    es: "Máximo {maxSoundMb} MB por sonido.",
    en: "Up to {maxSoundMb} MB per sound.",
  },
  manage: {
    ca: "Gestiona la biblioteca",
    es: "Gestionar la biblioteca",
    en: "Manage library",
  },
  uploadAs: {
    ca: "Què puges?",
    es: "¿Qué subes?",
    en: "What are you uploading?",
  },
  upload: { ca: "Pujar sons", es: "Subir sonidos", en: "Upload sounds" },
  uploading: { ca: "Pujant...", es: "Subiendo...", en: "Uploading..." },
  uploaded: {
    ca: "Fet! Sons afegits: {count}.",
    es: "¡Hecho! Sonidos añadidos: {count}.",
    en: "Done! Sounds added: {count}.",
  },
  rejected: {
    ca: "No s'han pogut afegir: {list}.",
    es: "No se han podido añadir: {list}.",
    en: "Could not add: {list}.",
  },
  filterAll: { ca: "Tots", es: "Todos", en: "All" },
  effects: { ca: "Efectes", es: "Efectos", en: "Effects" },
  music: { ca: "Música", es: "Música", en: "Music" },
  effect: { ca: "Efecte de so", es: "Efecto de sonido", en: "Sound effect" },
  bgMusic: {
    ca: "Música de fons",
    es: "Música de fondo",
    en: "Background music",
  },
  nameLabel: { ca: "Nom del so", es: "Nombre del sonido", en: "Sound name" },
  empty: {
    ca: "Encara no hi ha cap so. Puja'n un i el trobaràs aquí i a l'estudi.",
    es: "Aún no hay ningún sonido. Sube uno y lo encontrarás aquí y en el estudio.",
    en: "No sounds yet. Upload one and you'll find it here and in the studio.",
  },
  defaultName: { ca: "El meu so", es: "Mi sonido", en: "My sound" },
  loadFailed: {
    ca: "No s'ha pogut carregar la biblioteca.",
    es: "No se ha podido cargar la biblioteca.",
    en: "The library could not be loaded.",
  },

  // Motius pels quals un so no s'accepta
  tooBig: {
    ca: "massa gran, màxim {maxSoundMb} MB",
    es: "demasiado grande, máximo {maxSoundMb} MB",
    en: "too big, {maxSoundMb} MB at most",
  },
  tooMany: {
    ca: "ja tens el màxim de {maxSounds} sons: esborra'n algun",
    es: "ya tienes el máximo de {maxSounds} sonidos: borra alguno",
    en: "you already have the maximum of {maxSounds} sounds: delete one first",
  },
  libraryFull: {
    ca: "no hi cap, el màxim són {maxLibraryMb} MB en total: esborra algun so",
    es: "no cabe, el máximo son {maxLibraryMb} MB en total: borra algún sonido",
    en: "it doesn't fit, the limit is {maxLibraryMb} MB in total: delete a sound first",
  },
  notAudio: {
    ca: "no és un àudio vàlid",
    es: "no es un audio válido",
    en: "not a valid audio file",
  },
  uploadFailed: {
    ca: "no s'ha pogut pujar",
    es: "no se ha podido subir",
    en: "could not be uploaded",
  },
  nameRequired: {
    ca: "Posa-hi un nom.",
    es: "Escribe un nombre.",
    en: "Enter a name.",
  },
  notFound: {
    ca: "Aquest so ja no existeix.",
    es: "Este sonido ya no existe.",
    en: "This sound no longer exists.",
  },
});
