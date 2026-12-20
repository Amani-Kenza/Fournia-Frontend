import React, { useState } from 'react';
import { Download, Upload, X } from 'lucide-react';
import { useI18n } from '../i18n';
import { openCsvFilePicker, parseCsvRows } from '../utils/csv';

interface CsvToolbarProps {
  onExport: () => void;
  onImportRows?: (rows: string[][]) => Promise<number>;
  importHint?: string;
}

export const CsvToolbar: React.FC<CsvToolbarProps> = ({
  onExport,
  onImportRows,
  importHint,
}) => {
  const { locale } = useI18n();
  const isAr = locale === 'ar';
  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [importing, setImporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onImportRows) return;
    const rows = parseCsvRows(csvText);
    if (rows.length === 0) {
      setErrorMsg(isAr ? 'الملف فارغ.' : 'Fichier CSV vide.');
      return;
    }
    setImporting(true);
    setErrorMsg(null);
    try {
      const count = await onImportRows(rows);
      if (count === 0) {
        setErrorMsg(isAr ? 'لم يتم العثور على صفوف صالحة.' : 'Aucune ligne valide détectée.');
        return;
      }
      setCsvText('');
      setImportOpen(false);
    } catch (err: any) {
      setErrorMsg(err?.message || (isAr ? 'فشل الاستيراد.' : 'Erreur lors de l’importation.'));
    } finally {
      setImporting(false);
    }
  };

  return (
    <>
      <div className="inline-flex items-center gap-2">
        <button
          type="button"
          onClick={onExport}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs font-semibold text-on-surface hover:bg-surface-container-low"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{isAr ? 'تصدير CSV' : 'Exporter CSV'}</span>
        </button>

        {onImportRows && (
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setImportOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs font-semibold text-primary hover:bg-surface-container-low"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{isAr ? 'استيراد CSV' : 'Importer CSV'}</span>
          </button>
        )}
      </div>

      {importOpen && onImportRows && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 p-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant">
              <h2 className="font-display font-bold text-base text-primary">
                {isAr ? 'استيراد ملف CSV' : 'Importer des données (CSV)'}
              </h2>
              <button type="button" onClick={() => setImportOpen(false)} className="p-1 rounded hover:bg-surface-container-low">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleImport} className="p-5 space-y-3">
              {importHint && <p className="text-xs text-on-surface-variant">{importHint}</p>}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openCsvFilePicker((content) => setCsvText(content))}
                  className="px-3 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold text-primary hover:bg-surface-container-low"
                >
                  {isAr ? 'اختيار ملف CSV...' : 'Choisir un fichier CSV...'}
                </button>
              </div>
              <textarea
                rows={6}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder="Collez votre CSV ici..."
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low/40 px-3 py-2 text-xs font-mono"
              />
              {errorMsg && <p className="text-xs text-error font-medium">{errorMsg}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold"
                >
                  {isAr ? 'إلغاء' : 'Annuler'}
                </button>
                <button
                  type="submit"
                  disabled={importing}
                  className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold disabled:opacity-50"
                >
                  {importing ? (isAr ? 'جاري الاستيراد...' : 'Importation...') : isAr ? 'استيراد' : 'Importer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
