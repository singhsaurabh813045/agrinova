import { useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useParams, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bug,
  CalendarDays,
  Check,
  ChevronRight,
  Droplets,
  FlaskConical,
  Gauge,
  IndianRupee,
  Info,
  Leaf,
  MapPin,
  ShieldCheck,
  Sprout,
  TrendingUp,
  Wheat,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Badge, Button, CropIcon, FactorBar, ScoreRing } from '../components/UI'
import { CROP_MAP, WATER_PROFILES, irrigationMethod, seasonMeta } from '../data/crops'
import { computeProfit, formatINR, formatNumber } from '../lib/profit'
import { rangeScore } from '../lib/ranges'
import { loadAnalysis } from '../lib/session'

const TABS = [
  { id: 'overview', label: 'Overview', icon: Leaf },
  { id: 'irrigation', label: 'Irrigation', icon: Droplets },
  { id: 'nutrition', label: 'Nutrition', icon: Wheat },
  { id: 'protection', label: 'Protection', icon: ShieldCheck },
  { id: 'economics', label: 'Economics', icon: IndianRupee },
]

const STAGE_SHARES = [
  { name: 'Sowing & establishment', start: 0, end: 0.2 },
  { name: 'Vegetative growth', start: 0.2, end: 0.5 },
  { name: 'Flowering & fruiting', start: 0.5, end: 0.75 },
  { name: 'Maturity & harvest', start: 0.75, end: 1 },
]

const day = (fraction, duration) => Math.max(1, Math.round(duration * fraction))
const stageWindow = (stage, duration) => `Day ${day(stage.start, duration)}–${day(stage.end, duration)}`

function TabButton({ tab, active, onClick }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
        active
          ? 'bg-pine-900 text-white shadow-lg shadow-pine-900/10'
          : 'text-pine-900/50 hover:bg-pine-50 hover:text-pine-900'
      }`}
    >
      <tab.icon className={`h-4 w-4 ${active ? 'text-lime-300' : 'text-pine-500'}`} />
      {tab.label}
    </button>
  )
}

function Fact({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl border border-pine-900/10 bg-white p-4">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-pine-50 text-pine-700">
        <Icon className="h-4 w-4" />
      </span>
      <p className="mt-3 text-[10px] font-semibold uppercase tracking-wider text-pine-900/40">{label}</p>
      <p className="mt-0.5 text-sm font-bold leading-snug text-ink">{value}</p>
    </div>
  )
}

function conditionStatus(score) {
  if (score >= 0.999) return { label: 'In range', tone: 'text-pine-700 bg-pine-50 border-pine-200' }
  if (score >= 0.7) return { label: 'Close', tone: 'text-harvest-800 bg-harvest-50 border-harvest-200' }
  return { label: 'Outside', tone: 'text-red-700 bg-red-50 border-red-200' }
}

function OverviewTab({ crop, inputs }) {
  const conditions = [
    { label: 'Available N', ideal: crop.ideal.n, value: inputs?.n, unit: 'kg/ac' },
    { label: 'Available P', ideal: crop.ideal.p, value: inputs?.p, unit: 'kg/ac' },
    { label: 'Available K', ideal: crop.ideal.k, value: inputs?.k, unit: 'kg/ac' },
    { label: 'Soil pH', ideal: crop.ideal.ph, value: inputs?.ph, unit: '' },
    { label: 'Temperature', ideal: crop.ideal.temp, value: inputs?.temperature, unit: '°C' },
    { label: 'Humidity', ideal: crop.ideal.humidity, value: inputs?.humidity, unit: '%' },
    { label: 'Rainfall', ideal: crop.ideal.rainfall, value: inputs?.rainfall, unit: 'mm' },
  ]

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Fact icon={CalendarDays} label="Sowing window" value={crop.sowing} />
        <Fact icon={Sprout} label="Harvest window" value={crop.harvest} />
        <Fact icon={Gauge} label="Crop duration" value={crop.durationLabel} />
        <Fact icon={Droplets} label="Water demand" value={`${crop.waterLabel} · ${WATER_PROFILES[crop.water].totalCm} cm`} />
        <Fact icon={Leaf} label="Soil preference" value={crop.soil} />
        <Fact icon={MapPin} label="Major growing states" value={`${crop.states.slice(0, 3).join(', ')}${crop.states.length > 3 ? ` +${crop.states.length - 3}` : ''}`} />
        <Fact icon={TrendingUp} label="Reference yield" value={`${crop.economics.yield} q/acre`} />
        <Fact icon={IndianRupee} label="Reference price" value={`${formatINR(crop.economics.price)}/quintal`} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="card p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-pine-600">Ideal conditions</p>
              <h2 className="mt-1 font-display text-xl font-extrabold tracking-tight text-ink">
                Crop band vs your field
              </h2>
            </div>
            {!inputs && (
              <Badge tone="harvest">Add farm inputs</Badge>
            )}
          </div>

          <div className="mt-5 overflow-hidden rounded-2xl border border-pine-900/10">
            <div className="grid grid-cols-[1.2fr_1fr_1fr_auto] gap-3 bg-pine-50 px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-pine-900/40">
              <span>Parameter</span>
              <span>Ideal band</span>
              <span>Your field</span>
              <span className="text-right">Status</span>
            </div>
            {conditions.map((condition, index) => {
              const score = condition.value == null ? null : rangeScore(condition.value, condition.ideal, 0.75)
              const status = score == null ? null : conditionStatus(score)
              return (
                <div
                  key={condition.label}
                  className={`grid grid-cols-[1.2fr_1fr_1fr_auto] items-center gap-3 px-4 py-3 text-sm ${
                    index % 2 ? 'bg-white' : 'bg-canvas/50'
                  }`}
                >
                  <span className="font-semibold text-ink">{condition.label}</span>
                  <span className="text-pine-900/60">
                    {condition.ideal[0]}–{condition.ideal[1]} {condition.unit}
                  </span>
                  <span className="font-semibold text-ink">
                    {condition.value != null ? `${condition.value} ${condition.unit}` : '—'}
                  </span>
                  <span className="text-right">
                    {status ? (
                      <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${status.tone}`}>
                        {status.label}
                      </span>
                    ) : (
                      <span className="text-[10px] text-pine-900/30">—</span>
                    )}
                  </span>
                </div>
              )
            })}
          </div>

          {!inputs && (
            <div className="mt-4 flex flex-col gap-3 rounded-xl bg-canvas p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-pine-900/50">
                Enter your soil and climate values to compare them with these bands.
              </p>
              <Button to="/recommend" size="sm">Add my farm</Button>
            </div>
          )}
        </section>

        <section className="card p-5 sm:p-6">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-pine-600">Field calendar</p>
          <h2 className="mt-1 font-display text-xl font-extrabold tracking-tight text-ink">
            A season at a glance
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-pine-900/50">
            Day ranges are counted from sowing. Exact dates shift with variety and local weather.
          </p>

          <ol className="relative mt-6 space-y-5 border-l border-pine-200 pl-5">
            {STAGE_SHARES.map((stage, index) => (
              <li key={stage.name} className="relative">
                <span className="absolute -left-[26px] top-0.5 grid h-3.5 w-3.5 place-items-center rounded-full border-2 border-white bg-pine-600 ring-1 ring-pine-300" />
                <p className="text-[10px] font-bold uppercase tracking-wider text-pine-500">
                  {stageWindow(stage, crop.duration)}
                </p>
                <p className="mt-0.5 text-sm font-bold text-ink">{stage.name}</p>
                <p className="mt-1 text-xs leading-relaxed text-pine-900/50">
                  {index === 0 && 'Prepare the seedbed, confirm variety and apply the basal dose.'}
                  {index === 1 && 'Weed early, top-dress nutrients and watch for the first pest build-up.'}
                  {index === 2 && 'Protect moisture and scout twice a week. This is the yield-critical window.'}
                  {index === 3 && 'Taper irrigation, plan labour and harvest at the right moisture.'}
                </p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section className="rounded-2xl border border-pine-900/10 bg-white p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-pine-900 text-lime-300">
            <Sprout className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-pine-600">Five actions</p>
            <h2 className="font-display text-lg font-extrabold text-ink">Before you commit the field</h2>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            `Confirm a notified ${crop.name.toLowerCase()} variety for your district.`,
            'Test the soil if the last test is more than two years old.',
            'Line up seed treatment before the sowing window opens.',
            `Plan the first irrigation and ${crop.water === 'high' ? 'field bunds' : 'mulch for moisture'}.`,
            `Put a scouting date on the calendar for ${crop.issues[0].name.toLowerCase()}.`,
          ].map((action, index) => (
            <div key={action} className="rounded-xl bg-canvas p-3.5">
              <span className="font-display text-xs font-extrabold text-pine-500">0{index + 1}</span>
              <p className="mt-1 text-xs leading-relaxed text-pine-900/60">{action}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

function IrrigationTab({ crop, inputs }) {
  const profile = WATER_PROFILES[crop.water]
  const farmSize = inputs?.farmSize || 1
  const totalLitres = profile.totalCm * 40468.6 * farmSize
  const method = irrigationMethod(inputs?.irrigation)
  const maxDepth = Math.max(...profile.stages.map((stage) => stage.depthCm))

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <section className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-pine-600">Water plan</p>
            <h2 className="mt-1 font-display text-xl font-extrabold tracking-tight text-ink">
              Stage-wise irrigation
            </h2>
          </div>
          <Badge tone={crop.water === 'high' ? 'harvest' : 'pine'}>{profile.label} demand</Badge>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-canvas p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-pine-900/40">Season depth</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-ink">{profile.totalCm} cm</p>
            <p className="text-[10px] text-pine-900/40">per acre, indicative</p>
          </div>
          <div className="rounded-2xl bg-pine-900 p-4 text-white">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-pine-200/60">For {farmSize} acres</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-lime-300">
              {formatNumber(totalLitres / 100000)} lakh L
            </p>
            <p className="text-[10px] text-pine-200/50">approx. total water</p>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-pine-900/10 text-[10px] uppercase tracking-wider text-pine-900/40">
                <th className="pb-2.5 font-bold">Stage</th>
                <th className="pb-2.5 font-bold">Window</th>
                <th className="pb-2.5 font-bold">Depth</th>
                <th className="pb-2.5 font-bold">Field note</th>
              </tr>
            </thead>
            <tbody>
              {profile.stages.map((stage, index) => (
                <tr key={stage.name} className="border-b border-pine-900/5 last:border-0">
                  <td className="py-3 pr-3 align-top">
                    <span className="font-semibold text-ink">{stage.name}</span>
                    <div className="mt-1.5 h-1 w-24 overflow-hidden rounded-full bg-pine-100">
                      <div className="h-full rounded-full bg-pine-500" style={{ width: `${(stage.depthCm / maxDepth) * 100}%` }} />
                    </div>
                  </td>
                  <td className="py-3 pr-3 align-top text-xs text-pine-900/50">
                    {stageWindow(STAGE_SHARES[index], crop.duration)}
                  </td>
                  <td className="py-3 pr-3 align-top font-bold text-ink">{stage.depthCm} cm</td>
                  <td className="py-3 align-top text-xs leading-relaxed text-pine-900/50">{stage.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl bg-canvas p-3.5 text-xs leading-relaxed text-pine-900/50">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-600" />
          These depths are indicative for a normal rainfall year. Subtract effective rainfall and
          adjust for soil type; sandy soils need lighter, more frequent doses.
        </div>
      </section>

      <div className="space-y-4">
        <section className="rounded-2xl border border-pine-900/10 bg-white p-5">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-pine-600">
            <Droplets className="h-3.5 w-3.5" /> Your water source
          </p>
          <p className="mt-2 font-display text-lg font-extrabold text-ink">{inputs?.irrigation ? method.label : 'Not provided'}</p>
          <p className="mt-1 text-xs leading-relaxed text-pine-900/50">
            {crop.water === 'high'
              ? 'This crop needs assured water. Rainfed cultivation is high risk in a dry year.'
              : crop.water === 'medium'
                ? 'The crop can tolerate short dry spells, but flowering moisture is critical.'
                : 'A low-water crop — one or two protective irrigations are usually enough.'}
          </p>
          {inputs?.irrigation === 'rainfed' && crop.water !== 'low' && (
            <p className="mt-3 flex items-start gap-2 rounded-lg border border-harvest-200 bg-harvest-50 p-2.5 text-[11px] text-harvest-800">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Rainfed only: consider a shorter-duration variety or a protective farm-pond irrigation.
            </p>
          )}
        </section>

        <section className="rounded-2xl bg-pine-900 p-5 text-white">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-pine-200/70">Water-saving tips</p>
          <ul className="mt-3 space-y-3">
            {profile.tips.map((tip) => (
              <li key={tip} className="flex items-start gap-2.5 text-xs leading-relaxed text-pine-100/75">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lime-300" />
                {tip}
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-harvest-200 bg-harvest-50 p-5">
          <p className="flex items-center gap-2 text-xs font-bold text-harvest-800">
            <AlertTriangle className="h-4 w-4" /> Watch the roots, not the calendar
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-harvest-800/75">
            Irrigate when the root-zone moisture drops — not on a fixed day. Over-irrigation wastes
            power and can leach nitrogen below the root zone.
          </p>
        </section>
      </div>
    </div>
  )
}

function NutritionTab({ crop, inputs }) {
  const farmSize = inputs?.farmSize || 1
  const splits = [
    { name: 'Basal / sowing', share: 0.4, note: 'Place below the seed or mix into the root zone.' },
    { name: 'Vegetative top dress', share: 0.35, note: 'Apply with the first or second irrigation.' },
    { name: 'Flowering / fruiting', share: 0.25, note: 'Protect the crop during the yield-critical window.' },
  ]
  const total = {
    n: crop.fertilizer.n * farmSize,
    p: crop.fertilizer.p * farmSize,
    k: crop.fertilizer.k * farmSize,
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { label: 'Nitrogen (N)', value: total.n, perAcre: crop.fertilizer.n, tone: 'bg-pine-900 text-lime-300' },
          { label: 'Phosphorus (P)', value: total.p, perAcre: crop.fertilizer.p, tone: 'bg-white text-pine-800' },
          { label: 'Potassium (K)', value: total.k, perAcre: crop.fertilizer.k, tone: 'bg-harvest-500 text-pine-950' },
        ].map((nutrient) => (
          <div
            key={nutrient.label}
            className={`rounded-2xl border border-pine-900/10 p-5 ${
              nutrient.label.startsWith('Nitrogen') ? 'bg-pine-900 text-white' : nutrient.label.startsWith('Potassium') ? 'bg-harvest-100' : 'bg-white'
            }`}
          >
            <p className={`text-[10px] font-bold uppercase tracking-wider ${nutrient.label.startsWith('Nitrogen') ? 'text-pine-200/60' : 'text-pine-900/40'}`}>
              {nutrient.label}
            </p>
            <p className={`mt-1 font-display text-3xl font-extrabold ${nutrient.label.startsWith('Nitrogen') ? 'text-lime-300' : 'text-ink'}`}>
              {Math.round(nutrient.value)} <span className="text-sm font-bold">kg</span>
            </p>
            <p className={`mt-1 text-[11px] ${nutrient.label.startsWith('Nitrogen') ? 'text-pine-100/50' : 'text-pine-900/40'}`}>
              for {farmSize} acres · {nutrient.perAcre} kg/acre
            </p>
          </div>
        ))}
      </div>

      <section className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-pine-600">Fertilizer schedule</p>
            <h2 className="mt-1 font-display text-xl font-extrabold tracking-tight text-ink">
              Split the dose, protect the yield
            </h2>
          </div>
          <Badge tone="pine">{crop.family === 'legume' ? 'Legume · low starter N' : 'Cereal / oilseed dose'}</Badge>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-pine-900/10 text-[10px] uppercase tracking-wider text-pine-900/40">
                <th className="pb-2.5 font-bold">Stage</th>
                <th className="pb-2.5 font-bold">Share</th>
                <th className="pb-2.5 font-bold">N</th>
                <th className="pb-2.5 font-bold">P</th>
                <th className="pb-2.5 font-bold">K</th>
                <th className="pb-2.5 font-bold">Note</th>
              </tr>
            </thead>
            <tbody>
              {splits.map((split) => (
                <tr key={split.name} className="border-b border-pine-900/5 last:border-0">
                  <td className="py-3 pr-3 font-semibold text-ink">{split.name}</td>
                  <td className="py-3 pr-3 text-pine-900/50">{Math.round(split.share * 100)}%</td>
                  <td className="py-3 pr-3 font-bold text-ink">{Math.round(crop.fertilizer.n * split.share * farmSize)} kg</td>
                  <td className="py-3 pr-3 font-bold text-ink">{Math.round(crop.fertilizer.p * split.share * farmSize)} kg</td>
                  <td className="py-3 pr-3 font-bold text-ink">{Math.round(crop.fertilizer.k * split.share * farmSize)} kg</td>
                  <td className="py-3 text-xs leading-relaxed text-pine-900/50">{split.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-canvas p-3.5 text-xs leading-relaxed text-pine-900/50">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-600" />
          Values are nutrient targets for {farmSize} acres. Convert to urea, DAP and MOP using your
          soil test and local recommendation; do not apply all nitrogen at sowing.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <section className="rounded-2xl border border-pine-900/10 bg-white p-5">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-pine-600">
            <Leaf className="h-3.5 w-3.5" /> Organic first
          </p>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-pine-900/60">
            <li className="flex gap-2"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-pine-500" />Apply 4–5 tonnes of well-rotted FYM per acre before sowing.</li>
            <li className="flex gap-2"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-pine-500" />Use vermicompost or green manure where FYM is scarce.</li>
            <li className="flex gap-2"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-pine-500" />Treat seed with {crop.family === 'legume' ? 'Rhizobium and PSB' : 'Azotobacter and PSB'} biofertilizers.</li>
            <li className="flex gap-2"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-pine-500" />Recycle crop residue instead of burning it.</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-pine-900/10 bg-white p-5">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-pine-600">
            <FlaskConical className="h-3.5 w-3.5" /> Micronutrients
          </p>
          <p className="mt-2 text-xs leading-relaxed text-pine-900/60">
            Zinc deficiency is common in rice–wheat systems; boron matters for oilseeds and
            vegetables. Use a soil test before adding micronutrients.
          </p>
          <div className="mt-3 rounded-xl bg-canvas p-3 text-[11px] leading-relaxed text-pine-900/50">
            Foliar sprays are a rescue measure, not a substitute for soil correction. Follow the
            label and avoid mixing products without local advice.
          </div>
        </section>
      </div>

      <p className="flex items-start gap-2 rounded-xl border border-harvest-200 bg-harvest-50 p-4 text-xs leading-relaxed text-harvest-800">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        Fertilizer doses here are planning estimates. Over-application wastes money, pollutes water
        and can increase pest pressure. Confirm with your soil health card and KVK.
      </p>
    </div>
  )
}

function ProtectionTab({ crop }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {crop.issues.map((item) => (
          <article key={item.name} className="card p-5">
            <div className="flex items-start justify-between gap-2">
              <span
                className={`grid h-10 w-10 place-items-center rounded-xl ${
                  item.type === 'Pest' ? 'bg-harvest-100 text-harvest-700' : 'bg-pine-100 text-pine-700'
                }`}
              >
                {item.type === 'Pest' ? <Bug className="h-5 w-5" /> : <Leaf className="h-5 w-5" />}
              </span>
              <Badge tone={item.type === 'Pest' ? 'harvest' : 'pine'}>{item.type}</Badge>
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-ink">{item.name}</h3>
            <p className="mt-2 text-xs leading-relaxed text-pine-900/50">
              <span className="font-bold text-pine-900/70">Look for: </span>
              {item.symptoms}
            </p>
            <div className="mt-4 space-y-2">
              <div className="rounded-xl bg-pine-50 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-pine-700">Organic first</p>
                <p className="mt-1 text-[11px] leading-relaxed text-pine-900/60">{item.organic}</p>
              </div>
              <div className="rounded-xl bg-harvest-50 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-harvest-700">Chemical option</p>
                <p className="mt-1 text-[11px] leading-relaxed text-pine-900/60">{item.chemical}</p>
              </div>
            </div>
          </article>
        ))}
      </div>

      <section className="rounded-2xl border border-pine-900/10 bg-white p-5 sm:p-6">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-pine-600">Prevention beats rescue</p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            'Use certified seed and treat it before sowing.',
            'Scout twice a week from the vegetative stage.',
            'Keep field borders and bunds free of weed hosts.',
            'Rotate active ingredients; never mix on your own.',
          ].map((tip) => (
            <div key={tip} className="flex items-start gap-2 rounded-xl bg-canvas p-3.5 text-xs leading-relaxed text-pine-900/60">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-600" />
              {tip}
            </div>
          ))}
        </div>
      </section>

      <p className="flex items-start gap-2 rounded-xl border border-harvest-200 bg-harvest-50 p-4 text-xs leading-relaxed text-harvest-800">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        Pesticide names are examples, not prescriptions. Follow the current product label, wear
        protective equipment, respect pre-harvest intervals, and confirm with your local agriculture officer.
      </p>
    </div>
  )
}

function EconomicsTab({ crop, inputs }) {
  const farmSize = inputs?.farmSize || 1
  const [yieldValue, setYieldValue] = useState(crop.economics.yield)
  const [priceValue, setPriceValue] = useState(crop.economics.price)
  const economics = computeProfit(crop, farmSize, yieldValue, priceValue)
  const costColors = ['bg-pine-700', 'bg-pine-500', 'bg-lime-500', 'bg-harvest-500', 'bg-pine-300']

  const scenarioData = economics.scenarios.map((scenario) => ({
    name: scenario.name,
    profit: Math.round(scenario.profit),
    revenue: Math.round(scenario.revenue),
  }))

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Revenue', value: formatINR(economics.revenue), tone: 'text-ink', note: `${formatNumber(yieldValue)} q/acre` },
          { label: 'Total cost', value: formatINR(economics.totalCost), tone: 'text-ink', note: `${formatINR(crop.economics.cost)}/acre` },
          {
            label: 'Estimated profit',
            value: formatINR(economics.profit),
            tone: economics.profit >= 0 ? 'text-pine-700' : 'text-red-600',
            note: `${(economics.margin * 100).toFixed(0)}% margin`,
          },
          { label: 'Break-even yield', value: `${economics.breakEvenYield.toFixed(1)} q/ac`, tone: 'text-ink', note: 'at your price' },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-pine-900/10 bg-white p-5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-pine-900/40">{card.label}</p>
            <p className={`mt-1 font-display text-2xl font-extrabold tracking-tight ${card.tone}`}>{card.value}</p>
            <p className="mt-1 text-[10px] text-pine-900/40">{card.note}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="card p-5 sm:p-6">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-pine-600">Your assumptions</p>
          <h2 className="mt-1 font-display text-xl font-extrabold tracking-tight text-ink">
            Move the yield and price
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-pine-900/50">
            Reference values are pre-filled. Change them to match your variety and local mandi.
          </p>

          <div className="mt-6 space-y-7">
            <div>
              <div className="flex items-baseline justify-between">
                <label htmlFor="profit-yield" className="field-label">Expected yield</label>
                <span className="rounded-lg bg-pine-50 px-2 py-1 text-sm font-bold tabular-nums text-pine-800">
                  {yieldValue} <span className="text-[10px]">q/acre</span>
                </span>
              </div>
              <input
                id="profit-yield"
                type="range"
                className="range mt-3"
                min={Math.max(1, Math.round(crop.economics.yield * 0.3))}
                max={Math.round(crop.economics.yield * 2)}
                step={1}
                value={yieldValue}
                onChange={(event) => setYieldValue(Number(event.target.value))}
                style={{
                  '--fill': `${((yieldValue - Math.max(1, Math.round(crop.economics.yield * 0.3))) / (Math.max(1, Math.round(crop.economics.yield * 2)) - Math.max(1, Math.round(crop.economics.yield * 0.3)))) * 100}%`,
                }}
              />
              <div className="mt-1 flex justify-between text-[10px] text-pine-900/40">
                <span>{Math.max(1, Math.round(crop.economics.yield * 0.3))} q</span>
                <span>{Math.round(crop.economics.yield * 2)} q</span>
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between">
                <label htmlFor="profit-price" className="field-label">Market price</label>
                <span className="rounded-lg bg-harvest-50 px-2 py-1 text-sm font-bold tabular-nums text-harvest-800">
                  ₹{formatNumber(priceValue)} <span className="text-[10px]">/q</span>
                </span>
              </div>
              <input
                id="profit-price"
                type="range"
                className="range mt-3"
                min={Math.max(100, Math.round(crop.economics.price * 0.5))}
                max={Math.round(crop.economics.price * 1.8)}
                step={10}
                value={priceValue}
                onChange={(event) => setPriceValue(Number(event.target.value))}
                style={{
                  '--fill': `${((priceValue - Math.max(100, Math.round(crop.economics.price * 0.5))) / (Math.round(crop.economics.price * 1.8) - Math.max(100, Math.round(crop.economics.price * 0.5)))) * 100}%`,
                }}
              />
              <div className="mt-1 flex justify-between text-[10px] text-pine-900/40">
                <span>₹{formatNumber(Math.max(100, Math.round(crop.economics.price * 0.5)))}</span>
                <span>₹{formatNumber(Math.round(crop.economics.price * 1.8))}</span>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-xl bg-canvas p-3.5 text-[11px] leading-relaxed text-pine-900/50">
            Farm size: {farmSize} acres. Cost per acre: {formatINR(crop.economics.cost)}. Change farm
            size from the <Link to="/recommend" className="font-bold text-pine-700 underline underline-offset-2">farm profile</Link>.
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-pine-600">Profit scenarios</p>
              <h2 className="mt-1 font-display text-xl font-extrabold tracking-tight text-ink">
                Conservative to optimistic
              </h2>
            </div>
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-pine-50 text-pine-700">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>

          <div className="mt-4 h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scenarioData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="#e2ecdd" vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis
                  tickFormatter={(value) => formatINR(value, true)}
                  tickLine={false}
                  axisLine={false}
                  width={68}
                />
                <Tooltip
                  formatter={(value, name) => [formatINR(value), name === 'profit' ? 'Profit' : 'Revenue']}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #d7eadb',
                    boxShadow: '0 8px 24px rgba(9,31,20,0.12)',
                    fontSize: 12,
                  }}
                />
                <ReferenceLine y={0} stroke="#b2d6ba" />
                <Bar dataKey="profit" radius={[8, 8, 0, 0]} maxBarSize={56}>
                  {scenarioData.map((entry, index) => (
                    <Cell key={entry.name} fill={index === 1 ? '#22633b' : index === 2 ? '#84cc16' : '#83bb91'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            {economics.scenarios.map((scenario) => (
              <div key={scenario.name} className="rounded-xl bg-canvas p-3">
                <p className="text-[10px] font-semibold text-pine-900/40">{scenario.name}</p>
                <p className={`mt-1 text-sm font-extrabold ${scenario.profit >= 0 ? 'text-pine-800' : 'text-red-600'}`}>
                  {formatINR(scenario.profit, true)}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-pine-900/10 bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-pine-600">Cost split</p>
            <h2 className="mt-1 font-display text-lg font-extrabold text-ink">Where the money goes</h2>
          </div>
          <span className="text-right text-sm font-extrabold text-ink">{formatINR(economics.totalCost)}</span>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {economics.split.map((item, index) => (
            <div key={item.key} className="rounded-xl bg-canvas p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-pine-900/40">
                  <span className={`h-2 w-2 rounded-full ${costColors[index % costColors.length]}`} />
                  {item.label}
                </span>
                <span className="text-[11px] font-bold text-ink">{formatINR(item.value, true)}</span>
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-pine-100">
                <div
                  className={`h-full rounded-full ${costColors[index % costColors.length]}`}
                  style={{ width: `${(item.value / economics.totalCost) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[11px] leading-relaxed text-pine-900/40">
          Reference price: {formatINR(crop.economics.price)}/quintal. Mandi prices move daily; check
          the current MSP and your local mandi before selling. Labour and fuel costs also vary by district.
        </p>
      </section>
    </div>
  )
}

export default function Advisory() {
  const { cropId } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const analysis = location.state?.analysis || loadAnalysis()
  const crop = CROP_MAP[cropId]

  if (!crop) return <Navigate to="/crops" replace />

  const inputs = analysis?.inputs || null
  const stored = analysis?.recommendations?.find(
    (item) => (item.profileId || item.id) === crop.id,
  )
  const recommendation = stored || null
  const activeTab = TABS.some((tab) => tab.id === searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'overview'
  const season = seasonMeta(crop.seasons[0])
  const farmSize = inputs?.farmSize || 1

  const setTab = (tab) => {
    setSearchParams(tab === 'overview' ? {} : { tab }, { replace: true })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div>
      <section className="relative overflow-hidden border-b border-pine-900/10 bg-white">
        <div
          className="pointer-events-none absolute inset-0 bg-grid bg-[size:48px_48px] opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent)]"
          aria-hidden="true"
        />
        <div className="container-page relative py-8 sm:py-10">
          <Link
            to={analysis ? '/results' : '/crops'}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-pine-900/50 transition hover:text-pine-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {analysis ? 'Back to my shortlist' : 'Back to crop library'}
          </Link>

          <div className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-4 sm:gap-5">
              <CropIcon crop={crop} size="lg" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="pine">{season.name}</Badge>
                  <Badge tone="harvest">{crop.waterLabel} water</Badge>
                  <Badge tone="slate">{crop.durationLabel}</Badge>
                </div>
                <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
                  {crop.name}
                </h1>
                <p className="mt-1 text-sm text-pine-900/40">{crop.localName}</p>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-pine-900/60">{crop.summary}</p>
              </div>
            </div>

            {recommendation ? (
              <div className="flex shrink-0 items-center gap-4 rounded-2xl border border-pine-900/10 bg-canvas/70 p-4">
                <ScoreRing score={Math.round((recommendation.probability || 0) * 100)} size={96} label="prob." />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-pine-600">
                    Model probability
                  </p>
                  <p className="mt-1 text-sm font-bold text-ink">
                    Rank #{recommendation.rank} of 22 classes
                  </p>
                  <p className="mt-1 max-w-[150px] text-[11px] leading-relaxed text-pine-900/40">
                    Output for your soil and climate inputs. The {farmSize}-acre field plan uses
                    {' '}{inputs.state} and {season.name.toLowerCase()}.
                  </p>
                  <Link
                    to="/results"
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-pine-700 hover:text-pine-900"
                  >
                    View shortlist <ChevronRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="max-w-xs rounded-2xl border border-pine-900/10 bg-canvas/70 p-4">
                <p className="flex items-center gap-2 text-xs font-bold text-pine-800">
                  <Gauge className="h-4 w-4 text-pine-600" />
                  No model call for this crop yet
                </p>
                <p className="mt-1.5 text-[11px] leading-relaxed text-pine-900/50">
                  Add your soil and climate, then run the crop model to see this crop’s class probability alongside the alternatives.
                </p>
                <Button to="/recommend" size="sm" className="mt-3">
                  Run the model <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>

          <div className="mt-6 flex gap-1 overflow-x-auto rounded-2xl border border-pine-900/10 bg-canvas p-1.5" role="tablist">
            {TABS.map((tab) => (
              <TabButton key={tab.id} tab={tab} active={activeTab === tab.id} onClick={() => setTab(tab.id)} />
            ))}
          </div>
        </div>
      </section>

      <div className="container-page py-8 sm:py-10">
        {activeTab === 'overview' && <OverviewTab crop={crop} inputs={inputs} />}
        {activeTab === 'irrigation' && <IrrigationTab crop={crop} inputs={inputs} />}
        {activeTab === 'nutrition' && <NutritionTab crop={crop} inputs={inputs} />}
        {activeTab === 'protection' && <ProtectionTab crop={crop} />}
        {activeTab === 'economics' && <EconomicsTab key={crop.id} crop={crop} inputs={inputs} />}

        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-pine-900/10 bg-white p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-pine-50 text-pine-700">
              <Info className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink">Planning estimates, not a guarantee</p>
              <p className="mt-0.5 text-xs leading-relaxed text-pine-900/50">
                Confirm variety, fertilizer dose and pesticide use with your local KVK or agriculture officer.
              </p>
            </div>
          </div>
          <Button to="/recommend" variant="secondary" size="sm" className="shrink-0">
            Re-run my analysis
          </Button>
        </div>
      </div>
    </div>
  )
}
