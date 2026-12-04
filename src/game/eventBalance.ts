/** VS.MAP.02.05–08 · Parámetros PROVISIONALES de los acontecimientos (sin dependencias para evitar ciclos). */
// ---------------------------------------------------------------------------------------------------------------
export const EVENT_BALANCE = {
  /** PROVISIONAL: importes de oro de las Catacumbas (un combate normal de la zona paga ~30-45). */
  gold: { small: 25, medium: 40, large: 60 },
  /** PROVISIONAL: precios del mercader de los difuntos y del sepulturero. */
  price: { offering: 20, wrapped: 35, sellCommon: 30 },
  /** PROVISIONAL: préstamo del prestamista y venta de vitalidad. */
  lender: { loan: 60, vitality: 40, hold: 0.5, fights: 3 },
  /** PROVISIONAL: mínimo de oro para la ofrenda del pozo (EVR.007). */
  wellMinGold: 40,
  /** PROVISIONAL: opciones mostradas al mejorar un hechizo elegido. */
  upgradeChoices: 4,
  /** PROVISIONAL: mínimos de atributos tras un intercambio. */
  min: { hp: 20, ap: 3, mp: 1, armor: 0 },
  /** PROVISIONAL: curación del milagro permanente tras cada victoria (los disparadores de combate están en EVENT_COMBAT). */
  miracleHeal: 0.1,
} as const;
