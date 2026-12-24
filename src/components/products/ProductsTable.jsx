// Szabott termékek szerkeszthető táblázat — P5
import { useRef, useCallback } from 'react';
import EditableCell from '../ui/EditableCell';
import IconButton from '../ui/IconButton';
import useSettingsStore from '../../store/settingsStore';

const COLUMNS = [
  { key: 'quality',   label: 'Anyagminőség',      type: 'select', placeholder: 'Válassz...' },
  { key: 'type',      label: 'Típus',             type: 'select', placeholder: 'Válassz...' },
  { key: 'size',      label: 'Méret',             type: 'text',   placeholder: 'pl. 40x5' },
  { key: 'cutLength', label: 'Szabási hossz (mm)', type: 'number', placeholder: 'mm' },
  { key: 'quantity',  label: 'Darabszám (db)',     type: 'number', placeholder: 'db' },
];

// Új sor létrejöttekor ebbe az oszlopba fókuszálunk (Szabási hossz).
// Az addRow() a store-ban másolja az előző sor anyagminőség/típus/méret értékeit,
// így a felhasználó egyből a hosszt tudja írni.
const NEW_ROW_FOCUS_COL = COLUMNS.findIndex((c) => c.key === 'cutLength');

function validatePositiveInt(val) {
  const num = parseFloat(val);
  return !isNaN(num) && num > 0 && Number.isInteger(num);
}

function SelectCell({ value, options, placeholder, onChange }) {
  const showCurrentValue = value && !options.includes(value);
  return (
    <select
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      className="w-full bg-input-bg text-text-primary px-2 py-1 rounded text-sm font-body border border-input-border focus:border-input-focus outline-none cursor-pointer"
    >
      <option value="">{placeholder}</option>
      {showCurrentValue && (
        <option value={value} className="text-yellow-400">{value} (importált)</option>
      )}
      {options.map((opt) => (
        <option key={opt} value={opt}>{opt}</option>
      ))}
    </select>
  );
}

function ProductsTable({ rows, onUpdateCell, onAddRow, onRemoveRow, warningCells }) {
  const tableRef = useRef(null);

  // Beállításokból olvassuk a legördülő opciókat
  const materialQualities = useSettingsStore((state) => state.materialQualities);
  const barLengths = useSettingsStore((state) => state.barLengths);

  const qualityOptions = materialQualities.map((q) => q.name).filter(Boolean);
  const typeOptions = barLengths.map((b) => b.type).filter(Boolean);

  // Tab/Enter navigáció: következő cella/sor
  const handleNavigate = useCallback((rowIndex, colIndex, key, shiftKey) => {
    if (!tableRef.current) return;

    if (key === 'Tab' && shiftKey) {
      focusCell(rowIndex, colIndex - 1);
      return;
    }

    let nextRow = rowIndex;
    let nextCol = colIndex;

    if (key === 'Tab' || key === 'Enter') {
      nextCol++;
      if (nextCol >= COLUMNS.length) {
        // Sortörésnél a Szabási hosszra ugrunk (az anyagminőség/típus/méret
        // az előző sorból öröklődik, így csak a hossz + darabszám marad).
        nextCol = NEW_ROW_FOCUS_COL;
        nextRow++;
        // Ha az utolsó soron voltunk, adjunk hozzá újat
        if (nextRow >= rows.length) {
          onAddRow();
          // Kis késleltetés, hogy a DOM frissüljön az új sorral
          setTimeout(() => {
            focusCell(nextRow, nextCol);
          }, 50);
          return;
        }
      }
    }

    focusCell(nextRow, nextCol);
  }, [rows.length, onAddRow]);

  const focusCell = (rowIndex, colIndex) => {
    if (!tableRef.current) return;
    const cell = tableRef.current.querySelector(
      `[data-row="${rowIndex}"][data-col="${colIndex}"]`
    );
    const select = cell?.querySelector('select');
    if (select) select.focus();
    else cell?.querySelector('span')?.click();
  };

  return (
    <div ref={tableRef}>
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-border-subtle">
            <th className="w-10 text-right font-heading text-sm text-text-secondary px-2 py-2">#</th>
            {COLUMNS.map((col) => (
              <th
                key={col.key}
                className="text-left font-heading text-sm text-text-secondary px-2 py-2"
              >
                {col.label}
              </th>
            ))}
            <th className="w-10"></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={row.id} className={`border-b border-border-subtle/50 ${warningCells?.has(row.id) ? 'bg-yellow-500/10 border-l-2 border-l-yellow-400' : 'hover:bg-panel-hover/30'}`}>
              <td className="px-2 py-0.5 text-right text-text-secondary tabular-nums text-sm font-body select-none">
                {rowIndex + 1}
              </td>
              {COLUMNS.map((col, colIndex) => {
                const isCellWarning = warningCells?.get(row.id)?.has(col.key);
                return (
                <td
                  key={col.key}
                  className={`px-1 py-0.5 ${isCellWarning ? 'bg-yellow-500/30 ring-1 ring-inset ring-yellow-400/60 rounded' : ''}`}
                  data-row={rowIndex}
                  data-col={colIndex}
                >
                  {col.type === 'select' ? (
                    <SelectCell
                      value={row[col.key]}
                      options={col.key === 'quality' ? qualityOptions : typeOptions}
                      placeholder={col.placeholder}
                      onChange={(val) => onUpdateCell(row.id, col.key, val)}
                    />
                  ) : (
                    <EditableCell
                      value={row[col.key]}
                      onChange={(val) => {
                        if (col.type === 'number') {
                          const num = parseInt(val, 10);
                          onUpdateCell(row.id, col.key, isNaN(num) ? '' : num);
                        } else {
                          onUpdateCell(row.id, col.key, val);
                        }
                      }}
                      type={col.type}
                      placeholder={col.placeholder}
                      validate={col.type === 'number' ? (v) => v === '' || validatePositiveInt(v) : undefined}
                      onNavigate={(key, shiftKey) => handleNavigate(rowIndex, colIndex, key, shiftKey)}
                    />
                  )}
                </td>
                );
              })}
              <td className="px-1 py-0.5 text-center">
                <IconButton
                  onClick={() => onRemoveRow(row.id)}
                  icon="delete"
                  title="Sor törlése"
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <button
        onClick={() => {
          const newRowIndex = rows.length;
          onAddRow();
          setTimeout(() => {
            focusCell(newRowIndex, NEW_ROW_FOCUS_COL);
          }, 50);
        }}
        className="mt-3 text-accent hover:text-accent-hover font-body text-sm flex items-center gap-1 transition-colors"
      >
        <span className="text-lg leading-none">+</span> Sor hozzáadása
      </button>
    </div>
  );
}

export default ProductsTable;
