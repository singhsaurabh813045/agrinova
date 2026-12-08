import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Beaker,
  CalendarDays,
  Check,
  CloudSun,
  Droplets,
  Gauge,
  Info,
  Leaf,
  Loader2,
  MapPin,
  ShieldCheck,
  Sprout,
} from 'lucide-react'
import { Badge, Button } from '../components/UI'
import {
  DEFAULT_INPUTS,
  IRRIGATION_METHODS,
  PREVIOUS_CROPS,
  SEASONS,
  STATES,
  climateDefaults,
  irrigationMethod,
  seasonMeta,
} from '../data/crops'
import { buildRecommendationView } from '../data/mlCrops'
import { ApiError, api } from '../lib/api'
import { saveAnalysis } from '../lib/session'

function RangeField({ label, hint, value, min, max, step = 1, unit = '', onChange }) {
  const fill = ((value - min) / (max - min)) * 100
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label className="field-label">{label}</label>
        <span className="rounded-lg bg-pine-50 px-2 py-1 font-display text-sm font-bold tabular-nums text-pine-800">
          {value}
          <span className="ml-0.5 text-[10px] font-semibold text-pine-700/60">{unit}</span>
        </span>
      </div>
      <input
        type="range"
        className="range mt-3"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{ '--fill': `${Math.min(100, Math.max(0, fill))}%` }}
        aria-label={label}
      />
      <div className="mt-1 flex items-center justify-between gap-3 text-[10px] text-pine-900/40">
        <span>{min}{unit && ` ${unit}`}</span>
        <span className="text-center">{hint}</span>
        <span>{max}{unit && ` ${unit}`}</span>
      </div>
    </div>
  )
}

function SectionCard({ step, icon: Icon, title, description, children }) {
  return (
    <section className="card overflow-hidden">
      <div className="flex items-start gap-4 border-b border-pine-900/10 bg-white px-5 py-5 sm:px-7">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-pine-50 text-pine-700">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-pine-500">Step {step}</p>
          <h2 className="mt-0.5 font-display text-lg font-bold tracking-tight text-ink">{title}</h2>
          <p className="mt-1 text-sm text-pine-900/50">{description}</p>
        </div>
      </div>
      <div className="px-5 py-6 sm:px-7">{children}</div>
    </section>
  )
}

const PILLS = [
  { icon: Beaker, label: 'Soil test' },
  { icon: CloudSun, label: 'Local climate' },
  { icon: CalendarDays, label: 'Season' },
  { icon: Droplets, label: 'Water source' },
]

export default function Recommend() {
  const navigate = useNavigate()
  const [inputs, setInputs] = useState(DEFAULT_INPUTS)
  const [analyzing, setAnalyzing] = useState(false)
  const [error, setError] = useState('')

  const season = seasonMeta(inputs.season)
  const water = irrigationMethod(inputs.irrigation)
  const previous = PREVIOUS_CROPS.find((crop) => crop.id === inputs.previousCrop)
  const nutrientBars = useMemo(
    () => [
      { label: 'N', value: Math.min(100, Math.round((inputs.n / 140) * 100)) },
      { label: 'P', value: Math.min(100, Math.round((inputs.p / 70) * 100)) },
      { label: 'K', value: Math.min(100, Math.round((inputs.k / 70) * 100)) },
    ],
    [inputs.n, inputs.p, inputs.k],
  )

  const update = (key, value) => setInputs((current) => ({ ...current, [key]: value }))

  const updateState = (state) => {
    setInputs((current) => ({
      ...current,
      state,
      ...climateDefaults(state, current.season),
    }))
  }

  const updateSeason = (nextSeason) => {
    setInputs((current) => ({
      ...current,
      season: nextSeason,
      ...climateDefaults(current.state, nextSeason),
    }))
  }

  const submit = async (event) => {
    event.preventDefault()
    if (!Number.isFinite(Number(inputs.farmSize)) || Number(inputs.farmSize) <= 0) {
      setError('Enter a farm size greater than zero.')
      return
    }
    setError('')
    setAnalyzing(true)

    try {
      const response = await api.recommendCrops({
        n: Number(inputs.n),
        p: Number(inputs.p),
        k: Number(inputs.k),
        temperature: Number(inputs.temperature),
        humidity: Number(inputs.humidity),
        ph: Number(inputs.ph),
        rainfall: Number(inputs.rainfall),
        top_k: 5,
      })
      const analysis = {
        inputs: { ...inputs, farmSize: Number(inputs.farmSize) },
        recommendations: response.recommendations.map(buildRecommendationView),
        model: response.model,
        explanationStatus: response.explanation_status,
        disclaimer: response.disclaimer,
        generatedAt: response.generated_at,
        createdAt: new Date().toISOString(),
      }
      saveAnalysis(analysis)
      navigate('/results', { state: { analysis } })
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : 'The recommendation service could not complete this request.',
      )
    } finally {
      setAnalyzing(false)
    }
  }

  return (
    <div className="relative overflow-hidden bg-hero-glow">
      <div
        className="pointer-events-none absolute inset-0 bg-grid bg-[size:56px_56px] opacity-50 [mask-image:linear-gradient(to_bottom,black,transparent_60%)]"
        aria-hidden="true"
      />

      <div className="container-page relative py-12 sm:py-16">
        <div className="max-w-3xl">
          <Badge tone="pine">
            <Gauge className="h-3.5 w-3.5" />
            Farm profile
          </Badge>
          <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
            Tell us about your field.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-pine-900/60">
            The trained crop model uses seven soil and climate values. Use your soil health card
            where you have it; if you don’t, start with the state and season to fill typical local
            climate values that you can adjust. Season, farm size and rotation shape the field plan,
            not the ML ranking.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {PILLS.map((pill) => (
              <span key={pill.label} className="chip">
                <pill.icon className="h-3.5 w-3.5 text-pine-600" />
                {pill.label}
              </span>
            ))}
          </div>
        </div>

        <form onSubmit={submit} className="mt-10 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-5">
            <SectionCard
              step="01"
              icon={Beaker}
              title="Soil health"
              description="From your soil test card. Enter N, P and K in kg/ha — the units used by the training data."
            >
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                <RangeField
                  label="Available N"
                  hint="Nitrogen"
                  value={inputs.n}
                  min={0}
                  max={200}
                  unit="kg"
                  onChange={(value) => update('n', value)}
                />
                <RangeField
                  label="Available P"
                  hint="Phosphorus"
                  value={inputs.p}
                  min={0}
                  max={100}
                  unit="kg"
                  onChange={(value) => update('p', value)}
                />
                <RangeField
                  label="Available K"
                  hint="Potassium"
                  value={inputs.k}
                  min={0}
                  max={100}
                  unit="kg"
                  onChange={(value) => update('k', value)}
                />
              </div>
              <div className="mt-7 grid grid-cols-1 gap-6 border-t border-pine-900/10 pt-7 sm:grid-cols-2">
                <RangeField
                  label="Soil pH"
                  hint="Acidity / alkalinity"
                  value={inputs.ph}
                  min={4}
                  max={9}
                  step={0.1}
                  onChange={(value) => update('ph', value)}
                />
                <div className="rounded-2xl bg-canvas p-4">
                  <p className="flex items-center gap-2 text-xs font-semibold text-pine-900/60">
                    <Info className="h-3.5 w-3.5 text-pine-600" />
                    Reading your soil numbers
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-pine-900/50">
                    The crop dataset labels N, P and K as kg/ha. If your card reports kg/acre,
                    convert before entering it: 1 kg/acre ≈ 2.47 kg/ha. Don’t have a card? Use a
                    district reference and record that the soil test is pending.
                  </p>
                </div>
              </div>
            </SectionCard>

            <SectionCard
              step="02"
              icon={CloudSun}
              title="Local climate"
              description="Typical values for your state and season are filled automatically."
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="field-label" htmlFor="state">State</label>
                  <div className="relative mt-2">
                    <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-pine-500" />
                    <select
                      id="state"
                      className="input appearance-none pl-9"
                      value={inputs.state}
                      onChange={(event) => updateState(event.target.value)}
                    >
                      {STATES.map((state) => (
                        <option key={state.name} value={state.name}>{state.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex items-end">
                  <p className="w-full rounded-xl border border-pine-900/10 bg-pine-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-pine-800">
                    <span className="font-bold">{season.name}:</span> {season.window}. Climate values
                    below are typical — override them with your own records.
                  </p>
                </div>
              </div>

              <div className="mt-7 grid grid-cols-1 gap-7 sm:grid-cols-2">
                <RangeField
                  label="Temperature"
                  hint="Seasonal average"
                  value={inputs.temperature}
                  min={5}
                  max={45}
                  unit="°C"
                  onChange={(value) => update('temperature', value)}
                />
                <RangeField
                  label="Humidity"
                  hint="Relative humidity"
                  value={inputs.humidity}
                  min={20}
                  max={100}
                  unit="%"
                  onChange={(value) => update('humidity', value)}
                />
                <RangeField
                  label="Seasonal rainfall"
                  hint="Cumulative"
                  value={inputs.rainfall}
                  min={10}
                  max={400}
                  step={5}
                  unit="mm"
                  onChange={(value) => update('rainfall', value)}
                />
                <div className="rounded-2xl bg-canvas p-4">
                  <p className="text-xs font-semibold text-pine-900/60">Why rainfall matters</p>
                  <p className="mt-2 text-xs leading-relaxed text-pine-900/50">
                    Rainfall is a numeric model feature. The irrigation source you select below
                    informs the field-plan guidance, not the ML probability.
                  </p>
                </div>
              </div>
            </SectionCard>

            <SectionCard
              step="03"
              icon={Sprout}
              title="Season and farm"
              description="The ML ranking uses only the soil and climate values above. These details shape the field plan, rotation notes and reference economics."
            >
              <div>
                <span className="field-label">Cropping season</span>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {SEASONS.map((item) => {
                    const active = inputs.season === item.id
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => updateSeason(item.id)}
                        className={`rounded-2xl border p-3.5 text-left transition ${
                          active
                            ? 'border-pine-700 bg-pine-800 text-white shadow-lg shadow-pine-900/10'
                            : 'border-pine-900/10 bg-white text-ink hover:border-pine-400 hover:bg-pine-50/50'
                        }`}
                        aria-pressed={active}
                      >
                        <span className="flex items-center justify-between">
                          <span className="text-sm font-bold">{item.name}</span>
                          <span
                            className={`h-2 w-2 rounded-full ${
                              active ? 'bg-lime-300' : 'bg-pine-200'
                            }`}
                          />
                        </span>
                        <span className={`mt-1 block text-[11px] ${active ? 'text-pine-100/60' : 'text-pine-900/40'}`}>
                          {item.window}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="field-label" htmlFor="farmSize">Farm size (acres)</label>
                  <input
                    id="farmSize"
                    type="number"
                    min="0.1"
                    step="0.1"
                    className="input mt-2"
                    value={inputs.farmSize}
                    onChange={(event) => update('farmSize', event.target.value)}
                  />
                  <p className="field-hint">Used for totals and the profit estimate — not the ranking.</p>
                </div>
                <div>
                  <label className="field-label" htmlFor="previousCrop">Previous crop</label>
                  <select
                    id="previousCrop"
                    className="input mt-2 appearance-none"
                    value={inputs.previousCrop}
                    onChange={(event) => update('previousCrop', event.target.value)}
                  >
                    {PREVIOUS_CROPS.map((crop) => (
                      <option key={crop.id} value={crop.id}>{crop.name}</option>
                    ))}
                  </select>
                  <p className="field-hint">Rotation rules reward legume breaks and flag repeats.</p>
                </div>
                <div className="sm:col-span-2">
                  <label className="field-label" htmlFor="irrigation">Irrigation source</label>
                  <select
                    id="irrigation"
                    className="input mt-2 appearance-none"
                    value={inputs.irrigation}
                    onChange={(event) => update('irrigation', event.target.value)}
                  >
                    {IRRIGATION_METHODS.map((method) => (
                      <option key={method.id} value={method.id}>
                        {method.label} — {method.hint}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </SectionCard>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                {error}
              </div>
            )}

            <div className="lg:hidden">
              <Button type="submit" size="lg" className="w-full" disabled={analyzing}>
                {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Gauge className="h-4 w-4" />}
                {analyzing ? 'Analysing your farm…' : 'Analyse my farm'}
              </Button>
            </div>
          </div>

          {/* Live summary --------------------------------------------------- */}
          <aside className="lg:sticky lg:top-24">
            <div className="card overflow-hidden">
              <div className="bg-pine-900 px-5 py-5 text-white">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-pine-200/70">
                    Farm snapshot
                  </p>
                  <Badge tone="white">{season.name}</Badge>
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold">
                  <MapPin className="h-4 w-4 text-lime-300" />
                  {inputs.state}
                </p>
              </div>

              <div className="space-y-4 p-5">
                <div>
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-pine-900/50">Nutrient balance</p>
                    <span className="text-[10px] font-medium text-pine-900/30">N · P · K</span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-3 gap-2">
                    {nutrientBars.map((bar) => (
                      <div key={bar.label} className="rounded-lg bg-canvas p-2">
                        <div className="flex items-baseline justify-between">
                          <span className="text-[10px] font-bold text-pine-900/40">{bar.label}</span>
                          <span className="text-[10px] font-bold text-pine-800">
                            {bar.label === 'N' ? inputs.n : bar.label === 'P' ? inputs.p : inputs.k}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-pine-100">
                          <div className="h-full rounded-full bg-pine-600" style={{ width: `${bar.value}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <dl className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-pine-900/50">Soil pH</dt>
                    <dd className="font-semibold text-ink">{inputs.ph}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-pine-900/50">Climate</dt>
                    <dd className="text-right font-semibold text-ink">
                      {inputs.temperature}°C · {inputs.humidity}%
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-pine-900/50">Rainfall</dt>
                    <dd className="font-semibold text-ink">{inputs.rainfall} mm</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-pine-900/50">Farm size</dt>
                    <dd className="font-semibold text-ink">{inputs.farmSize || '—'} acres</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-pine-900/50">Previous crop</dt>
                    <dd className="font-semibold text-ink">{previous?.name || '—'}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-pine-900/50">Water source</dt>
                    <dd className="max-w-[55%] text-right font-semibold text-ink">{water.label}</dd>
                  </div>
                </dl>

                <Button type="submit" size="lg" className="w-full" disabled={analyzing}>
                  {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Gauge className="h-4 w-4" />}
                  {analyzing ? 'Analysing…' : 'Analyse my farm'}
                </Button>
                <p className="flex items-start gap-2 text-[11px] leading-relaxed text-pine-900/40">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-600" />
                  Inputs go only to your local AgriNova API. There is no account, database or third-party upload.
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-pine-900/10 bg-white/70 p-5 backdrop-blur">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-pine-600">What you’ll get</p>
              <ul className="mt-3 space-y-2.5">
                {[
                  'Five crops ranked by the trained classifier',
                  'Reasons and cautions for the top pick',
                  'A full irrigation and nutrition plan',
                  'Pest and disease scouting notes',
                  'Profit scenarios for your farm size',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2 text-xs text-pine-900/60">
                    <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-pine-100 text-pine-700">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-4 flex items-center gap-1.5 border-t border-pine-900/10 pt-3 text-[10px] text-pine-900/40">
                <Leaf className="h-3.5 w-3.5 text-pine-500" />
                Advisory estimates only — confirm locally.
              </p>
            </div>
          </aside>
        </form>
      </div>

      {analyzing && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-pine-950/60 p-6 backdrop-blur-sm" role="status" aria-live="polite">
          <div className="w-full max-w-sm rounded-3xl border border-white/20 bg-white p-8 text-center shadow-lift">
            <div className="relative mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-pine-900">
              <Sprout className="h-7 w-7 text-lime-300" />
              <span className="absolute inset-0 animate-ping rounded-2xl bg-pine-500/25" />
            </div>
            <h2 className="mt-6 font-display text-xl font-extrabold tracking-tight text-ink">
              Reading your field
            </h2>
            <p className="mt-2 text-sm text-pine-900/50">
              Running the persisted crop classifier and computing SHAP values for the shortlisted crops.
            </p>
            <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-pine-100">
              <div className="h-full w-2/3 animate-pulse rounded-full bg-pine-600" />
            </div>
            <ul className="mt-5 space-y-2 text-left text-xs">
              {['Engineering the seven model features', 'Running the crop classifier', 'Computing SHAP explanations'].map((step, index) => (
                <li key={step} className="flex items-center gap-2 text-pine-900/50">
                  <span
                    className={`grid h-4 w-4 place-items-center rounded-full ${
                      index === 0 ? 'bg-pine-600 text-white' : 'bg-pine-100 text-pine-600'
                    }`}
                  >
                    <Check className="h-2.5 w-2.5" />
                  </span>
                  {step}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
