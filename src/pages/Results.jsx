import { Link, Navigate, useLocation } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Droplets,
  Gauge,
  IndianRupee,
  Info,
  Leaf,
  MapPin,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Wheat,
} from 'lucide-react'
import { Badge, Button, CropIcon, ScoreRing } from '../components/UI'
import { PREVIOUS_CROPS, irrigationMethod, seasonMeta } from '../data/crops'
import { buildRecommendationView } from '../data/mlCrops'
import { computeProfit, formatINR } from '../lib/profit'
import { loadAnalysis } from '../lib/session'

const ADVISORY_TABS = [
  { tab: 'overview', label: 'Crop overview', icon: Leaf },
  { tab: 'irrigation', label: 'Irrigation plan', icon: Droplets },
  { tab: 'nutrition', label: 'Nutrition', icon: Wheat },
  { tab: 'protection', label: 'Protection', icon: ShieldCheck },
  { tab: 'economics', label: 'Economics', icon: IndianRupee },
]

function SnapshotRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="text-pine-900/50">{label}</dt>
      <dd className="text-right font-semibold text-ink">{value}</dd>
    </div>
  )
}

function ShapBars({ contributions }) {
  const max = Math.max(...contributions.map((item) => Math.abs(item.contribution)), 0.0001)
  return (
    <div className="space-y-3">
      {contributions.map((item) => (
        <div key={item.feature}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-xs font-semibold text-pine-900/60">
              {item.display_name}
              {item.formatted_value ? (
                <span className="ml-1 font-normal text-pine-900/35">· {item.formatted_value}</span>
              ) : null}
            </span>
            <span
              className={`shrink-0 text-[11px] font-bold tabular-nums ${
                item.contribution >= 0 ? 'text-pine-700' : 'text-harvest-700'
              }`}
            >
              {item.contribution >= 0 ? '+' : ''}
              {item.contribution.toFixed(4)}
            </span>
          </div>
          <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-pine-100">
            <div
              className={`h-full rounded-full ${
                item.contribution >= 0 ? 'bg-pine-600' : 'bg-harvest-500'
              }`}
              style={{ width: `${(Math.abs(item.contribution) / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

export default function Results() {
  const location = useLocation()
  const analysis = location.state?.analysis || loadAnalysis()

  if (!analysis?.model || !analysis.recommendations?.length) {
    return <Navigate to="/recommend" replace />
  }

  const { inputs, model, disclaimer, explanationStatus, createdAt } = analysis
  const recommendations = analysis.recommendations.map((item) =>
    item.profile ? item : buildRecommendationView(item),
  )
  const top = recommendations[0]
  const profile = top.profile
  const season = seasonMeta(inputs.season)
  const previous = PREVIOUS_CROPS.find((crop) => crop.id === inputs.previousCrop)
  const water = irrigationMethod(inputs.irrigation)
  const economics = profile
    ? computeProfit(profile, inputs.farmSize, profile.economics.yield, profile.economics.price)
    : null
  const probabilityPct = Number((top.probability * 100).toFixed(1))
  const analyzedOn = createdAt
    ? new Date(createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : 'just now'

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/recommend"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-pine-900/50 transition hover:text-pine-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Adjust farm inputs
        </Link>
        <p className="text-[11px] text-pine-900/40">Analysed {analyzedOn}</p>
      </div>

      <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Badge tone="pine">
            <Sparkles className="h-3.5 w-3.5" />
            Model analysis complete
          </Badge>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
            Your field, ranked.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-pine-900/60 sm:text-base">
            Five crops ranked by the trained classifier on your seven soil and climate values.
            Each probability is the model’s output for this input vector — not a rule-based score.
            Season, water source and farm size shape the field plan below.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="chip"><MapPin className="h-3.5 w-3.5" /> {inputs.state}</span>
          <span className="chip"><CalendarDays className="h-3.5 w-3.5" /> {season.name}</span>
          <span className="chip"><SlidersHorizontal className="h-3.5 w-3.5" /> {inputs.farmSize} acres</span>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="space-y-6">
          <article className="card overflow-hidden">
            <div className="relative overflow-hidden bg-pine-950 px-5 py-6 text-white sm:px-8 sm:py-7">
              <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-lime-300/10 blur-3xl" aria-hidden="true" />
              <div className="pointer-events-none absolute -bottom-20 left-10 h-48 w-48 rounded-full bg-pine-400/25 blur-3xl" aria-hidden="true" />
              <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
                <div className="flex items-center gap-4 sm:gap-5">
                  <CropIcon crop={top} size="lg" className="ring-white/20" />
                  <div>
                    <Badge tone="white">
                      <Sparkles className="h-3 w-3" /> #1 model class
                    </Badge>
                    <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                      {top.name}
                    </h2>
                    <p className="mt-0.5 text-sm text-pine-200/70">{top.localName}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {profile ? <Badge tone="white">{profile.waterLabel} water</Badge> : null}
                      {profile ? <Badge tone="white">{profile.durationLabel}</Badge> : null}
                      <Badge tone="white">{model.algorithm.replaceAll('_', ' ')}</Badge>
                    </div>
                  </div>
                </div>
                <div className="sm:ml-auto">
                  <ScoreRing score={probabilityPct} size={142} label="probability" light />
                </div>
              </div>
              <div className="relative mt-6 flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3">
                <Info className="h-4 w-4 shrink-0 text-lime-300" />
                <p className="text-xs leading-relaxed text-pine-100/70">
                  Probability is spread across all 22 crop classes. A 46% top class means the
                  remaining 54% is distributed among the alternatives, not that the crop is
                  “46% suitable” in the field.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 border-b border-pine-900/10 bg-canvas/60 px-5 py-4 sm:grid-cols-3 sm:px-8">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-pine-900/40">Model probability</p>
                <p className="mt-0.5 font-display text-lg font-extrabold text-ink">{probabilityPct}%</p>
                <p className="text-[10px] text-pine-900/40">top class of 22</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-pine-900/40">
                  {profile ? 'Reference profit' : 'Field-plan guide'}
                </p>
                <p className="mt-0.5 font-display text-lg font-extrabold text-ink">
                  {economics ? formatINR(economics.profit, true) : 'Profile available'}
                </p>
                <p className="text-[10px] text-pine-900/40">
                  {economics ? `for ${inputs.farmSize} acres` : 'open the crop guide'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-pine-900/40">Explanation</p>
                <p className="mt-0.5 font-display text-lg font-extrabold text-ink">
                  {explanationStatus === 'available' ? 'SHAP available' : 'Unavailable'}
                </p>
                <p className="text-[10px] text-pine-900/40">
                  {top.shap_contributions?.length || 0} contributing features
                </p>
              </div>
            </div>

            <div className="px-5 py-6 sm:px-8">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-pine-600">Why the model ranked it</p>
                  <ul className="mt-3 space-y-3">
                    {top.reasons.map((reason) => (
                      <li key={reason} className="flex items-start gap-2.5 text-sm leading-relaxed text-pine-900/70">
                        <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-pine-100 text-pine-700">
                          <Check className="h-3 w-3" />
                        </span>
                        {reason}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-harvest-700">Keep in mind</p>
                  <ul className="mt-3 space-y-3">
                    {top.cautions.map((caution) => (
                      <li key={caution} className="flex items-start gap-2.5 text-sm leading-relaxed text-pine-900/70">
                        <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-harvest-100 text-harvest-700">
                          <AlertTriangle className="h-3 w-3" />
                        </span>
                        {caution}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                    {profile ? (
                      <Button to={`/advisory/${profile.id}`} className="group">
                        Open full advisory
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </Button>
                    ) : null}
                    <Button to="/recommend" variant="secondary">
                      Change inputs
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </article>

          <section>
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-extrabold tracking-tight text-ink">
                  The rest of the shortlist
                </h2>
                <p className="mt-1 text-sm text-pine-900/50">
                  Each row is a separate class probability from the same model call.
                </p>
              </div>
              <span className="hidden text-[11px] font-semibold text-pine-900/30 sm:block">
                Probability
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {recommendations.slice(1).map((crop) => (
                <Link
                  key={crop.crop_id}
                  to={crop.profile ? `/advisory/${crop.profile.id}` : '/crops'}
                  className="group flex items-center gap-4 rounded-2xl border border-pine-900/10 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-pine-400/50 hover:shadow-card sm:p-5"
                >
                  <span className="hidden w-5 shrink-0 font-display text-sm font-extrabold text-pine-900/25 sm:block">
                    {String(crop.rank).padStart(2, '0')}
                  </span>
                  <CropIcon crop={crop} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold text-ink">{crop.name}</h3>
                      <Badge tone="pine" className="!px-2 !py-0.5 !text-[10px]">
                        model class
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-pine-900/40">
                      {crop.localName}
                      {crop.profile ? ` · ${crop.profile.durationLabel} · ${crop.profile.waterLabel} water` : ''}
                    </p>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="h-1.5 w-full max-w-[240px] overflow-hidden rounded-full bg-pine-100">
                        <div
                          className="h-full rounded-full bg-pine-600"
                          style={{ width: `${Math.max(1.5, crop.probability * 100)}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold tabular-nums text-pine-900/60">
                        {(crop.probability * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-pine-900/25 transition group-hover:translate-x-0.5 group-hover:text-pine-600" />
                </Link>
              ))}
            </div>
          </section>

          <section className="card p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-pine-600">Explainability</p>
                <h2 className="mt-1 font-display text-xl font-extrabold tracking-tight text-ink">
                  What pushed {top.name} to the top
                </h2>
              </div>
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-pine-50 text-pine-700">
                <Gauge className="h-5 w-5" />
              </span>
            </div>

            {top.shap_contributions?.length ? (
              <>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-pine-900/50">
                  SHAP values are computed live for this input vector. Positive values push the
                  model’s probability for {top.name} up; negative values pull it down. The units are
                  probability contributions, not agronomic weights.
                </p>
                <div className="mt-6 rounded-2xl bg-canvas p-4 sm:p-5">
                  <ShapBars contributions={top.shap_contributions} />
                </div>
                <div className="mt-4 flex flex-wrap gap-3 text-[10px] font-semibold uppercase tracking-wider text-pine-900/40">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-pine-600" /> supports this class
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-harvest-500" /> reduces this class
                  </span>
                </div>
              </>
            ) : (
              <div className="mt-4 rounded-2xl border border-harvest-200 bg-harvest-50 p-4 text-sm leading-relaxed text-harvest-900">
                SHAP could not be computed for this request. The ranking and probabilities above are
                still the trained model’s output; reload the page or check the API logs to restore
                explanations.
              </div>
            )}
          </section>

          {profile ? (
            <section>
              <h2 className="font-display text-xl font-extrabold tracking-tight text-ink">
                Take {top.name} into the field
              </h2>
              <p className="mt-1 text-sm text-pine-900/50">
                The advisory is a reference field guide; the model above only ranks crop classes.
              </p>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {ADVISORY_TABS.slice(1).map((item) => (
                  <Link
                    key={item.tab}
                    to={`/advisory/${profile.id}?tab=${item.tab}`}
                    className="group flex items-center gap-3 rounded-2xl border border-pine-900/10 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-pine-400/50 hover:shadow-card"
                  >
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-pine-50 text-pine-700 transition group-hover:bg-pine-800 group-hover:text-lime-300">
                      <item.icon className="h-4.5 w-4.5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-ink">{item.label}</p>
                      <p className="text-[11px] text-pine-900/40">Open this section</p>
                    </div>
                    <ArrowRight className="ml-auto h-4 w-4 text-pine-900/25 transition group-hover:text-pine-600" />
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-pine-900/10 px-5 py-4">
              <h2 className="font-display text-sm font-extrabold uppercase tracking-wider text-pine-900/60">
                Your inputs
              </h2>
              <Link to="/recommend" className="text-[11px] font-bold text-pine-700 hover:text-pine-900">
                Edit
              </Link>
            </div>
            <dl className="space-y-2.5 px-5 py-4 text-xs">
              <SnapshotRow label="State" value={inputs.state} />
              <SnapshotRow label="Season" value={season.name} />
              <SnapshotRow label="Soil N-P-K" value={`${inputs.n} · ${inputs.p} · ${inputs.k} kg/ha`} />
              <SnapshotRow label="pH" value={inputs.ph} />
              <SnapshotRow label="Temperature" value={`${inputs.temperature}°C`} />
              <SnapshotRow label="Humidity" value={`${inputs.humidity}%`} />
              <SnapshotRow label="Rainfall" value={`${inputs.rainfall} mm`} />
              <SnapshotRow label="Farm size" value={`${inputs.farmSize} acres`} />
              <SnapshotRow label="Previous crop" value={previous?.name || 'Fallow'} />
              <SnapshotRow label="Water source" value={water.label} />
            </dl>
          </div>

          <div className="rounded-2xl bg-pine-900 p-5 text-white">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-pine-200/70">
              <Gauge className="h-3.5 w-3.5 text-lime-300" />
              Model provenance
            </p>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-pine-100/60">Algorithm</span>
                <span className="text-right font-bold capitalize">{model.algorithm.replaceAll('_', ' ')}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-pine-100/60">Version</span>
                <span className="text-right text-xs font-semibold">{model.version}</span>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3">
                <span className="text-pine-100/60">Explanation</span>
                <span className={`font-bold ${explanationStatus === 'available' ? 'text-lime-300' : 'text-harvest-300'}`}>
                  {explanationStatus === 'available' ? 'SHAP' : 'Unavailable'}
                </span>
              </div>
            </div>
            <Link
              to="/models"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-lime-300 hover:text-lime-200"
            >
              See model metrics and plots <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {economics && profile ? (
            <div className="rounded-2xl border border-pine-900/10 bg-white/70 p-5">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-pine-600">
                <IndianRupee className="h-3.5 w-3.5" />
                Reference economics
              </p>
              <p className="mt-2 text-sm font-semibold text-ink">
                {formatINR(economics.profit)} estimated profit
              </p>
              <p className="mt-1 text-xs leading-relaxed text-pine-900/50">
                Based on the field-guide yield and price for {inputs.farmSize} acres. These are
                planning references, not model outputs.
              </p>
              <Link
                to={`/advisory/${profile.id}?tab=economics`}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-pine-700 hover:text-pine-900"
              >
                Open profit calculator <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : null}

          <div className="rounded-2xl border border-harvest-600/10 bg-harvest-50/70 p-5">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-harvest-800">
              <AlertTriangle className="h-3.5 w-3.5" />
              Responsible use
            </p>
            <p className="mt-2 text-xs leading-relaxed text-harvest-900/70">{disclaimer}</p>
          </div>
        </aside>
      </div>
    </div>
  )
}
