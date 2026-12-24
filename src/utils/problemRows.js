// A Problémás darabok panel sorainak összegyűjtése.

// A wrapper által generált virtuális rowId (pl. "abc__sp0", "abc__cbar") visszaalakítása az eredeti row.id-re
const stripVirtualSuffix = (id) => String(id).replace(/__sp\d+$|__cbar$/, '');

/**
 * unresolved: a sorból (vagy a megoldás egy részéből) túl hosszú darab maradt,
 *             ezért hiányzik a kalkulációból — akkor is, ha már van megoldása
 * resolved:   van megoldás, és minden darab elfér
 */
export function collectProblemRows(rows, errors) {
  const tooLongRowIds = new Set(
    errors
      .filter((e) => e.reason === 'piece_too_long')
      .map((e) => stripVirtualSuffix(e.rowId)),
  );
  return rows
    .filter((row) => row.solution || tooLongRowIds.has(String(row.id)))
    .map((row) => ({
      row,
      status: tooLongRowIds.has(String(row.id)) ? 'unresolved' : 'resolved',
    }));
}
