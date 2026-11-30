import { useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import type { AiAssistResult, LanguageCode } from '../types';
import { t } from '../utils/i18n';

interface AiAssistBoxProps {
  language: LanguageCode;
  initialText?: string;
  onApplySuggestion: (result: AiAssistResult) => void;
}

export function AiAssistBox({ language, initialText = '', onApplySuggestion }: AiAssistBoxProps) {
  const [prompt, setPrompt] = useState(initialText);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiAssistResult | null>(null);

  const handleAnalyze = async () => {
    const trimmed = prompt.trim();
    if (!trimmed) {
      setError('Type a short line like "my kitchen tap is leaking".');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const suggestion = await api.analyzeProblemWithAI(trimmed, language);
      setResult(suggestion);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI helper.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-orange-600" aria-hidden="true" />
          <h2 className="text-sm font-bold text-slate-900">{t(language, 'aiAssistTitle')}</h2>
        </div>
        <span className="text-xs text-slate-500">Auto-picks category & urgency</span>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder='Try: "my kitchen tap is leaking"'
          className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-600"
        />
        <button
          type="button"
          onClick={handleAnalyze}
          disabled={loading}
          className="min-h-[44px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Analyzing...</span>
            </>
          ) : (
            <span>{t(language, 'aiAssistBtn')}</span>
          )}
        </button>
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-rose-700 bg-rose-50 px-3 py-2 rounded-xl">
          {error}
        </p>
      )}

      {result && (
        <div className="p-3.5 rounded-xl bg-orange-50 border border-orange-200 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-slate-800">
              Suggested: <span className="text-orange-700 font-bold">{result.category}</span> ·{' '}
              Urgency: <span className="text-slate-900 font-bold">{result.urgency}</span>
            </div>
            <button
              type="button"
              onClick={() => onApplySuggestion(result)}
              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold whitespace-nowrap"
            >
              Use This & Find Workers
            </button>
          </div>
          <p className="text-sm text-slate-800">{result.refinedDescription}</p>
          <p className="text-xs text-slate-600">Tip: {result.suggestedToolsOrTip}</p>
        </div>
      )}
    </div>
  );
}
