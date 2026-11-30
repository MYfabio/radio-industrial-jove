/**
 * Vocabulari del llenguatge de la ràdio (ca/es/en). El fan servir l'apartat
 * «Coneix la ràdio» i el qüestionari; el servidor també, per corregir.
 */
import type { Message } from "./i18n";
import type { EffectId } from "./soundEffects";

export type TermGroup = "sons" | "estudi" | "programa";

export interface RadioTerm {
  id: string;
  group: TermGroup;
  name: Message;
  def: Message;
  /** Efecte de l'estudi que serveix d'exemple sonor. */
  effect?: EffectId | undefined;
}

const term = (
  id: string,
  group: TermGroup,
  [nameCa, nameEs, nameEn]: [string, string, string],
  [defCa, defEs, defEn]: [string, string, string],
  effect?: EffectId,
): RadioTerm => ({
  id,
  group,
  name: { ca: nameCa, es: nameEs, en: nameEn },
  def: { ca: defCa, es: defEs, en: defEn },
  effect,
});

export const RADIO_TERMS: RadioTerm[] = [
  term("sintonia", "sons", ["Sintonia", "Sintonía", "Theme tune"], ["Música que identifica un programa.", "Música que identifica un programa.", "Music that identifies a programme."]),
  term("careta", "sons", ["Careta", "Careta", "Ident"], ["Peça d'entrada o de sortida: sintonia amb el nom del programa.", "Pieza de entrada o de salida: sintonía con el nombre del programa.", "Opening or closing piece: the theme tune with the programme's name."]),
  term("rafega", "sons", ["Ràfega", "Ráfaga", "Sting"], ["Fragment musical molt curt que separa seccions.", "Fragmento musical muy corto que separa secciones.", "A very short piece of music that separates sections."], "whoosh"),
  term("pla-sonor", "sons", ["Pla sonor", "Plano sonoro", "Sound perspective"], ["Distància a què sembla que sona un so: primer pla, segon pla o fons.", "Distancia a la que parece que suena un sonido: primer plano, segundo plano o fondo.", "How far away a sound seems to be: foreground, middle ground or background."]),
  term("efecte", "sons", ["Efecte sonor", "Efecto sonoro", "Sound effect"], ["So que imita o recorda un soroll real: passes, una porta, aplaudiments.", "Sonido que imita o recuerda un ruido real: pasos, una puerta, aplausos.", "A sound that imitates a real noise: footsteps, a door, applause."], "aplausos"),
  term("taula", "estudi", ["Taula de mescles", "Mesa de mezclas", "Mixing desk"], ["Eina que ajusta el volum de cada so (veus, música, efectes) i els barreja.", "Herramienta que ajusta el volumen de cada sonido (voces, música, efectos) y los mezcla.", "Tool that sets the volume of each sound (voices, music, effects) and mixes them."]),
  term("nivell", "estudi", ["Nivell", "Nivel", "Level"], ["Força amb què entra un so. Es veu en un indicador de colors.", "Fuerza con la que entra un sonido. Se ve en un indicador de colores.", "How strong a sound comes in. It shows on a coloured meter."]),
  term("saturar", "estudi", ["Saturar", "Saturar", "Clipping"], ["Passar-se de nivell: el so es distorsiona.", "Pasarse de nivel: el sonido se distorsiona.", "Going over the level: the sound gets distorted."]),
  term("plantilla", "programa", ["Plantilla", "Plantilla", "Template"], ["Guia de passos, amb temps i guió, per fer un tipus de programa.", "Guía de pasos, con tiempos y guion, para hacer un tipo de programa.", "A step-by-step guide, with timings and script, for a type of programme."]),
  term("escaleta", "programa", ["Escaleta", "Escaleta", "Running order"], ["Esquema del programa amb les seccions, els temps i qui intervé.", "Esquema del programa con las secciones, los tiempos y quién interviene.", "Outline of the programme with sections, timings and who speaks."]),
  term("guio", "programa", ["Guió", "Guion", "Script"], ["Text complet del que es dirà i dels sons que hi haurà.", "Texto completo de lo que se dirá y de los sonidos que habrá.", "Full text of what will be said and the sounds there will be."]),
  term("caratula", "programa", ["Caràtula", "Carátula", "Cover art"], ["Imatge quadrada que identifica un pòdcast.", "Imagen cuadrada que identifica un pódcast.", "Square image that identifies a podcast."]),
  term("domini-public", "programa", ["Domini públic", "Dominio público", "Public domain"], ["Obres que es poden fer servir lliurement perquè els drets d'autor han caducat.", "Obras que se pueden usar libremente porque los derechos de autor han caducado.", "Works that can be used freely because copyright has expired."]),
];

export const QUIZ_LENGTH = 10;
