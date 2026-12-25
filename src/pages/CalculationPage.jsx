// Kalkulációs főoldal — P14 sticky fejléc + P16 csoportosított táblázat
import { useMemo, useState } from 'react';
import useCalculationStore from '../store/calculationStore';
import useSettingsStore from '../store/settingsStore';
import {
  buildBarLengthResolver, calculatePackingWithSolutions, getGroupKey, summarizeForDisplay,
} from '../utils/binPacking';
import { exportCalculationToExcel } from '../utils/excelExport';
import { exportCalculationToPdf } from '../utils/pdfExport';
import { exportCuttingPlanToPdf } from '../utils/cuttingPlanPdf';
import { buildCalculationTsv, copyTextToClipboard } from '../utils/clipboardExport';
import NumericInput from '../components/ui/NumericInput';
import CalculationGroupedTable from '../components/calculation/CalculationGroupedTable';
import ProblemsPanel from '../components/calculation/ProblemsPanel';
import StartPanel from '../components/calculation/StartPanel';
import SummaryCards from '../components/calculation/SummaryCards';

function CalculationPage() {
  const rows                 = useCalculationStore((s) => s.rows);
  const cutLossOverride      = useCalculationStore((s) => s.cutLossOverride);
  const setCountOverride     = useCalculationStore((s) => s.setCountOverride);
  const setCutLossOverride   = useCalculationStore((s) => s.setCutLossOverride);
  const setSetCountOverride  = useCalculationStore((s) => s.setSetCountOverride);
  const setRowSolution       = useCalculationStore((s) => s.setRowSolution);
  const clearRowSolution     = useCalculationStore((s) => s.clearRowSolution);
  const barLengthOverrides   = useCalculationStore((s) => s.barLengthOverrides);
  const setBarLengthOverride = useCalculationStore((s) => s.setBarLengthOverride);
  const projectName          = useCalculationStore((s) => s.projectName);
  const setProjectName       = useCalculationStore((s) => s.setProjectName);

  const barLengths       = useSettingsStore((s) => s.barLengths);
  const defaultCutLoss   = useSettingsStore((s) => s.defaultCutLoss);
  const defaultSetCount  = useSettingsStore((s) => s.defaultSetCount);

  const effectiveCutLoss  = cutLossOverride  ?? defaultCutLoss;
  const effectiveSetCount = setCountOverride ?? defaultSetCount;

  const result = useMemo(
    () => summarizeForDisplay(calculatePackingWithSolutions({
      rows,
      barLengths,
      cutLoss:  effectiveCutLoss,
      setCount: effectiveSetCount,
      barLengthOverrides,
    })),
    [rows, barLengths, effectiveCutLoss, effectiveSetCount, barLengthOverrides],
  );

  // Adott típushoz tartozó beállított szálhossz feloldása
  const resolveBar = useMemo(() => buildBarLengthResolver(barLengths), [barLengths]);
  const resolveBarLengthForType = (type) => resolveBar(type).length;
  // A megoldás-dialógusnak a csoport átírt szálhosszával kell számolnia
  const resolveBarLengthForRow = (row) =>
    barLengthOverrides[getGroupKey(row)] ?? resolveBarLengthForType(row.type);

  const hasData = rows.length > 0;
  const { summary } = result;

  // P21: vágólap-másolás visszajelzés
  const [copyStatus, setCopyStatus] = useState('idle'); // 'idle' | 'copied' | 'error'
  const handleCopy = async () => {
    try {
      const tsv = buildCalculationTsv(result.groups, effectiveCutLoss, {
        projectName,
        setCount: effectiveSetCount,
      });
      await copyTextToClipboard(tsv);
      setCopyStatus('copied');
    } catch (err) {
      console.error('Vágólap másolás hiba:', err);
      setCopyStatus('error');
    }
    setTimeout(() => setCopyStatus('idle'), 2000);
  };

  const [pdfError, setPdfError] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const handlePdfExport = async () => {
    if (pdfBusy) return;
    setPdfBusy(true);
    setPdfError(false);
    try {
      await exportCalculationToPdf({
        groups: result.groups,
        cutLoss: effectiveCutLoss,
        projectName,
        setCount: effectiveSetCount,
      });
    } catch (err) {
      console.error('PDF export hiba:', err);
      setPdfError(true);
    } finally {
      setPdfBusy(false);
    }
  };

  const [planPdfBusy, setPlanPdfBusy] = useState(false);
  const handlePlanPdfExport = async () => {
    if (planPdfBusy) return;
    setPlanPdfBusy(true);
    setPdfError(false);
    try {
      await exportCuttingPlanToPdf({
        groups: result.groups,
        cutLoss: effectiveCutLoss,
        projectName,
        setCount: effectiveSetCount,
      });
    } catch (err) {
      console.error('Szabási terv PDF hiba:', err);
      setPdfError(true);
    } finally {
      setPlanPdfBusy(false);
    }
  };

  if (!hasData) {
    return (
      <main className="max-w-7xl mx-auto px-4 py-6">
        <StartPanel />
      </main>
    );
  }

  return (
    <>
      {/* Összesítő — görgetéskor is látható marad */}
      <div className="md:sticky md:top-14 z-30 bg-app-bg/95 border-b border-border-subtle">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <SummaryCards groups={result.groups} summary={summary} />
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 py-6">
        <h1 className="font-heading text-2xl text-text-primary mb-4">
          Kalkuláció
        </h1>

        <div className="bg-panel border border-border-subtle rounded-panel p-4 mb-6 flex flex-wrap items-start gap-x-6 gap-y-4">
          <div className="flex-1 min-w-60 flex flex-col gap-1">
            <label
              htmlFor="project-name"
              className="font-body text-sm text-text-primary font-medium"
            >
              Projekt neve
            </label>
            <input
              id="project-name"
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="pl. Csarnok-2026 (opcionális)"
              maxLength={120}
              className="w-full bg-input-bg text-text-primary px-3 py-2 rounded text-sm font-body
                outline-none border border-input-border focus:border-input-focus"
            />
          </div>
          <NumericInput
            label="Szettek száma"
            value={effectiveSetCount}
            onChange={(v) => setSetCountOverride(v === defaultSetCount ? null : v)}
            min={1}
            step={1}
          />
          <NumericInput
            label="Vágási veszteség"
            unit="mm"
            value={effectiveCutLoss}
            onChange={(v) => setCutLossOverride(v === defaultCutLoss ? null : v)}
            min={0}
            max={100}
            step={0.5}
            allowDecimal
          />
        </div>

            <ProblemsPanel
              rows={rows}
              errors={result.errors}
              resolveBarLengthForRow={resolveBarLengthForRow}
              onSetSolution={setRowSolution}
              onClearSolution={clearRowSolution}
            />

            <div className="bg-panel border border-border-subtle rounded-panel p-6">
              {result.errors.some((e) => e.reason === 'invalid_row') && (
                <div className="mb-5 p-3 bg-danger/10 border border-danger/40 rounded">
                  <p className="font-body text-danger text-sm font-medium">
                    {result.errors.filter((e) => e.reason === 'invalid_row').length} sor érvénytelen
                    értékekkel — ellenőrizd a Darabok táblázatban.
                  </p>
                </div>
              )}
              {result.groups.length > 0 ? (
                <>
                  <div className="flex flex-wrap justify-end gap-2 mb-4">
                    <button
                      type="button"
                      onClick={handleCopy}
                      className={`inline-flex items-center gap-2 px-4 py-2 rounded font-body text-sm font-medium transition-colors border ${
                        copyStatus === 'copied'
                          ? 'bg-status-green/15 border-status-green text-status-green'
                          : copyStatus === 'error'
                            ? 'bg-danger/15 border-danger text-danger'
                            : 'bg-panel border-border-subtle text-text-primary hover:bg-panel-hover'
                      }`}
                    >
                      {copyStatus === 'copied'
                        ? 'Másolva!'
                        : copyStatus === 'error'
                          ? 'Hiba — próbáld újra'
                          : 'Másolás vágólapra'}
                    </button>
                    <button
                      type="button"
                      onClick={handlePdfExport}
                      disabled={pdfBusy}
                      className="inline-flex items-center gap-2 bg-panel border border-border-subtle text-text-primary hover:bg-panel-hover disabled:opacity-50 disabled:cursor-wait px-4 py-2 rounded font-body text-sm font-medium transition-colors"
                    >
                      {pdfBusy ? 'PDF készül…' : 'Exportálás PDF-be'}
                    </button>
                    <button
                      type="button"
                      onClick={handlePlanPdfExport}
                      disabled={planPdfBusy}
                      className="inline-flex items-center gap-2 bg-panel border border-border-subtle text-text-primary hover:bg-panel-hover disabled:opacity-50 disabled:cursor-wait px-4 py-2 rounded font-body text-sm font-medium transition-colors"
                    >
                      {planPdfBusy ? 'PDF készül…' : 'Szabási terv PDF'}
                    </button>
                    <button
                      type="button"
                      onClick={() => exportCalculationToExcel({
                        groups: result.groups,
                        cutLoss: effectiveCutLoss,
                        projectName,
                        setCount: effectiveSetCount,
                      })}
                      className="inline-flex items-center gap-2 bg-accent hover:bg-accent-hover text-white px-4 py-2 rounded font-body text-sm font-medium transition-colors"
                    >
                      Exportálás Excel-be
                    </button>
                  </div>
                  {pdfError && (
                    <p role="alert" className="font-body text-sm text-danger text-right mb-4">
                      A PDF elkészítése nem sikerült. Próbáld újra.
                    </p>
                  )}
                  <CalculationGroupedTable
                    groups={result.groups}
                    cutLoss={effectiveCutLoss}
                    resolveDefaultBarLength={resolveBarLengthForType}
                    onSetBarLengthOverride={setBarLengthOverride}
                    onResetBarLengthOverride={(key) => setBarLengthOverride(key, null)}
                  />
                </>
              ) : (
                <p className="font-body text-text-secondary text-sm text-center py-8">
                  Nincs packolható sor — minden adatot kihagytál vagy hibásak.
                </p>
              )}
            </div>
      </main>
    </>
  );
}

export default CalculationPage;
