import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CloudRain,
  Droplets,
  Gauge,
  Info,
  Loader2,
  Thermometer,
  Waves,
} from 'lucide-react'
import { Badge, Button } from '../components/UI'
import { ApiError, api } from '../lib/api'

const DEFAULTS = {
  soil_type: 'Loamy',
  soil_ph: 6.5,
  soil_moisture: 22,
  organic_carbon: 0.8,
  electrical_conductivity: 0.5,
  temperature_c: 31,
  humidity: 60,
  rainfall_mm: 5,
  sunlight_hours: 8,
  wind_speed_kmh: 10,
  crop_type: 'Rice',
  crop_growth_stage: 'Flowering',
  season: 'Kharif',
  irrigation_type: 'Canal',
  water_source: 'River',
  field_area_hectare: 1.2,
  mulching_used: 'No',
  previous_irrigation_mm: 30,
  region: 'East',
}

const FALLBACK_OPTIONS = {
  soil_types: ['Clay', 'Loamy', 'Sandy', 'Silt'],
  crops: ['Cotton', 'Maize', 'Potato', 'Rice', 'Sugarcane', 'Wheat'],
  growth_stages: ['Flowering', 'Harvest', 'Sowing', 'Vegetative'],
  seasons: ['Kharif', 'Rabi', 'Zaid'],
  irrigation_types: ['Canal', 'Drip', 'Rainfed', 'Sprinkler'],
  water_sources: ['Groundwater', 'Rainwater', 'Reservoir', 'River'],
  mulching_options: ['No', 'Yes'],
  regions: ['Central', 'East', 'North', 'South', 'West'],
}

const TONES = {
  High: { ring: 'text-red-300', bar: 'bg-red-400', chip: 'border-red-200 bg-red-50 text-red-700' },
  Medium: { ring: 'text-harvest-300', bar: 'bg-harvest-500', chip: 'border-harvest-200 bg-harvest-50 text-harvest-800' },
  Low: { ring: 'text-lime-300', bar: 'bg-lime-400', chip: 'border-pine-200 bg-pine-50 text-pine-700' },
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

function NumberField({ label, value, onChange, min, max, step = 0.1, hint }) {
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

function SelectField({ label, value, onChange, values }) {
  return (
    <Field label={label}>
      <select className="input mt-2" value={value} onChange={(event) => onChange(event.target.value)}>
        {values.map((item) => <option key={item} value={item}>{item}</option>)}
      </select>
    </Field>
  )
}

function SectionTitle({ icon: Icon, title, description }) {
  return (
    <div className="flex items-start gap-3 border-b border-pine-900/10 pb-4">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-pine-50 text-pine-700">
        <Icon className="h-5 w-5" />
      </span>
      <div>
        <h2 className="font-display text-lg font-extrabold text-ink">{title}</h2>
        <p className="mt-0.5 text-sm text-pine-900/50">{description}</p>
      </div>
    </div>
  )
}

export default function Irrigation() {
  const [form, setForm] = useState(DEFAULTS)
  const [options, setOptions] = useState(FALLBACK_OPTIONS)
  const [optionsError, setOptionsError] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  useEffect(() => {
    let active = true
    api.modelOptions()
      .then((payload) => {
        if (!active) return
        const next = payload.options?.irrigation
        if (!next) return
        setOptions(next)
        setForm((current) => ({
          ...current,
          soil_type: next.soil_types.includes(current.soil_type) ? current.soil_type : next.soil_types[0],
          crop_type: next.crops.includes(current.crop_type) ? current.crop_type : next.crops[0],
          crop_growth_stage: next.growth_stages.includes(current.crop_growth_stage) ? current.crop_growth_stage : next.growth_stages[0],
          season: next.seasons.includes(current.season) ? current.season : next.seasons[0],
          irrigation_type: next.irrigation_types.includes(current.irrigation_type) ? current.irrigation_type : next.irrigation_types[0],
          water_source: next.water_sources.includes(current.water_source) ? current.water_source : next.water_sources[0],
          mulching_used: next.mulching_options.includes(current.mulching_used) ? current.mulching_used : next.mulching_options[0],
          region: next.regions.includes(current.region) ? current.region : next.regions[0],
        }))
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
      const payload = Object.fromEntries(
        Object.entries(form).map(([key, value]) => [
          key,
          ['soil_type', 'crop_type', 'crop_growth_stage', 'season', 'irrigation_type', 'water_source', 'mulching_used', 'region'].includes(key)
            ? value
            : Number(value),
        ]),
      )
      setResult(await api.predictIrrigation(payload))
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : 'The irrigation model could not complete this request.')
    } finally {
      setLoading(false)
    }
  }

  const tone = result ? TONES[result.irrigation_need] || TONES.Medium : TONES.Medium
  const descriptions = {
    High: 'Model asks for immediate field inspection — not automatic watering.',
    Medium: 'Model suggests checking root-zone moisture before the next irrigation.',
    Low: 'Model sees low demand; confirm with soil moisture and rainfall first.',
  }

  return (
    <div className="relative overflow-hidden bg-hero-glow">
      <div className="pointer-events-none absolute inset-0 bg-grid bg-[size:56px_56px] opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_55%)]" aria-hidden="true" />
      <div className="container-page relative py-12 sm:py-16">
        <div className="max-w-3xl">
          <Badge tone="pine">
            <Droplets className="h-3.5 w-3.5" />
            Irrigation model · Random Forest
          </Badge>
          <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
            Decide when the field needs water.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-pine-900/60">
            A three-class model reads soil, weather, crop stage and water source to classify
            irrigation need as Low, Medium or High. The training data appears simulated, so treat
            this as a scheduling aid — never a litre prescription.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <form onSubmit={submit} className="card p-5 sm:p-7">
            {optionsError ? (
              <div className="mb-5 rounded-xl border border-harvest-200 bg-harvest-50 px-4 py-3 text-xs text-harvest-900">
                Could not load all categories: {optionsError}
              </div>
            ) : null}

            <SectionTitle
              icon={Waves}
              title="Soil and water"
              description="Soil texture and current moisture carry the strongest scheduling signal."
            />
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <SelectField label="Soil type" value={form.soil_type} onChange={(value) => update('soil_type', value)} values={options.soil_types} />
              <NumberField label="Soil pH" value={form.soil_ph} onChange={(value) => updateNumber('soil_ph', value)} min={0} max={14} />
              <NumberField label="Soil moisture (%)" value={form.soil_moisture} onChange={(value) => updateNumber('soil_moisture', value)} min={0} max={100} />
              <NumberField label="Organic carbon" value={form.organic_carbon} onChange={(value) => updateNumber('organic_carbon', value)} min={0} max={10} />
              <NumberField label="Electrical conductivity" value={form.electrical_conductivity} onChange={(value) => updateNumber('electrical_conductivity', value)} min={0} max={20} />
              <NumberField label="Previous irrigation (mm)" value={form.previous_irrigation_mm} onChange={(value) => updateNumber('previous_irrigation_mm', value)} min={0} max={1000} step={1} />
            </div>

            <div className="mt-7">
              <SectionTitle icon={Thermometer} title="Weather" description="Current conditions supplied to the model." />
            </div>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <NumberField label="Temperature (°C)" value={form.temperature_c} onChange={(value) => updateNumber('temperature_c', value)} min={-10} max={60} />
              <NumberField label="Humidity (%)" value={form.humidity} onChange={(value) => updateNumber('humidity', value)} min={0} max={100} />
              <NumberField label="Rainfall (mm)" value={form.rainfall_mm} onChange={(value) => updateNumber('rainfall_mm', value)} min={0} max={5000} step={1} />
              <NumberField label="Sunlight hours" value={form.sunlight_hours} onChange={(value) => updateNumber('sunlight_hours', value)} min={0} max={24} />
              <NumberField label="Wind speed (km/h)" value={form.wind_speed_kmh} onChange={(value) => updateNumber('wind_speed_kmh', value)} min={0} max={200} />
              <NumberField label="Field area (ha)" value={form.field_area_hectare} onChange={(value) => updateNumber('field_area_hectare', value)} min={0.1} max={1000000} />
            </div>

            <div className="mt-7">
              <SectionTitle icon={CloudRain} title="Crop and source" description="Crop stage and water source help the classifier separate demand from supply." />
            </div>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <SelectField label="Crop" value={form.crop_type} onChange={(value) => update('crop_type', value)} values={options.crops} />
              <SelectField label="Growth stage" value={form.crop_growth_stage} onChange={(value) => update('crop_growth_stage', value)} values={options.growth_stages} />
              <SelectField label="Season" value={form.season} onChange={(value) => update('season', value)} values={options.seasons} />
              <SelectField label="Irrigation type" value={form.irrigation_type} onChange={(value) => update('irrigation_type', value)} values={options.irrigation_types} />
              <SelectField label="Water source" value={form.water_source} onChange={(value) => update('water_source', value)} values={options.water_sources} />
              <SelectField label="Mulching used" value={form.mulching_used} onChange={(value) => update('mulching_used', value)} values={options.mulching_options} />
              <SelectField label="Region" value={form.region} onChange={(value) => update('region', value)} values={options.regions} />
            </div>

            {error ? (
              <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>
            ) : null}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button type="submit" size="lg" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Droplets className="h-4 w-4" />}
                {loading ? 'Running classifier…' : 'Classify irrigation need'}
              </Button>
              <p className="text-[11px] text-pine-900/40">Returns all three class probabilities.</p>
            </div>
          </form>

          <aside className="space-y-4 lg:sticky lg:top-24">
            {result ? (
              <>
                <div className="card overflow-hidden">
                  <div className="bg-pine-950 px-5 py-6 text-white">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-pine-200/60">Irrigation need</p>
                    <div className="mt-2 flex items-end justify-between gap-3">
                      <p className={`font-display text-5xl font-extrabold tracking-tight ${tone.ring}`}>
                        {result.irrigation_need}
                      </p>
                      <p className="pb-1 text-sm font-semibold text-pine-200/60">
                        {(result.confidence * 100).toFixed(1)}% probability
                      </p>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-pine-200/60">{descriptions[result.irrigation_need]}</p>
                  </div>
                  <div className="p-5">
                    <div className="space-y-3">
                      {Object.entries(result.class_probabilities).map(([name, probability]) => (
                        <div key={name}>
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-pine-900/60">{name}</span>
                            <span className="font-bold tabular-nums text-ink">{(probability * 100).toFixed(1)}%</span>
                          </div>
                          <div className="mt-1 h-2 overflow-hidden rounded-full bg-pine-100">
                            <div
                              className={`h-full rounded-full ${TONES[name]?.bar || 'bg-pine-600'}`}
                              style={{ width: `${Math.max(0.5, probability * 100)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className={`mt-5 rounded-xl border p-3 text-xs leading-relaxed ${tone.chip}`}>
                      <span className="font-bold">Recommended action: </span>
                      {result.action}
                    </div>

                    <div className="mt-4 flex items-start gap-2 rounded-xl bg-canvas p-3 text-xs leading-relaxed text-pine-900/55">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-pine-600" />
                      <span>{result.disclaimer}</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-pine-900/10 bg-white/70 p-5">
                  <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-pine-600">
                    <Gauge className="h-3.5 w-3.5" /> Model
                  </p>
                  <p className="mt-2 text-sm font-semibold text-ink">{result.model.algorithm.replaceAll('_', ' ')}</p>
                  <p className="mt-0.5 text-[11px] text-pine-900/40">{result.model.version}</p>
                  <p className="mt-2 text-[11px] leading-relaxed text-pine-900/50">{result.model.probability_note}</p>
                  <Link to="/models" className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-pine-700 hover:text-pine-900">
                    See the class distribution and metrics <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </>
            ) : (
              <>
                <div className="card p-6">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-pine-50 text-pine-700">
                    <Droplets className="h-5 w-5" />
                  </span>
                  <h2 className="mt-4 font-display text-xl font-extrabold text-ink">Low, Medium or High</h2>
                  <p className="mt-2 text-sm leading-relaxed text-pine-900/55">
                    The model outputs a scheduling class with all class probabilities. It does not
                    output litres, millimetres or an irrigation calendar.
                  </p>
                  <ul className="mt-4 space-y-2 text-xs text-pine-900/50">
                    {['Check root-zone moisture', 'Read local weather', 'Confirm crop stage', 'Then irrigate'].map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <span className="grid h-4 w-4 place-items-center rounded-full bg-pine-100 text-pine-700">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl border border-harvest-600/10 bg-harvest-50/70 p-5">
                  <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-harvest-800">
                    <AlertTriangle className="h-4 w-4" /> Simulated-data caveat
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-harvest-900/70">
                    The public dataset appears simulated. The reader of the recommendation is
                    responsible for checking field conditions before irrigating.
                  </p>
                </div>
              </>
            )}

            <div className="rounded-2xl border border-pine-900/10 bg-white p-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-pine-600">Pair with nutrition</p>
              <p className="mt-2 text-sm font-semibold text-ink">Water and nutrients interact.</p>
              <p className="mt-1 text-xs leading-relaxed text-pine-900/50">
                Run the fertilizer model for the same crop stage and irrigation context.
              </p>
              <Button to="/fertilizer" variant="secondary" size="sm" className="mt-3">
                Open fertilizer model <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
