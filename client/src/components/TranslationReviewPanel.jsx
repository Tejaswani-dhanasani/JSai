import { useState } from 'react';
import { fetchTranslationDrafts, reviewSchemeTranslations } from '../utils/api';
import { formatEligibility, parseEligibility, splitLines } from '../utils/schemeForm';
import { useLanguage } from '../context/LanguageContext';

const emptyTranslations = () => ({
  te: { name: '', description: '', benefit: '', deliveredBy: '', eligibility: '', documents: '', ineligibility: '', steps: '' },
  hi: { name: '', description: '', benefit: '', deliveredBy: '', eligibility: '', documents: '', ineligibility: '', steps: '' },
});

function toFormTranslations(translations) {
  const form = emptyTranslations();
  for (const language of ['te', 'hi']) {
    const source = translations?.[language] || {};
    form[language] = {
      name: source.name || '',
      description: source.description || '',
      benefit: source.benefit || '',
      deliveredBy: source.deliveredBy || '',
      eligibility: formatEligibility(source.eligibility),
      documents: (source.documents || []).join('\n'),
      ineligibility: (source.ineligibility || []).join('\n'),
      steps: (source.steps || []).join('\n'),
    };
  }
  return form;
}

export default function TranslationReviewPanel({ adminSecret }) {
  const { t } = useLanguage();
  const [drafts, setDrafts] = useState(null);
  const [selectedId, setSelectedId] = useState('');
  const [translations, setTranslations] = useState(emptyTranslations);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const inputClass =
    'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#1769AA] focus:outline-none focus:ring-2 focus:ring-blue-100';
  const labelClass = 'mb-1.5 block text-sm font-bold text-slate-800';

  async function loadDrafts() {
    setError('');
    setSaved(false);
    setLoading(true);
    try {
      const data = await fetchTranslationDrafts(adminSecret);
      setDrafts(data);
      const first = data[0];
      setSelectedId(first?._id || '');
      setTranslations(toFormTranslations(first?.translations));
    } catch (err) {
      setError(`${t.adminReviewError}${err.status ? ` (${err.status})` : ''}`);
    } finally {
      setLoading(false);
    }
  }

  function chooseDraft(id) {
    setSelectedId(id);
    setSaved(false);
    setError('');
    const draft = drafts?.find((item) => item._id === id);
    setTranslations(toFormTranslations(draft?.translations));
  }

  function updateField(language, event) {
    const { name, value } = event.target;
    setTranslations((current) => ({
      ...current,
      [language]: { ...current[language], [name]: value },
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const draft = drafts?.find((item) => item._id === selectedId);
    if (!draft) return;
    setError('');
    setSaved(false);
    setSaving(true);
    try {
      const payload = Object.fromEntries(
        ['te', 'hi'].map((language) => {
          const value = translations[language];
          return [
            language,
            {
              ...value,
              eligibility: parseEligibility(value.eligibility, t),
              documents: splitLines(value.documents),
              ineligibility: splitLines(value.ineligibility),
              steps: splitLines(value.steps),
            },
          ];
        })
      );
      await reviewSchemeTranslations(selectedId, payload, adminSecret);
      const remaining = drafts.filter((item) => item._id !== selectedId);
      setDrafts(remaining);
      setSelectedId(remaining[0]?._id || '');
      setTranslations(toFormTranslations(remaining[0]?.translations));
      setSaved(true);
    } catch (err) {
      setError(err.status ? `${t.adminReviewError} (${err.status})` : err.message || t.adminReviewError);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="portal-panel space-y-5 p-5 sm:p-7">
      <header>
        <h2 className="text-xl font-extrabold text-[#12345A]">{t.adminReviewTitle}</h2>
        <p className="mt-1 text-sm text-slate-600">{t.adminReviewHint}</p>
      </header>

      <button
        type="button"
        onClick={loadDrafts}
        disabled={!adminSecret || loading}
        className="rounded-xl bg-[#1769AA] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
      >
        {loading ? t.adminSubmitting : t.adminLoadDrafts}
      </button>
      {saved && <p role="status" className="text-sm font-semibold text-emerald-800">{t.adminReviewSaved}</p>}

      {drafts && drafts.length === 0 && (
        <p role="status" className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
          {t.adminNoDrafts}
        </p>
      )}
      {drafts?.length > 0 && (
        <>
          <div>
            <label htmlFor="translationDraft" className={labelClass}>{t.adminSelectDraft}</label>
            <select
              id="translationDraft"
              value={selectedId}
              onChange={(event) => chooseDraft(event.target.value)}
              className={inputClass}
            >
              {drafts.map((draft) => (
                <option key={draft._id} value={draft._id}>{draft.name}</option>
              ))}
            </select>
          </div>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-5 lg:grid-cols-2">
              {['te', 'hi'].map((language) => {
                const content = translations[language];
                const title = language === 'te' ? t.adminTelugu : t.adminHindi;
                return (
                  <fieldset key={language} className="min-w-0 space-y-3 rounded-xl border border-slate-200 p-4">
                    <legend className="px-2 font-bold text-slate-800">{title}</legend>
                    {[
                      ['name', t.adminName, 'input'],
                      ['description', t.adminDescription, 'textarea'],
                      ['benefit', t.adminBenefits, 'textarea'],
                      ['deliveredBy', t.adminDepartment, 'input'],
                      ['eligibility', t.adminEligibility, 'textarea'],
                      ['documents', t.adminDocuments, 'textarea'],
                      ['ineligibility', t.adminExclusions, 'textarea'],
                      ['steps', t.adminSteps, 'textarea'],
                    ].map(([field, label, type]) => {
                      const id = `${language}-review-${field}`;
                      return (
                        <div key={field}>
                          <label htmlFor={id} className={labelClass}>{label}</label>
                          {type === 'input' ? (
                            <input id={id} name={field} value={content[field]} onChange={(event) => updateField(language, event)} className={inputClass} required />
                          ) : (
                            <textarea
                              id={id}
                              name={field}
                              value={content[field]}
                              onChange={(event) => updateField(language, event)}
                              className={inputClass}
                              rows={field === 'eligibility' || field === 'steps' ? 4 : 3}
                              required={field !== 'ineligibility'}
                            />
                          )}
                        </div>
                      );
                    })}
                  </fieldset>
                );
              })}
            </div>
            {error && <p role="alert" className="text-sm font-semibold text-rose-800">{error}</p>}
            <button type="submit" disabled={saving} className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">
              {saving ? t.adminSubmitting : t.adminMarkReviewed}
            </button>
          </form>
        </>
      )}
      {error && !drafts?.length && <p role="alert" className="text-sm font-semibold text-rose-800">{error}</p>}
    </section>
  );
}
