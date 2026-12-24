import { useEffect, useState } from 'react';
import { Download, FileText, X } from 'lucide-react';
import { formatFileSize, getPdfRecord, type ChapterPdfMeta } from '../lib/pdfStore';

interface PdfViewerModalProps {
  pdf: ChapterPdfMeta | null;
  onClose: () => void;
}

export function PdfViewerModal({ pdf, onClose }: PdfViewerModalProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!pdf) {
      setObjectUrl(null);
      setError(null);
      return;
    }

    let cancelled = false;
    let activeUrl: string | null = null;
    setLoading(true);
    setError(null);

    getPdfRecord(pdf.id)
      .then((rec) => {
        if (cancelled) return;
        if (!rec) {
          setError('This PDF could not be found in local storage.');
          return;
        }
        activeUrl = URL.createObjectURL(rec.blob);
        setObjectUrl(activeUrl);
      })
      .catch(() => {
        if (!cancelled) setError('Could not open this PDF.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, [pdf]);

  useEffect(() => {
    if (!pdf) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [pdf, onClose]);

  if (!pdf) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`PDF preview: ${pdf.name}`}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl h-[88vh] bg-[#0E1013] border border-[#3B4252] flex flex-col overflow-hidden v4-shell-shadow"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-2.5 bg-[#111418] border-b border-[#242933] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="w-4 h-4 text-[#FF5A36] shrink-0" />
            <div className="min-w-0">
              <div className="font-mono text-xs font-bold text-white truncate">
                {pdf.name}
              </div>
              <div className="font-mono text-[10px] text-[#8C96A5]">
                {formatFileSize(pdf.size)} · Saved in this browser
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {objectUrl && (
              <a
                href={objectUrl}
                download={pdf.name}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#15181E] hover:bg-[#1C212A] border border-[#3B4252] font-mono text-[11px] font-bold uppercase text-white transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close PDF viewer"
              className="inline-flex items-center justify-center w-8 h-8 bg-[#15181E] hover:bg-[#FF5A36] border border-[#3B4252] hover:border-[#FF5A36] text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 bg-[#0C0D0E] flex items-center justify-center">
          {loading ? (
            <span className="font-mono text-xs text-[#8C96A5]">Loading PDF...</span>
          ) : error ? (
            <span className="font-mono text-xs text-[#FF5A36] px-6 text-center">{error}</span>
          ) : objectUrl ? (
            <iframe
              src={objectUrl}
              title={pdf.name}
              className="w-full h-full border-0 bg-white"
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
