// Egyedi sorazonosítók. A számláló miatt egy ezredmásodpercen belül
// (nagy importnál) sem fordulhat elő ütközés.
let counter = 0;

export function createId() {
  counter += 1;
  return `${Date.now().toString(36)}_${counter.toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

// Hiányzó vagy ismétlődő id-k pótlása (pl. korábban mentett projektfájlból).
export function ensureUniqueIds(rows) {
  const seen = new Set();
  return rows.map((row) => {
    const id = row.id && !seen.has(row.id) ? row.id : createId();
    seen.add(id);
    return id === row.id ? row : { ...row, id };
  });
}
