import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { fetchIndianLocationState, fetchIndianStates } from '../utils/locations';

const INITIAL_FORM = {
  name: '',
  state: '',
  district: '',
  mandal: '',
  village: '',
  mobileNumber: '',
  gender: '',
  age: '',
  email: '',
  password: '',
  confirmPassword: '',
};

const GENDER_OPTIONS = ['male', 'female', 'non_binary', 'other', 'prefer_not_to_say'];

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { t } = useLanguage();
  const { user, loading: authLoading, error: authError, login, register } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState(INITIAL_FORM);
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [states, setStates] = useState([]);
  const [statesLoading, setStatesLoading] = useState(true);
  const [statesLoadFailed, setStatesLoadFailed] = useState(false);
  const [locationStateCode, setLocationStateCode] = useState('');
  const [locationData, setLocationData] = useState(null);
  const [locationDataLoading, setLocationDataLoading] = useState(false);
  const [locationDataFailed, setLocationDataFailed] = useState(false);
  const [districtCode, setDistrictCode] = useState('');
  const [mandalCode, setMandalCode] = useState('');
  const locationRequestId = useRef(0);

  useEffect(() => {
    if (!isRegister) return undefined;
    let active = true;
    setStatesLoading(true);
    fetchIndianStates()
      .then((items) => {
        if (active) {
          setStates(items);
          setStatesLoadFailed(false);
        }
      })
      .catch((loadError) => {
        console.error('Unable to load Indian state options.', loadError);
        if (active) setStatesLoadFailed(true);
      })
      .finally(() => {
        if (active) setStatesLoading(false);
      });

    return () => {
      active = false;
      locationRequestId.current += 1;
    };
  }, [isRegister]);

  if (!authLoading && user) return <Navigate to="/dashboard" replace />;

  function updateField(field) {
    return (event) => {
      const { value } = event.target;
      setForm((current) => ({ ...current, [field]: value }));
    };
  }

  function loadLocationData(stateCode) {
    const requestId = ++locationRequestId.current;
    setLocationData(null);
    setLocationDataFailed(false);
    setLocationDataLoading(Boolean(stateCode));
    if (!stateCode) return;

    fetchIndianLocationState(stateCode)
      .then((data) => {
        if (requestId === locationRequestId.current) setLocationData(data);
      })
      .catch((loadError) => {
        console.error(`Unable to load location options for state ${stateCode}.`, loadError);
        if (requestId === locationRequestId.current) setLocationDataFailed(true);
      })
      .finally(() => {
        if (requestId === locationRequestId.current) setLocationDataLoading(false);
      });
  }

  function handleStateChange(event) {
    const code = event.target.value;
    const selectedState = states.find((item) => item.code === code);
    setLocationStateCode(code);
    setDistrictCode('');
    setMandalCode('');
    setForm((current) => ({
      ...current,
      state: selectedState?.name || '',
      district: '',
      mandal: '',
      village: '',
    }));
    loadLocationData(code);
  }

  function handleDistrictChange(event) {
    const code = event.target.value;
    const selectedDistrict = locationData?.districts.find((item) => item.code === code);
    setDistrictCode(code);
    setMandalCode('');
    setForm((current) => ({
      ...current,
      district: selectedDistrict?.name || '',
      mandal: '',
      village: '',
    }));
  }

  function handleMandalChange(event) {
    const code = event.target.value;
    const selectedMandal = locationData?.districts
      .find((district) => district.code === districtCode)
      ?.mandals.find((item) => item.code === code);
    setMandalCode(code);
    setForm((current) => ({
      ...current,
      mandal: selectedMandal?.name || '',
      village: '',
    }));
  }

  async function retryStateOptions() {
    setStatesLoading(true);
    setStatesLoadFailed(false);
    try {
      setStates(await fetchIndianStates());
    } catch (loadError) {
      console.error('Unable to load Indian state options.', loadError);
      setStatesLoadFailed(true);
    } finally {
      setStatesLoading(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (isRegister && form.password !== form.confirmPassword) {
      setError(t.authPasswordMismatch);
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        await register({ ...form, age: Number(form.age), email: form.email.trim() });
      } else {
        await login({ identifier: identifier.trim(), password: form.password });
      }
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  const fieldClass = 'block space-y-2 text-sm font-semibold text-slate-700';
  const inputClass = 'portal-input';
  const selectedDistrict = locationData?.districts.find((item) => item.code === districtCode);

  return (
    <section className="portal-container page-enter grid min-h-[72vh] items-center gap-8 py-12 lg:grid-cols-[1fr_0.95fr]">
      <div className="max-w-xl">
        <p className="portal-kicker">{t.brandSub}</p>
        <h1 className="portal-page-title mt-3">{isRegister ? t.authRegisterTitle : t.authLoginTitle}</h1>
        <p className="mt-4 max-w-lg text-base leading-7 text-slate-600">
          {isRegister ? t.authRegisterDescription : t.authLoginDescription}
        </p>
        <div className="mt-8 flex items-center gap-3 rounded-2xl border border-blue-100 bg-blue-50 p-4 text-sm leading-6 text-[#12345A]">
          <ShieldCheck className="h-6 w-6 shrink-0 text-[#159B83]" />
          <span>{t.authPrivacyNote}</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="portal-panel mx-auto w-full max-w-2xl space-y-5 p-6 sm:p-8">
        <div>
          <h2 className="text-xl font-bold text-[#12345A]">
            {isRegister ? t.authCreateAccount : t.authWelcomeBack}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {isRegister ? t.authRegisterFormNote : t.authLoginFormNote}
          </p>
        </div>

        {isRegister ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={fieldClass}>
              <span>{t.authNameLabel}</span>
              <input
                name="name"
                type="text"
                autoComplete="name"
                required
                maxLength={100}
                value={form.name}
                onChange={updateField('name')}
                className={inputClass}
              />
            </label>
            <label className={fieldClass}>
              <span>{t.authMobileLabel}</span>
              <input
                name="mobileNumber"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                maxLength={16}
                value={form.mobileNumber}
                onChange={updateField('mobileNumber')}
                className={inputClass}
              />
              <span className="text-xs font-normal text-slate-500">{t.authMobileHint}</span>
            </label>
            <label className={fieldClass}>
              <span>{t.authStateLabel}</span>
              <select
                name="state"
                autoComplete="address-level1"
                required
                value={locationStateCode}
                onChange={handleStateChange}
                disabled={statesLoading || statesLoadFailed}
                className={inputClass}
              >
                <option value="">
                  {statesLoading ? t.authLocationLoadingStates : t.authLocationSelectState}
                </option>
                {states.map((item) => (
                  <option key={item.code} value={item.code}>{item.name}</option>
                ))}
              </select>
            </label>
            <label className={fieldClass}>
              <span>{t.authDistrictLabel}</span>
              <select
                name="district"
                autoComplete="address-level2"
                required
                value={districtCode}
                onChange={handleDistrictChange}
                disabled={!locationData || locationDataLoading}
                className={inputClass}
              >
                <option value="">
                  {locationDataLoading ? t.authLocationLoading : t.authLocationSelectDistrict}
                </option>
                {(locationData?.districts || []).map((item) => (
                  <option key={item.code} value={item.code}>{item.name}</option>
                ))}
              </select>
            </label>
            <label className={fieldClass}>
              <span>{t.authMandalLabel}</span>
              <select
                name="mandal"
                autoComplete="address-level3"
                required
                value={mandalCode}
                onChange={handleMandalChange}
                disabled={!selectedDistrict || locationDataLoading}
                className={inputClass}
              >
                <option value="">{t.authLocationSelectMandal}</option>
                {(selectedDistrict?.mandals || []).map((item) => (
                  <option key={item.code} value={item.code}>{item.name}</option>
                ))}
              </select>
            </label>
            <label className={fieldClass}>
              <span>{t.authVillageLabel}</span>
              <input
                name="village"
                type="text"
                autoComplete="address-line1"
                required
                maxLength={100}
                value={form.village}
                onChange={updateField('village')}
                placeholder={t.authLocationVillagePlaceholder}
                className={inputClass}
              />
            </label>
            <div className="space-y-2 text-sm sm:col-span-2">
              {(statesLoadFailed || locationDataFailed) && (
                <div role="alert" className="flex flex-wrap items-center gap-3 text-rose-700">
                  <span>{t.authLocationLoadError}</span>
                  {statesLoadFailed ? (
                    <button type="button" className="font-bold underline" onClick={retryStateOptions}>
                      {t.authLocationRetry}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="font-bold underline"
                      onClick={() => loadLocationData(locationStateCode)}
                    >
                      {t.authLocationRetry}
                    </button>
                  )}
                </div>
              )}
              <p className="text-xs font-normal text-slate-500">{t.authLocationSourceNote}</p>
            </div>
            <label className={fieldClass}>
              <span>{t.authGenderLabel}</span>
              <select
                name="gender"
                required
                value={form.gender}
                onChange={updateField('gender')}
                className={inputClass}
              >
                <option value="">{t.authGenderSelect}</option>
                {GENDER_OPTIONS.map((option) => (
                  <option key={option} value={option}>{t[`authGender_${option}`]}</option>
                ))}
              </select>
            </label>
            <label className={fieldClass}>
              <span>{t.authAgeLabel}</span>
              <input
                name="age"
                type="number"
                inputMode="numeric"
                required
                min="1"
                max="120"
                step="1"
                value={form.age}
                onChange={updateField('age')}
                className={inputClass}
              />
            </label>
            <label className={`${fieldClass} sm:col-span-2`}>
              <span>{t.authEmailOptionalLabel}</span>
              <input
                name="email"
                type="email"
                autoComplete="email"
                maxLength={254}
                value={form.email}
                onChange={updateField('email')}
                className={inputClass}
              />
            </label>
            <label className={fieldClass}>
              <span>{t.authPasswordLabel}</span>
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={10}
                maxLength={128}
                value={form.password}
                onChange={updateField('password')}
                className={inputClass}
              />
              <span className="text-xs font-normal text-slate-500">{t.authPasswordHint}</span>
            </label>
            <label className={fieldClass}>
              <span>{t.authConfirmPasswordLabel}</span>
              <input
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={10}
                maxLength={128}
                value={form.confirmPassword}
                onChange={updateField('confirmPassword')}
                className={inputClass}
              />
            </label>
          </div>
        ) : (
          <div className="space-y-4">
            <label className={fieldClass}>
              <span>{t.authIdentifierLabel}</span>
              <input
                name="identifier"
                type="text"
                autoComplete="username"
                required
                maxLength={254}
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className={fieldClass}>
              <span>{t.authPasswordLabel}</span>
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
                maxLength={128}
                value={form.password}
                onChange={updateField('password')}
                className={inputClass}
              />
            </label>
          </div>
        )}

        {(error || authError) && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error || authError}</p>}

        <button type="submit" disabled={submitting} className="portal-button w-full">
          {submitting ? t.authSubmitting : isRegister ? t.authCreateAccount : t.authLoginButton}
          <ArrowRight className="h-4 w-4" />
        </button>
        <p className="text-center text-sm text-slate-600">
          {isRegister ? t.authHaveAccount : t.authNeedAccount}{' '}
          <Link
            className="font-bold text-[#1769AA] hover:underline"
            to={isRegister ? '/login' : '/register'}
            state={location.state}
          >
            {isRegister ? t.authLoginLink : t.authRegisterLink}
          </Link>
        </p>
      </form>
    </section>
  );
}
