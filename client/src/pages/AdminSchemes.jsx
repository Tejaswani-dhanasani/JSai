import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ExternalLink, PlusCircle } from 'lucide-react';
import { createScheme, fetchSchemeAdminStatus } from '../utils/api';
import { CATEGORY_LIST } from '../utils/categoryMeta';
import { publishSchemeUpdate } from '../utils/liveUpdates';
import { useLanguage } from '../context/LanguageContext';
import { parseEligibility, splitLines } from '../utils/schemeForm';
import TranslationReviewPanel from '../components/TranslationReviewPanel';

const BENEFICIARY_CATEGORIES = [
  'All',
  'Farmer',
  'Student',
  'Women',
  'SC',
  'ST',
  'BC',
  'OC',
  'Minority',
  'Senior Citizen',
  'Worker',
  'Artisan',
];

const initialForm = {
  name: '',
  category: '',
  description: '',
  benefit: '',
  deliveredBy: '',
  eligibility: '',
  documents: '',
  ineligibility: '',
  steps: '',
  officialLinks: '',
  sources: '',
  maxIncome: '',
  translations: {
    te: { name: '', description: '', benefit: '', deliveredBy: '', eligibility: '', documents: '', ineligibility: '', steps: '' },
    hi: { name: '', description: '', benefit: '', deliveredBy: '', eligibility: '', documents: '', ineligibility: '', steps: '' },
  },
};

const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#1769AA] focus:outline-none focus:ring-2 focus:ring-blue-100';
const labelClass = 'block text-sm font-bold text-slate-800 mb-1.5';

export default function AdminSchemes() {
  const { t, translateCategory, translateBeneficiary } = useLanguage();
  const navigate = useNavigate();
  const [adminSecret, setAdminSecret] = useState('');
  const [form, setForm] = useState(initialForm);
  const [selectedBeneficiaries, setSelectedBeneficiaries] = useState([]);
  const [confirmed, setConfirmed] = useState(false);
  const [translationsConfirmed, setTranslationsConfirmed] = useState(false);
  const [adminEnabled, setAdminEnabled] = useState(null);
  const [statusError, setStatusError] = useState('');
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchSchemeAdminStatus()
      .then(({ enabled }) => {
        if (active) setAdminEnabled(enabled);
      })
      .catch((err) => {
        if (active) setStatusError(`${t.adminStatusError}${err.status ? ` (${err.status})` : ''}`);
      })
      .finally(() => {
        if (active) setCheckingStatus(false);
      });
    return () => {
      active = false;
    };
  }, [t.adminStatusError]);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function updateTranslation(language, event) {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      translations: {
        ...current.translations,
        [language]: { ...current.translations[language], [name]: value },
      },
    }));
  }

  function toggleBeneficiary(category) {
    setSelectedBeneficiaries((current) =>
      current.includes(category)
        ? current.filter((item) => item !== category)
        : [...current, category]
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    let eligibility;
    try {
      eligibility = parseEligibility(form.eligibility, t);
    } catch (err) {
      setError(err.message);
      return;
    }

    setSubmitting(true);
    try {
      const created = await createScheme(
        {
          ...form,
          eligibility,
          documents: splitLines(form.documents),
          ineligibility: splitLines(form.ineligibility),
          steps: splitLines(form.steps),
          officialLinks: splitLines(form.officialLinks),
          sources: splitLines(form.sources),
          translations: Object.fromEntries(
            ['te', 'hi'].map((language) => {
              const content = form.translations[language];
              return [
                language,
                {
                  ...content,
                  eligibility: parseEligibility(content.eligibility, t),
                  documents: splitLines(content.documents),
                  ineligibility: splitLines(content.ineligibility),
                  steps: splitLines(content.steps),
                },
              ];
            })
          ),
          categories: selectedBeneficiaries,
          confirmedOfficialSources: confirmed,
          confirmedTranslations: translationsConfirmed,
        },
        adminSecret
      );
      publishSchemeUpdate();
      navigate(`/schemes?search=${encodeURIComponent(created.name)}`, {
        state: { newSchemeName: created.name },
      });
    } catch (err) {
      setError(err.status ? `${t.adminSaveError} (${err.status})` : err.message || t.adminSaveError);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="portal-container page-enter max-w-4xl space-y-6 py-8">
      <nav aria-label={t.breadcrumbLabel} className="text-sm font-semibold text-slate-500">
        {t.breadcrumbHome} <span className="mx-2">/</span>
        <span className="text-[#1769AA]">{t.adminBreadcrumb}</span>
      </nav>

      <header className="portal-panel p-6">
        <div className="flex items-center gap-3">
          <PlusCircle className="w-8 h-8 text-[#1769AA]" />
          <div>
            <h1 className="text-2xl font-extrabold text-[#12345A]">{t.adminTitle}</h1>
            <p className="text-sm text-slate-600 mt-1">
              {t.adminSubtitle}
            </p>
          </div>
        </div>
      </header>

      {statusError ? (
        <p role="alert" className="border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          {t.adminServiceUnavailable} {statusError}
        </p>
      ) : !checkingStatus && adminEnabled === false ? (
        <div className="flex items-start gap-3 border border-amber-300 bg-amber-50 p-5 text-amber-950">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-bold">{t.adminDisabledTitle}</h2>
            <p className="text-sm mt-1">
              {t.adminDisabledBody}
            </p>
          </div>
        </div>
      ) : null}
      <form onSubmit={handleSubmit} className="portal-panel space-y-6 p-5 sm:p-7">
          <div className="border border-blue-200 bg-blue-50 p-4 text-sm text-blue-950">
            <div className="flex gap-2 font-bold">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              {t.adminVerifyTitle}
            </div>
            <p className="mt-1">
              {t.adminVerifyBody}
            </p>
          </div>

          <div>
            <label htmlFor="adminSecret" className={labelClass}>{t.adminSecret}</label>
            <input
              id="adminSecret"
              type="password"
              autoComplete="current-password"
              value={adminSecret}
              onChange={(event) => setAdminSecret(event.target.value)}
              className={inputClass}
              required
            />
            <p className="text-xs text-slate-500 mt-1">{t.adminSecretPrivacy}</p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="name" className={labelClass}>{t.adminName}</label>
              <input id="name" name="name" value={form.name} onChange={updateField} className={inputClass} maxLength={140} required />
            </div>
            <div>
              <label htmlFor="category" className={labelClass}>{t.adminCategory}</label>
              <select id="category" name="category" value={form.category} onChange={updateField} className={inputClass} required>
                <option value="">{t.adminSelectCategory}</option>
                {CATEGORY_LIST.map((category) => <option key={category} value={category}>{translateCategory(category)}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="description" className={labelClass}>{t.adminDescription}</label>
            <textarea id="description" name="description" value={form.description} onChange={updateField} className={inputClass} rows={3} maxLength={1200} required />
          </div>
          <div>
            <label htmlFor="benefit" className={labelClass}>{t.adminBenefits}</label>
            <textarea id="benefit" name="benefit" value={form.benefit} onChange={updateField} className={inputClass} rows={3} maxLength={1200} required />
          </div>
          <div>
            <label htmlFor="deliveredBy" className={labelClass}>{t.adminDepartment}</label>
            <input id="deliveredBy" name="deliveredBy" value={form.deliveredBy} onChange={updateField} className={inputClass} maxLength={240} required />
          </div>

          <div>
            <label htmlFor="eligibility" className={labelClass}>{t.adminEligibility}</label>
            <textarea
              id="eligibility"
              name="eligibility"
              value={form.eligibility}
              onChange={updateField}
              className={inputClass}
              rows={4}
              required
            />
            <p className="text-xs text-slate-500 mt-1">{t.adminEligibilityHint}</p>
          </div>

          <div>
            <label className={labelClass}>{t.adminBeneficiaries}</label>
            <div className="flex flex-wrap gap-2">
              {BENEFICIARY_CATEGORIES.map((category) => (
                <label key={category} className="inline-flex items-center gap-2 border border-slate-200 px-3 py-2 text-sm rounded-md">
                  <input type="checkbox" checked={selectedBeneficiaries.includes(category)} onChange={() => toggleBeneficiary(category)} />
                  {translateBeneficiary(category)}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="documents" className={labelClass}>{t.adminDocuments}</label>
            <textarea id="documents" name="documents" value={form.documents} onChange={updateField} className={inputClass} rows={3} placeholder={t.adminOneDocument} required />
          </div>
          <div>
            <label htmlFor="ineligibility" className={labelClass}>{t.adminExclusions}</label>
            <textarea id="ineligibility" name="ineligibility" value={form.ineligibility} onChange={updateField} className={inputClass} rows={3} placeholder={t.adminExclusionsPlaceholder} />
          </div>
          <div>
            <label htmlFor="steps" className={labelClass}>{t.adminSteps}</label>
            <textarea id="steps" name="steps" value={form.steps} onChange={updateField} className={inputClass} rows={4} placeholder={t.adminOneStep} required />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="officialLinks" className={labelClass}>{t.adminOfficialUrls}</label>
              <textarea id="officialLinks" name="officialLinks" value={form.officialLinks} onChange={updateField} className={inputClass} rows={3} placeholder="https://department.gov.in/scheme" required />
            </div>
            <div>
              <label htmlFor="sources" className={labelClass}>{t.adminSourceUrls}</label>
              <textarea id="sources" name="sources" value={form.sources} onChange={updateField} className={inputClass} rows={3} placeholder={t.adminSourcePlaceholder} required />
            </div>
          </div>
          <div>
            <label htmlFor="maxIncome" className={labelClass}>{t.adminMaxIncome}</label>
            <input id="maxIncome" name="maxIncome" type="number" min="0" value={form.maxIncome} onChange={updateField} className={inputClass} />
          </div>

          <section className="space-y-4 border-t border-slate-200 pt-5">
            <div>
              <h2 className="text-lg font-extrabold text-[#12345A]">{t.adminTranslationTitle}</h2>
              <p className="mt-1 text-sm text-slate-600">{t.adminTranslationHint}</p>
            </div>
            <div className="grid gap-5 lg:grid-cols-2">
              {['te', 'hi'].map((language) => {
                const content = form.translations[language];
                const title = language === 'te' ? t.adminTelugu : t.adminHindi;
                const update = (event) => updateTranslation(language, event);
                return (
                  <fieldset key={language} className="min-w-0 space-y-3 rounded-xl border border-slate-200 p-4">
                    <legend className="px-2 font-bold text-slate-800">{title}</legend>
                    <div>
                      <label htmlFor={`${language}-name`} className={labelClass}>{t.adminName}</label>
                      <input id={`${language}-name`} name="name" value={content.name} onChange={update} className={inputClass} maxLength={280} required />
                    </div>
                    <div>
                      <label htmlFor={`${language}-description`} className={labelClass}>{t.adminDescription}</label>
                      <textarea id={`${language}-description`} name="description" value={content.description} onChange={update} className={inputClass} rows={3} maxLength={2400} required />
                    </div>
                    <div>
                      <label htmlFor={`${language}-benefit`} className={labelClass}>{t.adminBenefits}</label>
                      <textarea id={`${language}-benefit`} name="benefit" value={content.benefit} onChange={update} className={inputClass} rows={3} maxLength={2400} required />
                    </div>
                    <div>
                      <label htmlFor={`${language}-deliveredBy`} className={labelClass}>{t.adminDepartment}</label>
                      <input id={`${language}-deliveredBy`} name="deliveredBy" value={content.deliveredBy} onChange={update} className={inputClass} maxLength={480} required />
                    </div>
                    <div>
                      <label htmlFor={`${language}-eligibility`} className={labelClass}>{t.adminEligibility}</label>
                      <textarea id={`${language}-eligibility`} name="eligibility" value={content.eligibility} onChange={update} className={inputClass} rows={4} required />
                      <p className="mt-1 text-xs text-slate-500">{t.adminEligibilityHint}</p>
                    </div>
                    <div>
                      <label htmlFor={`${language}-documents`} className={labelClass}>{t.adminDocuments}</label>
                      <textarea id={`${language}-documents`} name="documents" value={content.documents} onChange={update} className={inputClass} rows={3} placeholder={t.adminOneDocument} required />
                    </div>
                    <div>
                      <label htmlFor={`${language}-ineligibility`} className={labelClass}>{t.adminExclusions}</label>
                      <textarea id={`${language}-ineligibility`} name="ineligibility" value={content.ineligibility} onChange={update} className={inputClass} rows={3} placeholder={t.adminExclusionsPlaceholder} />
                    </div>
                    <div>
                      <label htmlFor={`${language}-steps`} className={labelClass}>{t.adminSteps}</label>
                      <textarea id={`${language}-steps`} name="steps" value={content.steps} onChange={update} className={inputClass} rows={4} placeholder={t.adminOneStep} required />
                    </div>
                  </fieldset>
                );
              })}
            </div>
            <label className="flex items-start gap-3 border border-slate-300 p-4 text-sm text-slate-800">
              <input type="checkbox" checked={translationsConfirmed} onChange={(event) => setTranslationsConfirmed(event.target.checked)} className="mt-0.5" required />
              <span>{t.adminTranslationConfirm}</span>
            </label>
          </section>

          <label className="flex items-start gap-3 border border-slate-300 p-4 text-sm text-slate-800">
            <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} className="mt-0.5" required />
            <span>{t.adminSourceConfirm}</span>
          </label>

          {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">{error}</p>}
          <button type="submit" disabled={submitting || !confirmed || !translationsConfirmed || selectedBeneficiaries.length === 0} className="inline-flex items-center gap-2 rounded-xl bg-[#1769AA] px-5 py-3 font-bold text-white disabled:opacity-50">
            {submitting ? t.adminSubmitting : t.adminSubmit}
            <ExternalLink className="w-4 h-4" />
          </button>
      </form>
      <TranslationReviewPanel adminSecret={adminSecret} />
    </div>
  );
}
