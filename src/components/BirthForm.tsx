import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { CITIES, detectDefaultCity } from '../engine/cities';
import { YEAR_MAX, YEAR_MIN, calculateChart } from '../engine/chart';
import { ChartError, type BirthInput, type CalendarType, type Gender } from '../engine/types';
import { navigate } from '../router';
import { useApp } from '../state/AppContext';

const pad = (n: number): string => String(n).padStart(2, '0');

function daysInSolarMonth(year: number, month: number): number {
  if (!year || !month) return 31;
  return new Date(year, month, 0).getDate();
}

export function BirthForm() {
  const { t, lang, chart, setChart } = useApp();
  const initial = chart?.input;

  const defaultCity = useMemo(() => {
    try {
      return detectDefaultCity(Intl.DateTimeFormat().resolvedOptions().timeZone);
    } catch {
      return 'seoul';
    }
  }, []);

  const [nickname, setNickname] = useState(initial?.nickname ?? '');
  const [calendar, setCalendar] = useState<CalendarType>(initial?.calendar ?? 'solar');
  const [isLeapMonth, setIsLeapMonth] = useState(initial?.isLeapMonth ?? false);
  const [year, setYear] = useState(initial ? String(initial.year) : '');
  const [month, setMonth] = useState(initial ? String(initial.month) : '');
  const [day, setDay] = useState(initial ? String(initial.day) : '');
  const [cityId, setCityId] = useState(initial?.cityId ?? defaultCity);
  const [timeKnown, setTimeKnown] = useState(initial?.timeKnown ?? true);
  const [hour, setHour] = useState(initial ? String(initial.hour) : '12');
  const [minute, setMinute] = useState(initial ? String(initial.minute) : '0');
  const [gender, setGender] = useState<Gender | ''>(initial?.gender ?? '');
  const [error, setError] = useState<string | null>(null);

  const years = useMemo(() => {
    const list: number[] = [];
    for (let y = YEAR_MAX; y >= YEAR_MIN; y -= 1) list.push(y);
    return list;
  }, []);

  const maxDay = calendar === 'lunar' ? 30 : daysInSolarMonth(Number(year), Number(month));
  const koreaCities = CITIES.filter((c) => c.isKorea);
  const worldCities = CITIES.filter((c) => !c.isKorea);

  const onYearChange = (e: ChangeEvent<HTMLSelectElement>): void => {
    const next = e.target.value;
    setYear(next);
    if (calendar === 'solar' && day && month) {
      const max = daysInSolarMonth(Number(next), Number(month));
      if (Number(day) > max) setDay(String(max));
    }
  };

  const onMonthChange = (e: ChangeEvent<HTMLSelectElement>): void => {
    const next = e.target.value;
    setMonth(next);
    if (calendar === 'solar' && day && year) {
      const max = daysInSolarMonth(Number(year), Number(next));
      if (Number(day) > max) setDay(String(max));
    }
  };

  const cityLabel = (id: string): string => {
    const city = CITIES.find((c) => c.id === id);
    if (!city) return id;
    if (lang === 'ko') return `${city.ko} · ${city.countryKo}`;
    if (lang === 'ja') return `${city.ja} · ${city.countryJa}`;
    return `${city.en}, ${city.countryEn}`;
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (!year || !month || !day) {
      setError(t.errDateRequired);
      return;
    }
    if (!gender) {
      setError(t.errGenderRequired);
      return;
    }
    const input: BirthInput = {
      nickname: nickname.trim().slice(0, 20),
      calendar,
      isLeapMonth: calendar === 'lunar' && isLeapMonth,
      year: Number(year),
      month: Number(month),
      day: Number(day),
      cityId,
      timeKnown,
      hour: Number(hour),
      minute: Number(minute),
      gender,
    };
    try {
      const result = calculateChart(input);
      setError(null);
      setChart(result);
      navigate('/result');
      window.scrollTo(0, 0);
    } catch (err) {
      if (err instanceof ChartError) {
        if (err.code === 'invalid-date') setError(t.errInvalidDate);
        else if (err.code === 'out-of-range') setError(t.errOutOfRange);
        else setError(t.errGeneric);
      } else {
        setError(t.errGeneric);
      }
    }
  };

  return (
    <form className="card form-card" id="birth-form" onSubmit={handleSubmit} noValidate>
      <span className="lattice-band" aria-hidden="true" />
      <div className="form-head">
        <span className="eyebrow">{t.formEyebrow}</span>
        <h2>{t.formTitle}</h2>
        <p>{t.formSub}</p>
      </div>

      <div className="field">
        <label htmlFor="nickname">{t.nicknameLabel}</label>
        <input
          id="nickname"
          name="nickname"
          type="text"
          maxLength={20}
          autoComplete="off"
          spellCheck={false}
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder={t.nicknamePlaceholder}
          data-testid="nickname"
        />
      </div>

      <div className="field">
        <span className="field-label" id="calendar-label">
          {t.calendarLabel}
        </span>
        <div className="segmented segmented-wide" role="group" aria-labelledby="calendar-label">
          <button
            type="button"
            data-testid="cal-solar"
            aria-pressed={calendar === 'solar'}
            onClick={() => {
              setCalendar('solar');
              setIsLeapMonth(false);
            }}
          >
            {t.solar}
          </button>
          <button
            type="button"
            data-testid="cal-lunar"
            aria-pressed={calendar === 'lunar'}
            onClick={() => setCalendar('lunar')}
          >
            {t.lunar}
          </button>
        </div>
        {calendar === 'lunar' && (
          <label className="check-inline">
            <input
              type="checkbox"
              data-testid="leap-month"
              checked={isLeapMonth}
              onChange={(e) => setIsLeapMonth(e.target.checked)}
            />
            <span>{t.leapMonth}</span>
          </label>
        )}
      </div>

      <fieldset className="field date-field">
        <legend>{t.dateLabel}</legend>
        <div className="date-grid">
          <label className="select-cell">
            <span className="cell-label">{t.year}</span>
            <select data-testid="birth-year" value={year} onChange={onYearChange}>
              <option value="">{t.select}</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
          <label className="select-cell">
            <span className="cell-label">{t.month}</span>
            <select data-testid="birth-month" value={month} onChange={onMonthChange}>
              <option value="">{t.select}</option>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <label className="select-cell">
            <span className="cell-label">{t.day}</span>
            <select data-testid="birth-day" value={day} onChange={(e) => setDay(e.target.value)}>
              <option value="">{t.select}</option>
              {Array.from({ length: maxDay }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
        </div>
      </fieldset>

      <div className="field">
        <label htmlFor="birth-city">{t.cityLabel}</label>
        <select id="birth-city" data-testid="birth-city" value={cityId} onChange={(e) => setCityId(e.target.value)}>
          <optgroup label={t.groupKorea}>
            {koreaCities.map((c) => (
              <option key={c.id} value={c.id}>
                {cityLabel(c.id)}
              </option>
            ))}
          </optgroup>
          <optgroup label={t.groupWorld}>
            {worldCities.map((c) => (
              <option key={c.id} value={c.id}>
                {cityLabel(c.id)}
              </option>
            ))}
          </optgroup>
        </select>
      </div>

      <fieldset className="field time-field">
        <legend>{t.timeLabel}</legend>
        <div className="time-grid">
          <label className="select-cell">
            <span className="cell-label">{t.hourUnit}</span>
            <select
              data-testid="birth-hour"
              value={hour}
              disabled={!timeKnown}
              onChange={(e) => setHour(e.target.value)}
            >
              {Array.from({ length: 24 }, (_, i) => (
                <option key={i} value={i}>
                  {pad(i)}
                </option>
              ))}
            </select>
          </label>
          <label className="select-cell">
            <span className="cell-label">{t.minuteUnit}</span>
            <select
              data-testid="birth-minute"
              value={minute}
              disabled={!timeKnown}
              onChange={(e) => setMinute(e.target.value)}
            >
              {Array.from({ length: 60 }, (_, i) => (
                <option key={i} value={i}>
                  {pad(i)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="check-row">
          <input
            type="checkbox"
            data-testid="time-unknown"
            checked={!timeKnown}
            onChange={(e) => setTimeKnown(!e.target.checked)}
          />
          <span>{t.timeUnknown}</span>
        </label>
      </fieldset>

      <fieldset className="field gender-field">
        <legend>{t.genderLabel}</legend>
        <div className="radio-row">
          <label className="radio-chip">
            <input
              type="radio"
              name="gender"
              value="male"
              data-testid="gender-male"
              checked={gender === 'male'}
              onChange={() => setGender('male')}
            />
            <span>{t.male}</span>
          </label>
          <label className="radio-chip">
            <input
              type="radio"
              name="gender"
              value="female"
              data-testid="gender-female"
              checked={gender === 'female'}
              onChange={() => setGender('female')}
            />
            <span>{t.female}</span>
          </label>
        </div>
        <p className="field-note">{t.genderNote}</p>
      </fieldset>

      {error && (
        <p className="form-error" role="alert" data-testid="form-error">
          {error}
        </p>
      )}

      <button type="submit" className="btn btn-primary btn-block" data-testid="submit-chart">
        {t.submit}
      </button>

      <p className="privacy-note">
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <rect x="5" y="10.5" width="14" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.7" />
          <path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" fill="none" stroke="currentColor" strokeWidth="1.7" />
        </svg>
        <span>{t.privacyNote}</span>
      </p>
    </form>
  );
}
