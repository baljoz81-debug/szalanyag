// Van-e a sorban bármilyen kitöltött mező (az üres helykitöltő sor nem számít)
export const isMeaningfulRow = (r) =>
  !!(r && (r.quality || r.type || r.size || r.cutLength || r.quantity));
