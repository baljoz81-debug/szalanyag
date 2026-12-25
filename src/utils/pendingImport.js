// A Kalkuláció oldalon kiválasztott fájl átadása a Darabok oldalnak,
// ahol az importálás ténylegesen megtörténik. Egyszer olvasható ki.
let pendingFile = null;

export function setPendingImportFile(file) {
  pendingFile = file;
}

export function takePendingImportFile() {
  const file = pendingFile;
  pendingFile = null;
  return file;
}
