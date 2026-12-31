/** Tout ce qu'on lit sur le site, en français et en anglais. Aucun tiret dans les phrases. */
export type Lang = "fr" | "en";
export type Text = Record<Lang, string>;

export const lang: Lang = (navigator.language || "fr").toLowerCase().startsWith("fr") ? "fr" : "en";
export const t = (text: Text) => text[lang];

export type Link = {
  id: string;
  name: string;
  url: string;
  /** Le monde où il pousse. */
  world: Text;
  /** La phrase écrite à la main quand le logo remonte. */
  line: Text;
  /** Le bouton. */
  cta: Text;
  /** Lien affilié : on l'écrit clairement. */
  partner?: boolean;
};

export const LINKS: Link[] = [
  {
    id: "instagram",
    name: "Instagram",
    url: "https://www.instagram.com/yanisbnkr/",
    world: { fr: "La rivière au couchant", en: "The sunset river" },
    line: { fr: "Chaque photo y plonge en premier.", en: "Every photo dives in here first." },
    cta: { fr: "Voir mon Instagram", en: "See my Instagram" },
  },
  {
    id: "tiktok",
    name: "TikTok",
    url: "https://www.tiktok.com/@yanisbnkr",
    world: { fr: "Le courant de minuit", en: "The midnight stream" },
    line: { fr: "Ici, même les poissons sautent sur le beat.", en: "Here, even the fish jump on the beat." },
    cta: { fr: "Danser sur TikTok", en: "Dance on TikTok" },
  },
  {
    id: "youtube",
    name: "YouTube",
    url: "https://www.youtube.com/@Yanisbnkr",
    world: { fr: "Les eaux rouges", en: "The red waters" },
    line: { fr: "Chaque vidéo fait des vagues.", en: "Every video makes waves." },
    cta: { fr: "Regarder sur YouTube", en: "Watch on YouTube" },
  },
  {
    id: "twitch",
    name: "Twitch",
    url: "https://www.twitch.tv/yanisbnkr",
    world: { fr: "Le live du soir", en: "The evening live" },
    line: { fr: "On y nage ensemble, en direct.", en: "We swim together, live." },
    cta: { fr: "Me suivre sur Twitch", en: "Follow me on Twitch" },
  },
  {
    id: "x",
    name: "X",
    url: "https://x.com/yanisbnkr",
    world: { fr: "La brume du matin", en: "The morning mist" },
    line: { fr: "Ici, chaque mot fait des ronds dans l'eau.", en: "Here, every word makes ripples." },
    cta: { fr: "Me lire sur X", en: "Read me on X" },
  },
  {
    id: "discord",
    name: "Discord",
    url: "https://discord.gg/yADcZTF26E",
    world: { fr: "L'étang violet", en: "The violet pond" },
    line: { fr: "Tout le banc se retrouve ici.", en: "The whole school meets here." },
    cta: { fr: "Rejoindre le Discord", en: "Join the Discord" },
  },
  {
    id: "nordvpn",
    name: "NordVPN",
    url: "https://nordvpn.com/fr/antivirus/?utm_medium=affiliate&utm_term=&utm_content=&utm_source=aff109864&utm_campaign=off725",
    world: { fr: "Les eaux profondes", en: "The deep waters" },
    line: { fr: "Ce qui compte reste à l'abri.", en: "What matters stays safe." },
    cta: { fr: "Découvrir NordVPN", en: "Discover NordVPN" },
    partner: true,
  },
];

/** Ma face cachée : le côté pro, rangé dans le saule. */
export const HIDDEN = [
  { name: "LinkedIn", label: { fr: "LinkedIn", en: "LinkedIn" }, url: "https://www.linkedin.com/in/yanisbenkrouidem/" },
  { name: "Portfolio", label: { fr: "Mon portfolio", en: "My portfolio" }, url: "https://www.yanisbenkrouidem.com/fr" },
];

export const UI = {
  start: { fr: "Clique pour entrer", en: "Click to enter" },
  tap: { fr: "Touche pour entrer", en: "Tap to enter" },
  hold: { fr: "Appuie", en: "Hold" },
  next: { fr: "Monde suivant", en: "Next world" },
  last: { fr: "Voir tout", en: "See everything" },
  auto: { fr: "Lecture auto", en: "Autoplay" },
  pause: { fr: "Pause", en: "Pause" },
  justLinks: { fr: "Juste les liens", en: "Just the links" },
  close: { fr: "Fermer", en: "Close" },
  partner: { fr: "Lien partenaire", en: "Partner link" },
  sound: { fr: "Son", en: "Sound" },
  hidden: { fr: "Ma face cachée", en: "My hidden side" },
  back: { fr: "Retour sur Terre", en: "Back to Earth" },
  hello: { fr: "Pour te mettre bien, clique ici", en: "To get in the mood, click here" },
  turnOn: { fr: "Active le son si tu veux", en: "Turn the sound on if you like" },
  again: { fr: "Refaire le voyage", en: "Take the trip again" },
  finale: { fr: "Tout est là", en: "Everything is here" },
  music: { fr: "Musique : Miguel, Sure Thing (instrumentale)", en: "Music: Miguel, Sure Thing (instrumental)" },
};

/** La consigne de chaque monde : son geste à lui. */
export const HINTS: Text[] = Array.from({ length: 6 }, () => ({ fr: "Reste appuyé pour faire sauter le poisson", en: "Keep holding to make the fish jump" }));
export const NAME = "yanisbnkr";
