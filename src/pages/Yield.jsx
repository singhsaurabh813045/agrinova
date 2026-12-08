import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CalendarDays,
  Gauge,
  Info,
  Loader2,
  MapPin,
  Ruler,
  Sprout,
  TrendingUp,
} from 'lucide-react'
import { Badge, Button, SectionHeading } from '../components/UI'
import { ApiError, api } from '../lib/api'

const DEFAULTS = {
  crop: 'Rice',
  state: 'West Bengal',
  season: 'Kharif',
  year: 2019,
  area: 1.5,
  annual_rainfall: 1400,
  fertilizer: 150000,
  pesticide: 2000,
}

const FALLBACK_OPTIONS = {
  crops: ['Rice', 'Wheat', 'Maize', 'Sugarcane', 'Cotton(lint)'],
  states: ['Andhra Pradesh', 'Karnataka', 'Punjab', 'Uttar Pradesh', 'West Bengal'],
  seasons: ['Kharif', 'Rabi', 'Summer', 'Whole Year', 'Winter'],
  years: [1997, 2019],
}

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      {children}
      {hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  )
}

function NumberField({ label, value, onChange, min, max, step = 1, hint }) {
  return (
    <Field label={label} hint={hint}>
      <input
        type="number"
        className="input mt-2"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  )
}

export default function YieldPredict() {
  const [form, setForm] = useState(DEFAULTS)
  const [options, setOptions] = useState(FALLBACK_OPTIONS)
  const [loading, setLoading] = useState(false)
  const [optionsError, setOptionsError] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  useEffect(() => {
    let active = true
    api.modelOptions()
      .then((payload) => {
        if (!active) return
        const yieldOptions = payload.options?.yield
        if (yieldOptions) {
          setOptions(yieldOptions)
          setForm((current) => ({
            ...current,
            crop: yieldOptions.crops.includes(current.crop) ? current.crop : yieldOptions.crops[0],
            state: yieldOptions.states.includes(current.state) ? current.state : yieldOptions.states[0],
            season: yieldOptions.seasons.includes(current.season) ? current.season : yieldOptions.seasons[0],
          }))
        }
      })
      .catch((requestError) => {
        if (active) setOptionsError(requestError.message)
      })
    return () => {
      active = false
    }
  }, [])

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  const updateNumber = (key, value) => update(key, value === '' ? '' : Number(value))

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setResult(null)
    setLoading(true)
    try {
      const payload = await api.predictYield({
        crop: form.crop,
        state: form.state,
        season: form.season,
        year: Number(form.year),
        area: Number(form.area),
        annual_rainfall: Number(form.annual_rainfall),
        fertilizer: Number(form.fertilizer),
        pesticide: Number(form.pesticide),
      })
      setResult(payload)
    } catch (requestError) {
      setError(
        requestError instanceof ApiError ? requestError.message : 'The yield model could not complete this request.',
      )
    } finally {
      setLoading(false)
    }
  }

  const prediction = result?.prediction
  const metrics = result?.metrics

  return (
    <div className="relative overflow-hidden bg-hero-glow">
      <div className="pointer-events-none absolute inset-0 bg-grid bg-[size:56px_56px] opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_55%)]" aria-hidden="true" />
      <div className="container-page relative py-12 sm:py-16">
        <div className="max-w-3xl">
          <Badge tone="pine">
            <TrendingUp className="h-3.5 w-3.5" />
            Yield model · XGBoost regression
          </Badge>
          <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
            Estimate the harvest before you commit.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-pine-900/60">
            A chronological holdout model estimates state-level yield in tonnes per hectare. It was
            trained on 1997–2017 rows, validated on 2018 and tested once on 2019. The interval comes
            from validation residuals, not a promise.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_390px]">
          <form onSubmit={submit} className="card p-5 sm:p-7">
            <div className="flex items-start gap-3 border-b border-pine-900/10 pb-5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-pine-50 text-pine-700">
                <Sprout className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-lg font-extrabold text-ink">Field and season</h2>
                <p className="mt-0.5 text-sm text-pine-900/50">
                  Crop, state and season must match the values seen during training.
                </p>
              </div>
            </div>

            {optionsError ? (
              <div className="mt-4 rounded-xl border border-harvest-200 bg-harvest-50 px-4 py-3 text-xs text-harvest-900">
                Could not load the full option list: {optionsError}. The form is using a small fallback.
              </div>
            ) : null}

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Crop">
                <select className="input mt-2" value={form.crop} onChange={(event) => update('crop', event.target.value)}>
                  {options.crops.map((crop) => <option key={crop} value={crop}>{crop}</option>)}
                </select>
              </Field>
              <Field label="State">
                <select className="input mt-2" value={form.state} onChange={(event) => update('state', event.target.value)}>
                  {options.states.map((state) => <option key={state} value={state}>{state}</option>)}
                </select>
              </Field>
              <Field label="Season">
                <select className="input mt-2" value={form.season} onChange={(event) => update('season', event.target.value)}>
                  {options.seasons.map((season) => <option key={season} value={season}>{season}</option>)}
                </select>
              </Field>
              <NumberField
                label="Crop year"
                value={form.year}
                onChange={(value) => updateNumber('year', value)}
                min={1997}
                max={2030}
                hint={`Training coverage ends in ${options.years?.[1] || 2019}. Later years are flagged as extrapolation.`}
              />
            </div>

            <div className="mt-6 flex items-start gap-3 border-b border-pine-900/10 pb-5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-pine-50 text-pine-700">
                <Ruler className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-lg font-extrabold text-ink">Area and inputs</h2>
                <p className="mt-0.5 text-sm text-pine-900/50">
                  Aggregate state-level model. Fertilizer and pesticide use the dataset’s reporting units.
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <NumberField label="Area (hectares)" value={form.area} onChange={(value) => updateNumber('area', value)} min={0.1} step={0.1} />
              <NumberField label="Annual rainfall (mm)" value={form.annual_rainfall} onChange={(value) => updateNumber('annual_rainfall', value)} min={0} step={10} />
              <NumberField
                label="Fertilizer used"
                value={form.fertilizer}
                onChange={(value) => updateNumber('fertilizer', value)}
                min={0}
                step={1000}
                hint="Dataset reporting unit, state-aggregated."
              />
              <NumberField
                label="Pesticide used"
                value={form.pesticide}
                onChange={(value) => updateNumber('pesticide', value)}
                min={0}
                step={100}
                hint="Dataset reporting unit, state-aggregated."
              />
            </div>

            {error ? (
              <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                {error}
              </div>
            ) : null}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button type="submit" size="lg" disabled={loading} className="w-full sm:w-auto">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Gauge className="h-4 w-4" />}
                {loading ? 'Running XGBoost…' : 'Estimate yield'}
              </Button>
              <p className="text-[11px] leading-relaxed text-pine-900/40">
                One model call. No retraining, no fabricated score.
              </p>
            </div>
          </form>

          <aside className="space-y-4 lg:sticky lg:top-24">
            {result ? (
              <>
                <div className="card overflow-hidden">
                  <div className="bg-pine-950 px-5 py-6 text-white">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-pine-200/60">
                      Predicted yield
                    </p>
                    <p className="mt-2 font-display text-5xl font-extrabold tracking-tight">
                      {prediction.yield_t_per_ha.toFixed(2)}
                      <span className="ml-2 text-base font-semibold text-pine-200/60">t/ha</span>
                    </p>
                    <p className="mt-2 text-xs text-pine-200/60">
                      {result.inputs.crop} · {result.inputs.state} · {result.inputs.season} {result.inputs.year}
                    </p>
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-pine-900/40">
                      <span>Empirical range</span>
                      <span>{prediction.lower_t_per_ha.toFixed(2)} – {prediction.upper_t_per_ha.toFixed(2)} t/ha</span>
                    </div>
                    <div className="relative mt-3 h-3 rounded-full bg-pine-100">
                      <div className="absolute inset-y-0 rounded-full bg-pine-300" style={{ left: '10%', right: '10%' }} />
                      <div
                        className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white bg-pine-800 shadow"
                        style={{
                          left: `${Math.min(90, Math.max(10, ((prediction.yield_t_per_ha - prediction.lower_t_per_ha) / Math.max(prediction.upper_t_per_ha - prediction.lower_t_per_ha, 0.01)) * 80 + 10))}%`,
                        }}
                      />
                    </div>
                    <p className="mt-2 text-[10px] leading-relaxed text-pine-900/40">{prediction.interval_method}</p>

                    {prediction.confidence_flag === 'year_extrapolation' ? (
                      <div className="mt-4 flex items-start gap-2 rounded-xl border border-harvest-200 bg-harvest-50 p-3 text-xs text-harvest-900">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{prediction.context_note}</span>
                      </div>
                    ) : (
                      <p className="mt-4 rounded-xl bg-canvas p-3 text-xs leading-relaxed text-pine-900/60">
                        {prediction.context_note}
                      </p>
                    )}

                    <div className="mt-4 grid grid-cols-3 gap-2 border-t border-pine-900/10 pt-4 text-center">
                      <div>
                        <p className="font-display text-lg font-extrabold text-ink">{metrics.r2.toFixed(3)}</p>
                        <p className="text-[10px] uppercase tracking-wider text-pine-900/40">Test R²</p>
                      </div>
                      <div>
                        <p className="font-display text-lg font-extrabold text-ink">{metrics.mae.toFixed(3)}</p>
                        <p className="text-[10px] uppercase tracking-wider text-pine-900/40">Test MAE</p>
                      </div>
                      <div>
                        <p className="font-display text-lg font-extrabold text-ink">{metrics.n}</p>
                        <p className="text-[10px] uppercase tracking-wider text-pine-900/40">Test rows</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-pine-900/10 bg-white/70 p-5">
                  <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-pine-600">
                    <Info className="h-3.5 w-3.5" />
                    What the model cannot see
                  </p>
                  <ul className="mt-3 space-y-2">
                    {result.limitations.slice(0, 4).map((item) => (
                      <li key={item} className="flex items-start gap-2 text-xs leading-relaxed text-pine-900/60">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-pine-500" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <Link to="/models" className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-pine-700 hover:text-pine-900">
                    Open model metrics <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </>
            ) : (
              <div className="card p-6">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-pine-50 text-pine-700">
                  <BarChart3 className="h-5 w-5" />
                </span>
                <h2 className="mt-4 font-display text-xl font-extrabold text-ink">A real regression output</h2>
                <p className="mt-2 text-sm leading-relaxed text-pine-900/55">
                  Submit the form to call the persisted XGBoost model. You will see the point
                  estimate, the empirical 5–95% interval and the actual 2019 holdout metrics.
                </p>
                <div className="mt-5 space-y-3 border-t border-pine-900/10 pt-4 text-xs text-pine-900/50">
                  <p className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 text-pine-500" /> State-level, not field-level</p>
                  <p className="flex items-center gap-2"><CalendarDays className="h-3.5 w-3.5 text-pine-500" /> Chronological holdout</p>
                  <p className="flex items-center gap-2"><Gauge className="h-3.5 w-3.5 text-pine-500" /> No test-set leakage</p>
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-harvest-600/10 bg-harvest-50/70 p-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-harvest-800">Limits</p>
              <p className="mt-2 text-xs leading-relaxed text-harvest-900/70">
                Yield estimates are state-aggregated and cannot explain within-farm variation. Use
                them for scenario planning, not for a loan, insurance or input purchase decision.
              </p>
            </div>
          </aside>
        </div>

        <div className="mt-14">
          <SectionHeading
            eyebrow="Model protocol"
            title="Why the holdout is chronological"
            description="A random row split would let the model see the same years in training and testing. AgriNova trains on ≤2017, validates on 2018, and evaluates 2019 exactly once."
            align="left"
          />
        </div>
      </div>
    </div>
  )
}
