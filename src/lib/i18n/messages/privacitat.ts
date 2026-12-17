import { defineMessages } from "../index";

export const privacitatMessages = defineMessages({
  metaTitle: {
    ca: "Política de privacitat — {siteName}",
    es: "Política de privacidad — {siteName}",
    en: "Privacy policy — {siteName}",
  },
  title: {
    ca: "Política de privacitat",
    es: "Política de privacidad",
    en: "Privacy policy",
  },
  updated: {
    ca: "Darrera actualització: desembre de 2026",
    es: "Última actualización: diciembre de 2026",
    en: "Last updated: December 2026",
  },

  s1Title: {
    ca: "Qui és el responsable de les dades",
    es: "Quién es el responsable de los datos",
    en: "Who is responsible for the data",
  },
  s1P1: {
    ca: "{siteName} és un recurs educatiu obert: el centre educatiu que fa servir aquesta eina amb la seva classe n'és el responsable de les dades del seu alumnat. Per a qualsevol dubte tècnic sobre aquesta instal·lació pots escriure a",
    es: "{siteName} es un recurso educativo abierto: el centro educativo que usa esta herramienta con su clase es el responsable de los datos de su alumnado. Para cualquier duda técnica sobre esta instalación puedes escribir a",
    en: "{siteName} is an open educational resource: the school that uses this tool with its class is the controller of its students' data. For any technical questions about this installation you can write to",
  },

  s2Title: {
    ca: "Quines dades recollim",
    es: "Qué datos recogemos",
    en: "What data we collect",
  },
  s2Li1: {
    ca: "Nom, correu electrònic i foto de perfil del teu compte de Google, quan inicies sessió.",
    es: "Nombre, correo electrónico y foto de perfil de tu cuenta de Google, cuando inicias sesión.",
    en: "Name, email address and profile picture from your Google account, when you sign in.",
  },
  s2Li2: {
    ca: "El teu rol (alumne, docent o coordinador/a) i la classe a la qual pertanys, si t'hi has unit.",
    es: "Tu rol (alumno, docente o coordinador/a) y la clase a la que perteneces, si te has unido a ella.",
    en: "Your role (student, teacher or coordinator) and the class you belong to, if you have joined one.",
  },
  s2Li3: {
    ca: "Els pòdcasts que graves i publiques: àudio (amb la teva veu), transcripció si has fet servir la IA, títol, descripció, categoria i caràtula.",
    es: "Los pódcasts que grabas y publicas: audio (con tu voz), transcripción si has usado la IA, título, descripción, categoría y carátula.",
    en: "The podcasts you record and publish: audio (with your voice), transcript if you used the AI, title, description, category and cover art.",
  },
  s2Li4: {
    ca: "Els sons que puges a la teva biblioteca personal.",
    es: "Los sonidos que subes a tu biblioteca personal.",
    en: "The sounds you upload to your personal library.",
  },
  s2Li5: {
    ca: "Els pòdcasts que marques com a preferits.",
    es: "Los pódcasts que marcas como favoritos.",
    en: "The podcasts you mark as favourites.",
  },
  s2Li6: {
    ca: "Els resultats del qüestionari de vocabulari (encerts, paraules fallades i data), que veu el professorat de la teva classe.",
    es: "Los resultados del cuestionario de vocabulario (aciertos, palabras falladas y fecha), que ve el profesorado de tu clase.",
    en: "Vocabulary quiz results (score, missed words and date), visible to your class teachers.",
  },
  s2Note: {
    ca: "Pots fer servir l'estudi de gravació i escoltar el mur sense iniciar sessió: no cal donar el nom ni el correu per gravar i publicar un pòdcast. Tingues en compte que la veu també és una dada personal.",
    es: "Puedes usar el estudio de grabación y escuchar el muro sin iniciar sesión: no hace falta dar el nombre ni el correo para grabar y publicar un pódcast. Ten en cuenta que la voz también es un dato personal.",
    en: "You can use the recording studio and listen to the wall without signing in: you don't need to give your name or email to record and publish a podcast. Bear in mind that your voice is personal data too.",
  },

  s3Title: {
    ca: "Per què les fem servir",
    es: "Para qué los usamos",
    en: "Why we use it",
  },
  s3P1: {
    ca: 'Únicament per al funcionament del projecte educatiu: identificar-te, mostrar el teu rol i classe, deixar que revisis i gestionis els teus propis pòdcasts a "El meu espai", i perquè el professorat pugui revisar i publicar els pòdcasts de la classe abans que surtin al mur.',
    es: 'Únicamente para el funcionamiento del proyecto educativo: identificarte, mostrar tu rol y clase, dejar que revises y gestiones tus propios pódcasts en "Mi espacio", y para que el profesorado pueda revisar y publicar los pódcasts de la clase antes de que salgan en el muro.',
    en: 'Solely for the operation of the educational project: to identify you, show your role and class, let you review and manage your own podcasts in "My space", and so that teachers can review and publish the class\'s podcasts before they appear on the wall.',
  },

  s4Title: {
    ca: "On es desen",
    es: "Dónde se guardan",
    en: "Where it is stored",
  },
  s4P1: {
    ca: "Els àudios i la resta de dades dels pòdcasts es desen en una base de dades Postgres allotjada a Railway, en servidors situats a la Unió Europea, d'acord amb la normativa europea de protecció de dades, i la identificació es fa amb Supabase Auth (inici de sessió amb Google). No es venen ni es cedeixen a cap altra empresa amb finalitats comercials o publicitàries.",
    es: "Los audios y el resto de datos de los pódcasts se guardan en una base de datos Postgres alojada en Railway, en servidores situados en la Unión Europea, de acuerdo con la normativa europea de protección de datos, y la identificación se hace con Supabase Auth (inicio de sesión con Google). No se venden ni se ceden a ninguna otra empresa con fines comerciales o publicitarios.",
    en: "Audio and all other podcast data are stored in a Postgres database hosted on Railway, on servers located in the European Union, in accordance with European data protection rules, and authentication is handled by Supabase Auth (sign in with Google). It is not sold or transferred to any other company for commercial or advertising purposes.",
  },

  iaTitle: {
    ca: "Ús de la intel·ligència artificial",
    es: "Uso de la inteligencia artificial",
    en: "Use of artificial intelligence",
  },
  iaP1: {
    ca: "Quan fas servir l'edició amb IA de l'estudi, l'àudio de la gravació s'envia a Gemini, un servei de Google, que en fa la transcripció i proposa un títol, un resum, capítols i consells. Si no fas servir aquesta opció, l'àudio no s'envia a Gemini. El professorat pot desactivar-la per a l'alumnat de la seva classe que ha iniciat sessió.",
    es: "Cuando usas la edición con IA del estudio, el audio de la grabación se envía a Gemini, un servicio de Google, que hace la transcripción y propone un título, un resumen, capítulos y consejos. Si no usas esta opción, el audio no se envía a Gemini. El profesorado puede desactivarla para el alumnado de su clase que ha iniciado sesión.",
    en: "When you use the studio's AI editing, the audio of the recording is sent to Gemini, a Google service, which transcribes it and suggests a title, a summary, chapters and tips. If you don't use this option, the audio is not sent to Gemini. Teachers can turn it off for signed-in students in their class.",
  },
  iaP2: {
    ca: "No fem servir dades biomètriques: la veu no s'analitza per reconèixer ni identificar ningú. Tampoc fem servir els àudios per entrenar models d'IA i, segons les condicions de Google aplicables a Europa, Google tampoc els fa servir per millorar els seus productes.",
    es: "No usamos datos biométricos: la voz no se analiza para reconocer ni identificar a nadie. Tampoco usamos los audios para entrenar modelos de IA y, según las condiciones de Google aplicables en Europa, Google tampoco los usa para mejorar sus productos.",
    en: "We do not use biometric data: voices are not analysed to recognise or identify anyone. Nor do we use the audio to train AI models and, under Google's terms applicable in Europe, Google does not use it to improve its products either.",
  },
  iaP3: {
    ca: "Segons les seves polítiques, Google pot tractar l'àudio i la resposta en servidors de fora d'Europa i conservar-los durant un temps limitat per detectar usos indeguts o complir obligacions legals. La còpia del pòdcast que desa {siteName} es manté a la Unió Europea.",
    es: "Según sus políticas, Google puede tratar el audio y la respuesta en servidores de fuera de Europa y conservarlos durante un tiempo limitado para detectar usos indebidos o cumplir obligaciones legales. La copia del pódcast que guarda {siteName} se mantiene en la Unión Europea.",
    en: "Under its policies, Google may process the audio and the response on servers outside Europe and keep them for a limited time to detect misuse or meet legal obligations. The copy of the podcast stored by {siteName} stays in the European Union.",
  },

  s5Title: {
    ca: "Qui pot veure els pòdcasts",
    es: "Quién puede ver los pódcasts",
    en: "Who can see the podcasts",
  },
  s5P1: {
    ca: "Per defecte, el mur només és visible per a comptes del domini de l'escola. El coordinador o coordinadora del centre pot activar que el mur sigui públic per compartir els pòdcasts fora de l'escola; en aquest cas, els pòdcasts aprovats (àudio, títol, descripció i caràtula) esdevenen visibles per a qualsevol persona amb l'enllaç.",
    es: "Por defecto, el muro solo es visible para cuentas del dominio de la escuela. El coordinador o coordinadora del centro puede activar que el muro sea público para compartir los pódcasts fuera de la escuela; en ese caso, los pódcasts aprobados (audio, título, descripción y carátula) pasan a ser visibles para cualquier persona con el enlace.",
    en: "By default, the wall is only visible to accounts on the school's domain. The school's coordinator can make the wall public to share podcasts outside the school; in that case, approved podcasts (audio, title, description and cover art) become visible to anyone with the link.",
  },

  s6Title: { ca: "Els teus drets", es: "Tus derechos", en: "Your rights" },
  s6P1: {
    ca: 'Pots demanar en qualsevol moment veure, corregir o esborrar les teves dades i els teus pòdcasts. Des de "El meu espai" pots editar o esborrar els teus pòdcasts tu mateix/a. Per a qualsevol altra petició (per exemple, esborrar el teu compte per complet), demana-ho al teu centre educatiu o escriu-nos a',
    es: 'Puedes pedir en cualquier momento ver, corregir o borrar tus datos y tus pódcasts. Desde "Mi espacio" puedes editar o borrar tus pódcasts tú mismo/a. Para cualquier otra petición (por ejemplo, borrar tu cuenta por completo), pídelo a tu centro educativo o escríbenos a',
    en: 'You can ask at any time to see, correct or delete your data and your podcasts. From "My space" you can edit or delete your podcasts yourself. For any other request (for example, deleting your account completely), ask your school or write to us at',
  },

  s7Title: {
    ca: "Alumnat menor d'edat",
    es: "Alumnado menor de edad",
    en: "Underage students",
  },
  s7P1: {
    ca: "L'ús d'aquesta eina a classe es fa sota la supervisió del professorat, dins del marc de consentiment que cada centre educatiu gestiona amb les famílies per a les seves eines digitals.",
    es: "El uso de esta herramienta en clase se hace bajo la supervisión del profesorado, dentro del marco de consentimiento que cada centro educativo gestiona con las familias para sus herramientas digitales.",
    en: "This tool is used in class under the supervision of teachers, within the consent framework that each school manages with families for its digital tools.",
  },

  backHome: {
    ca: "← Torna a l'inici",
    es: "← Volver al inicio",
    en: "← Back to home",
  },
});
