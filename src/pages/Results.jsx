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
import { Badge, Button, CropIcon, FactorBar, ScoreRing } from '../components/UI'
import { PREVIOUS_CROPS, SEASONS, irrigationMethod, seasonMeta } from '../data/crops'
import { SIGNAL_WEIGHTS } from '../lib/engine'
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

export default function Results() {
  const location = useLocation()
  const analysis = location.state?.analysis || loadAnalysis()

  if (!analysis || !analysis.recommendations?.length) {
    return <Navigate to="/recommend" replace />
  }

  const { inputs, recommendations, createdAt } = analysis
  const top = recommendations[0]
  const season = seasonMeta(inputs.season)
  const previous = PREVIOUS_CROPS.find((crop) => crop.id === inputs.previousCrop)
  const water = irrigationMethod(inputs.irrigation)
  const economics = computeProfit(top, inputs.farmSize, top.economics.yield, top.economics.price)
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
            Analysis complete
          </Badge>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
            Your field, ranked.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-pine-900/60 sm:text-base">
            Five {season.name} crops scored against your soil, climate, water source, region and
            rotation history. Start with the top match, then open the full field plan.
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
          {/* Top recommendation ------------------------------------------------ */}
          <article className="card overflow-hidden">
            <div className="relative overflow-hidden bg-pine-950 px-5 py-6 text-white sm:px-8 sm:py-7">
              <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-lime-300/10 blur-3xl" aria-hidden="true" />
              <div className="pointer-events-none absolute -bottom-20 left-10 h-48 w-48 rounded-full bg-pine-400/25 blur-3xl" aria-hidden="true" />
              <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
                <div className="flex items-center gap-4 sm:gap-5">
                  <CropIcon crop={top} size="lg" className="ring-white/20" />
                  <div>
                    <Badge tone="white">
                      <Sparkles className="h-3 w-3" /> #1 best match
                    </Badge>
                    <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                      {top.name}
                    </h2>
                    <p className="mt-0.5 text-sm text-pine-200/70">{top.localName}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <Badge tone="white">{season.name}</Badge>
                      <Badge tone="white">{top.waterLabel} water</Badge>
                      <Badge tone="white">{top.durationLabel}</Badge>
                    </div>
                  </div>
                </div>
                <div className="sm:ml-auto">
                  <ScoreRing score={top.score} size={142} label="suitability" light />
                </div>
              </div>
              <div className="relative mt-6 flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3">
                <Info className="h-4 w-4 shrink-0 text-lime-300" />
                <p className="text-xs leading-relaxed text-pine-100/70">
                  {top.band.label} · Scores are relative to the {season.name} season and the inputs you
                  provided.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 border-b border-pine-900/10 bg-canvas/60 px-5 py-4 sm:grid-cols-3 sm:px-8">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-pine-900/40">Estimated profit</p>
                <p className="mt-0.5 font-display text-lg font-extrabold text-ink">
                  {formatINR(economics.profit, true)}
                </p>
                <p className="text-[10px] text-pine-900/40">for {inputs.farmSize} acres</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-pine-900/40">Break-even yield</p>
                <p className="mt-0.5 font-display text-lg font-extrabold text-ink">
                  {economics.breakEvenYield.toFixed(1)} q/acre
                </p>
                <p className="text-[10px] text-pine-900/40">at {formatINR(top.economics.price)}/quintal</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-pine-900/40">Water demand</p>
                <p className="mt-0.5 font-display text-lg font-extrabold text-ink">{top.waterLabel}</p>
                <p className="text-[10px] text-pine-900/40">{water.label} source</p>
              </div>
            </div>

            <div className="px-5 py-6 sm:px-8">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-pine-600">Why it fits</p>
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
                  {top.cautions.length ? (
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
                  ) : (
                    <p className="mt-3 flex items-start gap-2.5 text-sm leading-relaxed text-pine-900/70">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-pine-100 text-pine-700">
                        <ShieldCheck className="h-3 w-3" />
                      </span>
                      No major red flags in the inputs you provided. Still confirm variety choice with
                      your local KVK.
                    </p>
                  )}
                  <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                    <Button to={`/advisory/${top.id}`} className="group">
                      Open full advisory
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </Button>
                    <Button to="/recommend" variant="secondary">
                      Change inputs
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </article>

          {/* Shortlist --------------------------------------------------------- */}
          <section>
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-extrabold tracking-tight text-ink">
                  The rest of the shortlist
                </h2>
                <p className="mt-1 text-sm text-pine-900/50">
                  A different water source, market or rotation can move these up.
                </p>
              </div>
              <span className="hidden text-[11px] font-semibold text-pine-900/30 sm:block">
                Suitability score
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {recommendations.slice(1).map((crop) => (
                <Link
                  key={crop.id}
                  to={`/advisory/${crop.id}`}
                  className="group flex items-center gap-4 rounded-2xl border border-pine-900/10 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-pine-400/50 hover:shadow-card sm:p-5"
                >
                  <span className="hidden w-5 shrink-0 font-display text-sm font-extrabold text-pine-900/25 sm:block">
                    {String(crop.rank).padStart(2, '0')}
                  </span>
                  <CropIcon crop={crop} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold text-ink">{crop.name}</h3>
                      <Badge tone={crop.score >= 70 ? 'pine' : 'harvest'} className="!px-2 !py-0.5 !text-[10px]">
                        {crop.band.label}
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-pine-900/40">
                      {crop.localName} · {crop.durationLabel} · {crop.waterLabel} water
                    </p>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="h-1.5 w-full max-w-[240px] overflow-hidden rounded-full bg-pine-100">
                        <div
                          className={`h-full rounded-full ${crop.score >= 85 ? 'bg-pine-600' : 'bg-harvest-500'}`}
                          style={{ width: `${crop.score}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold tabular-nums text-pine-900/60">{crop.score}%</span>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-pine-900/25 transition group-hover:translate-x-0.5 group-hover:text-pine-600" />
                </Link>
              ))}
            </div>
          </section>

          {/* Score anatomy ----------------------------------------------------- */}
          <section className="card p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-pine-600">Explainability</p>
                <h2 className="mt-1 font-display text-xl font-extrabold tracking-tight text-ink">
                  How {top.name} scored {top.score}%
                </h2>
              </div>
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-pine-50 text-pine-700">
                <Gauge className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-pine-900/50">
              Each bar is an independent 0–100 sub-score. The published weight decides how much it
              contributes to the final suitability score.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
              {top.factors.map((factor) => (
                <div key={factor.key}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-pine-900/60">{factor.label}</span>
                    <span className="text-[10px] font-semibold text-pine-900/30">
                      weight {Math.round(SIGNAL_WEIGHTS[factor.key] * 100)}%
                    </span>
                  </div>
                  <FactorBar label={`${factor.labelText} match`} value={factor.percent} className="mt-1" />
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-2xl bg-canvas p-4 text-xs leading-relaxed text-pine-900/50">
              <span className="font-bold text-pine-900/75">Reading the score:</span> a strong climate
              match can outweigh a weaker nutrient score, but every component is visible. Scores are
              not probabilities and do not guarantee yield.
            </div>
          </section>

          {/* Advisory shortcuts ------------------------------------------------ */}
          <section>
            <h2 className="font-display text-xl font-extrabold tracking-tight text-ink">
              Take {top.name} into the field
            </h2>
            <p className="mt-1 text-sm text-pine-900/50">
              The full advisory is already tailored to your farm size and location.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {ADVISORY_TABS.slice(1).map((item) => (
                <Link
                  key={item.tab}
                  to={`/advisory/${top.id}?tab=${item.tab}`}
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
        </div>

        {/* Sidebar ----------------------------------------------------------- */}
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
              <SnapshotRow label="Soil N-P-K" value={`${inputs.n} · ${inputs.p} · ${inputs.k}`} />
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
              <IndianRupee className="h-3.5 w-3.5 text-lime-300" />
              Top-pick economics
            </p>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-pine-100/60">Revenue</span>
                <span className="font-bold">{formatINR(economics.revenue)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-pine-100/60">Cost</span>
                <span className="font-bold">{formatINR(economics.totalCost)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-white/10 pt-3">
                <span className="text-pine-100/60">Estimated profit</span>
                <span className={`font-display text-lg font-extrabold ${economics.profit >= 0 ? 'text-lime-300' : 'text-red-300'}`}>
                  {formatINR(economics.profit)}
                </span>
              </div>
            </div>
            <p className="mt-3 text-[10px] leading-relaxed text-pine-200/40">
              Based on reference yield and price for {inputs.farmSize} acres. Adjust both in the
              economics tab.
            </p>
            <Link
              to={`/advisory/${top.id}?tab=economics`}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-lime-300 hover:text-lime-200"
            >
              Open profit calculator <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="rounded-2xl border border-pine-900/10 bg-white/70 p-5">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-pine-600">Next step</p>
            <p className="mt-2 text-sm font-semibold text-ink">Check the variety, then the calendar.</p>
            <p className="mt-1 text-xs leading-relaxed text-pine-900/50">
              Your shortlist is a starting point. Ask your KVK which notified variety suits your
              sowing window and soil type.
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
