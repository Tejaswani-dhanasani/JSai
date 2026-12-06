import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ExternalLink, PlusCircle } from 'lucide-react';
import { createScheme, fetchSchemeAdminStatus } from '../utils/api';
import { CATEGORY_LIST } from '../utils/categoryMeta';
import { publishSchemeUpdate } from '../utils/liveUpdates';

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
};

function splitLines(value) {
  return value
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseEligibility(value) {
  return splitLines(value).map((line, index) => {
    const separator = line.indexOf('|');
    if (separator < 1 || separator === line.length - 1) {
      throw new Error(`Eligibility line ${index + 1} must use: Criterion | condition.`);
    }
    return {
      criteria: line.slice(0, separator).trim(),
      condition: line.slice(separator + 1).trim(),
    };
  });
}

const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#0B3B6E] focus:outline-none focus:ring-2 focus:ring-[#0B3B6E]/15';
const labelClass = 'block text-sm font-bold text-slate-800 mb-1.5';

export default function AdminSchemes() {
  const navigate = useNavigate();
  const [adminSecret, setAdminSecret] = useState('');
  const [form, setForm] = useState(initialForm);
  const [selectedBeneficiaries, setSelectedBeneficiaries] = useState([]);
  const [confirmed, setConfirmed] = useState(false);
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
        if (active) setStatusError(err.message || 'Could not check scheme-management status.');
      })
      .finally(() => {
        if (active) setCheckingStatus(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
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
      eligibility = parseEligibility(form.eligibility);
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
          categories: selectedBeneficiaries,
          confirmedOfficialSources: confirmed,
        },
        adminSecret
      );
      publishSchemeUpdate();
      navigate(`/schemes?search=${encodeURIComponent(created.name)}`, {
        state: { newSchemeName: created.name },
      });
    } catch (err) {
      setError(err.message || 'The scheme could not be added.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm font-semibold text-slate-500">
        Home <span className="mx-2">/</span>
        <span className="text-[#0B3B6E]">Add a scheme</span>
      </nav>

      <header className="bg-white border-t-4 border-[#0B3B6E] border-x border-b border-slate-200 p-6">
        <div className="flex items-center gap-3">
          <PlusCircle className="w-8 h-8 text-[#0B3B6E]" />
          <div>
            <h1 className="text-2xl font-extrabold text-[#0B3B6E]">Add a government scheme</h1>
            <p className="text-sm text-slate-600 mt-1">
              New entries require an admin key and verifiable official government sources.
            </p>
          </div>
        </div>
      </header>

      {checkingStatus ? (
        <div className="bg-white border border-slate-200 p-5 text-sm text-slate-600">
          Checking whether scheme management is enabled…
        </div>
      ) : statusError ? (
        <p role="alert" className="border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          Could not verify scheme-management status: {statusError}
        </p>
      ) : adminEnabled === false ? (
        <div className="flex items-start gap-3 border border-amber-300 bg-amber-50 p-5 text-amber-950">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-bold">Scheme management is disabled</h2>
            <p className="text-sm mt-1">
              The server administrator must configure <code>ADMIN_SCHEME_SECRET</code> before
              schemes can be added.
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 p-5 sm:p-7 space-y-6">
          <div className="border border-blue-200 bg-blue-50 p-4 text-sm text-blue-950">
            <div className="flex gap-2 font-bold">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              Verify details before submission
            </div>
            <p className="mt-1">
              The server checks required fields and HTTPS government-source domains. It cannot
              independently prove that benefit or eligibility claims are accurate; compare every
              claim with the official source before submitting.
            </p>
          </div>

          <div>
            <label htmlFor="adminSecret" className={labelClass}>Administrator key</label>
            <input
              id="adminSecret"
              type="password"
              autoComplete="current-password"
              value={adminSecret}
              onChange={(event) => setAdminSecret(event.target.value)}
              className={inputClass}
              required
            />
            <p className="text-xs text-slate-500 mt-1">The key is sent to the server only for this request and is not saved in the browser.</p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="name" className={labelClass}>Scheme name</label>
              <input id="name" name="name" value={form.name} onChange={updateField} className={inputClass} maxLength={140} required />
            </div>
            <div>
              <label htmlFor="category" className={labelClass}>Category</label>
              <select id="category" name="category" value={form.category} onChange={updateField} className={inputClass} required>
                <option value="">Select category</option>
                {CATEGORY_LIST.map((category) => <option key={category}>{category}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="description" className={labelClass}>Description</label>
            <textarea id="description" name="description" value={form.description} onChange={updateField} className={inputClass} rows={3} maxLength={1200} required />
          </div>
          <div>
            <label htmlFor="benefit" className={labelClass}>Benefits</label>
            <textarea id="benefit" name="benefit" value={form.benefit} onChange={updateField} className={inputClass} rows={3} maxLength={1200} required />
          </div>
          <div>
            <label htmlFor="deliveredBy" className={labelClass}>Implementing department</label>
            <input id="deliveredBy" name="deliveredBy" value={form.deliveredBy} onChange={updateField} className={inputClass} maxLength={240} required />
          </div>

          <div>
            <label htmlFor="eligibility" className={labelClass}>Eligibility criteria</label>
            <textarea
              id="eligibility"
              name="eligibility"
              value={form.eligibility}
              onChange={updateField}
              className={inputClass}
              rows={4}
              placeholder={'Age | Applicant must be 18 or older.\nIncome | Annual family income must be within the notified limit.'}
              required
            />
            <p className="text-xs text-slate-500 mt-1">One criterion per line, formatted as: criterion | required condition</p>
          </div>

          <div>
            <label className={labelClass}>Beneficiary groups</label>
            <div className="flex flex-wrap gap-2">
              {BENEFICIARY_CATEGORIES.map((category) => (
                <label key={category} className="inline-flex items-center gap-2 border border-slate-200 px-3 py-2 text-sm rounded-md">
                  <input type="checkbox" checked={selectedBeneficiaries.includes(category)} onChange={() => toggleBeneficiary(category)} />
                  {category}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="documents" className={labelClass}>Required documents</label>
            <textarea id="documents" name="documents" value={form.documents} onChange={updateField} className={inputClass} rows={3} placeholder="One document per line" required />
          </div>
          <div>
            <label htmlFor="ineligibility" className={labelClass}>Exclusions / ineligibility</label>
            <textarea id="ineligibility" name="ineligibility" value={form.ineligibility} onChange={updateField} className={inputClass} rows={3} placeholder="One exclusion per line; leave blank if none are specified" />
          </div>
          <div>
            <label htmlFor="steps" className={labelClass}>Application steps</label>
            <textarea id="steps" name="steps" value={form.steps} onChange={updateField} className={inputClass} rows={4} placeholder="One step per line" required />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="officialLinks" className={labelClass}>Official application portal URL(s)</label>
              <textarea id="officialLinks" name="officialLinks" value={form.officialLinks} onChange={updateField} className={inputClass} rows={3} placeholder="https://department.gov.in/scheme" required />
            </div>
            <div>
              <label htmlFor="sources" className={labelClass}>Official source URL(s) for facts</label>
              <textarea id="sources" name="sources" value={form.sources} onChange={updateField} className={inputClass} rows={3} placeholder="Official guideline, notification, or scheme page URL" required />
            </div>
          </div>
          <div>
            <label htmlFor="maxIncome" className={labelClass}>Maximum annual family income (optional)</label>
            <input id="maxIncome" name="maxIncome" type="number" min="0" value={form.maxIncome} onChange={updateField} className={inputClass} />
          </div>

          <label className="flex items-start gap-3 border border-slate-300 p-4 text-sm text-slate-800">
            <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} className="mt-0.5" required />
            <span>I checked the scheme’s benefits, eligibility, exclusions, documents, and process against the linked official source(s), and the details are accurate to those sources.</span>
          </label>

          {error && <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">{error}</p>}
          <button type="submit" disabled={submitting || !confirmed || selectedBeneficiaries.length === 0} className="inline-flex items-center gap-2 bg-[#0B3B6E] px-5 py-3 font-bold text-white disabled:opacity-50">
            {submitting ? 'Validating and saving…' : 'Validate and add scheme'}
            <ExternalLink className="w-4 h-4" />
          </button>
        </form>
      )}
    </div>
  );
}
