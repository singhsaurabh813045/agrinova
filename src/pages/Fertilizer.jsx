import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Beaker,
  Droplets,
  FlaskConical,
  Info,
  Leaf,
  Loader2,
  Sparkles,
  Sprout,
  Thermometer,
} from 'lucide-react'
import { Badge, Button } from '../components/UI'
import { ApiError, api } from '../lib/api'

const DEFAULTS = {
  soil_type: 'Loamy',
  soil_ph: 6.5,
  soil_moisture: 35,
  organic_carbon: 0.8,
  electrical_conductivity: 0.5,
  nitrogen_level: 90,
  phosphorus_level: 45,
  potassium_level: 50,
  temperature: 28,
  humidity: 70,
  rainfall: 150,
  crop_type: 'Rice',
  crop_growth_stage: 'Vegetative',
  season: 'Kharif',
  irrigation_type: 'Canal',
  previous_crop: 'Wheat',
  region: 'East',
  fertilizer_used_last_season: 100,
  yield_last_season: 4.5,
  top_k: 3,
}

const FALLBACK_OPTIONS = {
  soil_types: ['Clay', 'Loamy', 'Sandy', 'Silt'],
  crops: ['Cotton', 'Maize', 'Potato', 'Rice', 'Sugarcane', 'Tomato', 'Wheat'],
  growth_stages: ['Flowering', 'Harvest', 'Sowing', 'Vegetative'],
  seasons: ['Kharif', 'Rabi', 'Zaid'],
  irrigation_types: ['Canal', 'Drip', 'Rainfed', 'Sprinkler'],
  previous_crops: ['Cotton', 'Maize', 'Potato', 'Rice', 'Sugarcane', 'Tomato', 'Wheat'],
  regions: ['Central', 'East', 'North', 'South', 'West'],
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

export default function Fertilizer() {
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
        const next = payload.options?.fertilizer
        if (!next) return
        setOptions(next)
        setForm((current) => ({
          ...current,
          soil_type: next.soil_types.includes(current.soil_type) ? current.soil_type : next.soil_types[0],
          crop_type: next.crops.includes(current.crop_type) ? current.crop_type : next.crops[0],
          crop_growth_stage: next.growth_stages.includes(current.crop_growth_stage) ? current.crop_growth_stage : next.growth_stages[0],
          season: next.seasons.includes(current.season) ? current.season : next.seasons[0],
          irrigation_type: next.irrigation_types.includes(current.irrigation_type) ? current.irrigation_type : next.irrigation_types[0],
          previous_crop: next.previous_crops.includes(current.previous_crop) ? current.previous_crop : next.previous_crops[0],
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
          ['soil_type', 'crop_type', 'crop_growth_stage', 'season', 'irrigation_type', 'previous_crop', 'region'].includes(key)
            ? value
            : Number(value),
        ]),
      )
      setResult(await api.recommendFertilizer(payload))
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : 'The fertilizer model could not complete this request.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative overflow-hidden bg-hero-glow">
      <div className="pointer-events-none absolute inset-0 bg-grid bg-[size:56px_56px] opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_55%)]" aria-hidden="true" />
      <div className="container-page relative py-12 sm:py-16">
        <div className="max-w-3xl">
          <Badge tone="pine">
            <FlaskConical className="h-3.5 w-3.5" />
            Fertilizer model · Random Forest
          </Badge>
          <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
            Match a nutrient source to the field.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-pine-900/60">
            A seven-class classifier ranks fertilizer types from soil, crop, growth stage and
            weather context. The public training data appears synthetic, so this is a demonstration
            of the pipeline — not a substitute for a soil test.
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
              icon={Beaker}
              title="Soil test"
              description="Use the units reported by the training dataset; confirm your lab report before relying on the output."
            />
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <SelectField label="Soil type" value={form.soil_type} onChange={(value) => update('soil_type', value)} values={options.soil_types} />
              <NumberField label="Soil pH" value={form.soil_ph} onChange={(value) => updateNumber('soil_ph', value)} min={0} max={14} step={0.1} />
              <NumberField label="Soil moisture (%)" value={form.soil_moisture} onChange={(value) => updateNumber('soil_moisture', value)} min={0} max={100} />
              <NumberField label="Organic carbon" value={form.organic_carbon} onChange={(value) => updateNumber('organic_carbon', value)} min={0} max={10} step={0.1} />
              <NumberField label="Electrical conductivity" value={form.electrical_conductivity} onChange={(value) => updateNumber('electrical_conductivity', value)} min={0} max={20} step={0.1} />
              <div className="sm:col-span-1" />
              <NumberField label="Nitrogen level" value={form.nitrogen_level} onChange={(value) => updateNumber('nitrogen_level', value)} min={0} max={300} step={1} />
              <NumberField label="Phosphorus level" value={form.phosphorus_level} onChange={(value) => updateNumber('phosphorus_level', value)} min={0} max={300} step={1} />
              <NumberField label="Potassium level" value={form.potassium_level} onChange={(value) => updateNumber('potassium_level', value)} min={0} max={300} step={1} />
            </div>

            <div className="mt-7">
              <SectionTitle icon={Sprout} title="Crop context" description="Growth stage, season and rotation are model features." />
            </div>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <SelectField label="Crop" value={form.crop_type} onChange={(value) => update('crop_type', value)} values={options.crops} />
              <SelectField label="Growth stage" value={form.crop_growth_stage} onChange={(value) => update('crop_growth_stage', value)} values={options.growth_stages} />
              <SelectField label="Season" value={form.season} onChange={(value) => update('season', value)} values={options.seasons} />
              <SelectField label="Irrigation type" value={form.irrigation_type} onChange={(value) => update('irrigation_type', value)} values={options.irrigation_types} />
              <SelectField label="Previous crop" value={form.previous_crop} onChange={(value) => update('previous_crop', value)} values={options.previous_crops} />
              <SelectField label="Region" value={form.region} onChange={(value) => update('region', value)} values={options.regions} />
            </div>

            <div className="mt-7">
              <SectionTitle icon={Thermometer} title="Weather and last season" description="Values are used exactly as supplied to the persisted pipeline." />
            </div>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <NumberField label="Temperature (°C)" value={form.temperature} onChange={(value) => updateNumber('temperature', value)} min={-10} max={60} step={0.5} />
              <NumberField label="Humidity (%)" value={form.humidity} onChange={(value) => updateNumber('humidity', value)} min={0} max={100} />
              <NumberField label="Rainfall (mm)" value={form.rainfall} onChange={(value) => updateNumber('rainfall', value)} min={0} max={5000} step={1} />
              <NumberField label="Fertilizer used last season" value={form.fertilizer_used_last_season} onChange={(value) => updateNumber('fertilizer_used_last_season', value)} min={0} max={2000} step={1} />
              <NumberField label="Yield last season" value={form.yield_last_season} onChange={(value) => updateNumber('yield_last_season', value)} min={0} max={100} step={0.1} />
            </div>

            {error ? (
              <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>
            ) : null}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button type="submit" size="lg" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {loading ? 'Running classifier…' : 'Rank fertilizer classes'}
              </Button>
              <p className="text-[11px] text-pine-900/40">Top three class probabilities, computed live.</p>
            </div>
          </form>

          <aside className="space-y-4 lg:sticky lg:top-24">
            {result ? (
              <>
                <div className="card overflow-hidden">
                  <div className="bg-pine-950 px-5 py-6 text-white">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-pine-200/60">Top-class recommendation</p>
                    <p className="mt-2 font-display text-3xl font-extrabold tracking-tight">{result.recommendations[0].fertilizer}</p>
                    <p className="mt-1 text-sm text-pine-200/60">
                      {(result.recommendations[0].probability * 100).toFixed(1)}% model probability
                    </p>
                  </div>
                  <div className="space-y-4 p-5">
                    {result.recommendations.map((item) => (
                      <div key={item.fertilizer}>
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-sm font-bold text-ink">{item.fertilizer}</span>
                          <span className="text-xs font-bold tabular-nums text-pine-800">{(item.probability * 100).toFixed(1)}%</span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-pine-100">
                          <div className="h-full rounded-full bg-pine-600" style={{ width: `${Math.max(1, item.probability * 100)}%` }} />
                        </div>
                        <p className="mt-2 text-[11px] leading-relaxed text-pine-900/50">{item.note}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-harvest-600/10 bg-harvest-50/70 p-5">
                  <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-harvest-800">
                    <AlertTriangle className="h-4 w-4" /> Read this first
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-harvest-900/70">{result.disclaimer}</p>
                </div>

                <div className="rounded-2xl border border-pine-900/10 bg-white/70 p-5">
                  <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-pine-600">
                    <Info className="h-3.5 w-3.5" /> Model
                  </p>
                  <p className="mt-2 text-sm font-semibold text-ink">{result.model.algorithm.replaceAll('_', ' ')}</p>
                  <p className="mt-0.5 text-[11px] text-pine-900/40">{result.model.version}</p>
                  <Link to="/models" className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-pine-700 hover:text-pine-900">
                    Check the real metrics <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </>
            ) : (
              <>
                <div className="card p-6">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-pine-50 text-pine-700">
                    <FlaskConical className="h-5 w-5" />
                  </span>
                  <h2 className="mt-4 font-display text-xl font-extrabold text-ink">A class, not a dose</h2>
                  <p className="mt-2 text-sm leading-relaxed text-pine-900/55">
                    The model predicts a fertilizer class and returns the actual class
                    probabilities. It does not calculate kg per acre, a product grade or an
                    application schedule.
                  </p>
                </div>
                <div className="rounded-2xl border border-harvest-600/10 bg-harvest-50/70 p-5">
                  <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-harvest-800">
                    <AlertTriangle className="h-4 w-4" /> Synthetic-data caveat
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-harvest-900/70">
                    This dataset appears synthetic and is not field-validated. Use a soil health
                    card and a qualified agronomist before purchasing fertilizer.
                  </p>
                </div>
              </>
            )}

            <div className="rounded-2xl border border-pine-900/10 bg-white p-5">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-pine-600">
                <Droplets className="h-3.5 w-3.5" /> Next step
              </p>
              <p className="mt-2 text-sm font-semibold text-ink">Check irrigation need too.</p>
              <p className="mt-1 text-xs leading-relaxed text-pine-900/50">
                Nutrient availability only matters when soil moisture is adequate. Run the
                irrigation model on the same field context.
              </p>
              <Button to="/irrigation" variant="secondary" size="sm" className="mt-3">
                Open irrigation model <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </aside>
        </div>

        <div className="mt-12 flex items-start gap-3 rounded-2xl border border-pine-900/10 bg-white/70 p-5">
          <Leaf className="mt-0.5 h-4 w-4 shrink-0 text-pine-600" />
          <p className="text-xs leading-relaxed text-pine-900/55">
            AgriNova deliberately shows the synthetic-data warning instead of presenting this
            classifier as field-proven agronomy. That distinction is part of the project, not a
            footnote.
          </p>
        </div>
      </div>
    </div>
  )
}
