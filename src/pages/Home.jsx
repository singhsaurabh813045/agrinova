import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Check,
  ChevronRight,
  CloudSun,
  Droplets,
  Gauge,
  IndianRupee,
  Leaf,
  MapPin,
  Repeat2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sprout,
  TrendingUp,
  Zap,
} from 'lucide-react'
import { Badge, Button, CropIcon, FactorBar, ScoreRing, SectionHeading, Stat } from '../components/UI'
import { CROPS, DEFAULT_INPUTS, STATES, seasonMeta } from '../data/crops'
import { evaluateCrop } from '../lib/engine'

const sample = evaluateCrop(CROPS.find((crop) => crop.id === 'rice'), DEFAULT_INPUTS)
const sampleFactors = Object.fromEntries(sample.factors.map((factor) => [factor.key, factor]))

const FEATURES = [
  {
    icon: Sprout,
    title: 'Soil-aware crop matching',
    text: 'N, P, K and pH are compared against each crop’s comfortable band — not a single hidden score.',
  },
  {
    icon: CloudSun,
    title: 'Local climate fit',
    text: 'Seasonal temperature, humidity and rainfall are matched to the realities of your district.',
  },
  {
    icon: Repeat2,
    title: 'Rotation intelligence',
    text: 'The crop you grew last season changes the ranking. Legume breaks are rewarded; repeat cereals are flagged.',
  },
  {
    icon: Droplets,
    title: 'Water and nutrition plan',
    text: 'Know the water demand and a stage-wise N-P-K schedule before you commit the field.',
  },
  {
    icon: ShieldCheck,
    title: 'Pest and disease playbook',
    text: 'Scout for the right pest at the right stage, with organic-first and chemical options clearly separated.',
  },
  {
    icon: IndianRupee,
    title: 'Profit projections',
    text: 'Model yield, price and cost to see revenue, margin and break-even before sowing.',
  },
]

const STEPS = [
  {
    number: '01',
    icon: Gauge,
    title: 'Describe your farm',
    text: 'Add soil test values, local climate, season, water source and the previous crop. Most fields take under a minute.',
  },
  {
    number: '02',
    icon: Sparkles,
    title: 'Compare ranked crops',
    text: 'Get five seasonal crops scored on seven signals, with the strongest reasons and the risks spelled out.',
  },
  {
    number: '03',
    icon: Leaf,
    title: 'Plan the whole season',
    text: 'Open a field plan for irrigation, nutrition, pest scouting and profit — then adjust it to your farm size.',
  },
]

const METHOD_SIGNALS = [
  { label: 'Soil nutrients', weight: 27 },
  { label: 'Climate fit', weight: 27 },
  { label: 'Season fit', weight: 10 },
  { label: 'Rotation safety', weight: 10 },
  { label: 'Water availability', weight: 10 },
  { label: 'pH balance', weight: 8 },
  { label: 'Regional fit', weight: 8 },
]

export default function Home() {
  return (
    <>
      {/* Hero ---------------------------------------------------------------- */}
      <section className="relative overflow-hidden bg-hero-glow">
        <div
          className="pointer-events-none absolute inset-0 bg-grid bg-[size:56px_56px] opacity-60 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
          aria-hidden="true"
        />
        <div className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-lime-300/20 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-pine-400/20 blur-3xl" aria-hidden="true" />

        <div className="container-page relative grid grid-cols-1 items-center gap-14 py-16 lg:grid-cols-[1.02fr_0.98fr] lg:py-24">
          <div className="animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-pine-900/10 bg-white/80 px-3 py-1.5 text-xs font-semibold text-pine-800 shadow-sm backdrop-blur">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-pine-500 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-pine-600" />
              </span>
              Built for Indian farms · {CROPS.length} crops · {STATES.length} states
            </div>

            <h1 className="mt-6 max-w-xl font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Grow the{' '}
              <span className="relative whitespace-nowrap text-pine-700">
                right crop.
                <svg
                  className="absolute -bottom-2 left-0 h-3 w-full text-lime-400"
                  viewBox="0 0 220 12"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path d="M2 9C48 3 96 2 218 5" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </span>{' '}
              <span className="mt-1 block sm:mt-0 sm:inline">Every season.</span>
            </h1>

            <p className="mt-6 max-w-lg text-base leading-relaxed text-pine-900/60 sm:text-lg">
              AgriNova turns a soil test, your local climate and last season’s crop into
              a ranked field plan — with the reasoning, water needs and profit math in plain view.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button to="/recommend" size="lg" className="group w-full sm:w-auto">
                Analyse my farm
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
              <Button to="/crops" size="lg" variant="secondary" className="w-full sm:w-auto">
                Explore the crop library
              </Button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-medium text-pine-900/50">
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck className="h-4 w-4 text-pine-600" /> No sign-up
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck className="h-4 w-4 text-pine-600" /> Explainable scores
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck className="h-4 w-4 text-pine-600" /> Works without an account
              </span>
            </div>
          </div>

          {/* Sample result card */}
          <div className="relative mx-auto w-full max-w-md animate-fade-up lg:mx-0 lg:ml-auto">
            <div className="relative overflow-hidden rounded-[28px] border border-pine-900/10 bg-white p-5 shadow-lift sm:p-6">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-pine-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-pine-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-pine-500" />
                  Sample analysis
                </span>
                <span className="text-[11px] font-medium text-pine-900/40">Kharif · West Bengal</span>
              </div>

              <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.18em] text-pine-600 sm:hidden">
                Top recommendation
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-4 sm:mt-6">
                <CropIcon crop={sample} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="hidden text-[10px] font-bold uppercase tracking-[0.18em] text-pine-600 sm:block">
                    Top recommendation
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-ink">
                    {sample.name}
                  </h3>
                  <p className="text-sm text-pine-900/50">{sample.localName}</p>
                </div>
                <div className="ml-auto shrink-0">
                  <ScoreRing score={sample.score} size={96} />
                </div>
              </div>

              <div className="mt-5 rounded-2xl bg-canvas p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-pine-900/40">
                  Why it ranks first
                </p>
                <div className="mt-3 space-y-2.5">
                  <FactorBar label="Soil nutrients" value={sampleFactors.soil.percent} />
                  <FactorBar label="Climate fit" value={sampleFactors.climate.percent} />
                  <FactorBar label="Rotation safety" value={sampleFactors.rotation.percent} />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-pine-900/10 bg-white px-3 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-pine-900/40">Water</p>
                  <p className="mt-0.5 text-sm font-bold text-ink">{sample.waterLabel}</p>
                </div>
                <div className="rounded-xl border border-pine-900/10 bg-white px-3 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-pine-900/40">Duration</p>
                  <p className="mt-0.5 text-sm font-bold text-ink">{sample.durationLabel}</p>
                </div>
              </div>

              <Link
                to="/advisory/rice"
                className="group mt-4 flex items-center justify-between rounded-xl bg-pine-900 px-4 py-3 transition hover:bg-pine-800"
              >
                <p className="text-xs font-medium text-pine-100/70">Full plan: irrigation + profit</p>
                <span className="grid h-7 w-7 place-items-center rounded-full bg-lime-300 text-pine-950 transition group-hover:bg-lime-200">
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            </div>

            <div className="absolute -bottom-4 left-6 right-6 -z-10 h-8 rounded-full bg-pine-950/10 blur-2xl" aria-hidden="true" />
          </div>
        </div>

        <div className="container-page relative pb-10">
          <div className="grid grid-cols-2 gap-6 rounded-3xl border border-pine-900/10 bg-white/80 px-6 py-6 shadow-sm backdrop-blur sm:grid-cols-4 sm:px-8">
            <Stat value={`${CROPS.length}`} label="Crops profiled" detail="Cereals, pulses, oilseeds & vegetables" />
            <Stat value={`${STATES.length}`} label="States covered" detail="Regional suitability built in" />
            <Stat value="7" label="Scored signals" detail="From soil to rotation" />
            <Stat value="< 1 min" label="To a shortlist" detail="No account required" />
          </div>
        </div>
      </section>

      {/* Features ------------------------------------------------------------ */}
      <section id="features" className="container-page py-20 sm:py-24">
        <SectionHeading
          eyebrow="What you get"
          title="A complete field decision, not just a crop name"
          description="Most tools stop at a prediction. AgriNova carries the decision through water, nutrition, protection and the economics of your farm size."
        />

        <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <article
              key={feature.title}
              className="group rounded-3xl border border-pine-900/10 bg-white p-6 shadow-card transition duration-300 hover:-translate-y-1 hover:border-pine-400/40 hover:shadow-lift"
            >
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-pine-50 text-pine-700 transition group-hover:bg-pine-800 group-hover:text-lime-300">
                <feature.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-5 font-display text-lg font-bold tracking-tight text-ink">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-pine-900/60">{feature.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* How it works -------------------------------------------------------- */}
      <section id="how-it-works" className="relative overflow-hidden bg-pine-950 py-20 sm:py-24">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, #bef264 0, transparent 28%), radial-gradient(circle at 80% 60%, #529a66 0, transparent 32%)',
          }}
          aria-hidden="true"
        />
        <div className="container-page relative">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading
              eyebrow="How it works"
              title="From soil test to a season plan in three steps"
              description="AgriNova is deliberately simple: describe the field, compare the ranked crops, then take the plan you need."
              align="left"
              light
            />
            <Button to="/recommend" variant="light" className="shrink-0">
              Start with your farm
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <div key={step.number} className="relative">
                <div className="h-full rounded-3xl border border-white/10 bg-white/[0.06] p-6 backdrop-blur-sm">
                  <div className="flex items-center justify-between">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-lime-300/10 text-lime-300">
                      <step.icon className="h-5 w-5" />
                    </span>
                    <span className="font-display text-3xl font-extrabold text-white/10">{step.number}</span>
                  </div>
                  <h3 className="mt-6 font-display text-lg font-bold text-white">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-pine-100/60">{step.text}</p>
                </div>
                {index < STEPS.length - 1 && (
                  <ChevronRight className="absolute -right-3 top-1/2 z-10 hidden h-5 w-5 -translate-y-1/2 text-lime-300/50 md:block" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Crop preview -------------------------------------------------------- */}
      <section className="container-page py-20 sm:py-24">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            eyebrow="Crop library"
            title="Sixteen crops, profiled for real conditions"
            description="Each crop carries its own nutrient band, climate window, water demand, pest playbook and economics."
            align="left"
          />
          <Link
            to="/crops"
            className="group inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-pine-700 hover:text-pine-900"
          >
            Browse all {CROPS.length} crops
            <span className="grid h-8 w-8 place-items-center rounded-full border border-pine-900/10 bg-white transition group-hover:border-pine-700 group-hover:bg-pine-50">
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {CROPS.slice(0, 8).map((crop) => {
            const season = seasonMeta(crop.seasons[0])
            return (
              <Link
                key={crop.id}
                to={`/advisory/${crop.id}`}
                className="group rounded-2xl border border-pine-900/10 bg-white p-4 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-pine-400/50 hover:shadow-card"
              >
                <div className="flex items-center gap-3">
                  <CropIcon crop={crop} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-bold text-ink">{crop.name}</p>
                    <p className="truncate text-xs text-pine-900/40">{crop.localName}</p>
                  </div>
                  <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-pine-900/25 transition group-hover:text-pine-600" />
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                  <Badge>{season.name}</Badge>
                  <Badge tone="harvest">{crop.waterLabel} water</Badge>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Methodology --------------------------------------------------------- */}
      <section id="methodology" className="bg-pine-50/60 py-20 sm:py-24">
        <div className="container-page grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading
              eyebrow="Methodology"
              title="Explainable by design"
              description="No black-box prediction. Every crop is scored against seven transparent signals, and the weights are published in the interface."
              align="left"
            />
            <ul className="mt-8 space-y-3">
              {[
                'Ideal ranges come from crop agronomy, not fabricated precision.',
                'Rotation rules reward legume breaks and flag repeat cropping.',
                'Water availability is compared with the crop’s actual demand.',
                'The result is a suitability score — a planning aid, not a guarantee.',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-pine-900/70">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-pine-700 text-lime-300">
                    <Check className="h-3 w-3" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <Button to="/recommend" variant="secondary">
                See the model in action
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="card p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-pine-600">Score anatomy</p>
                <h3 className="mt-1 font-display text-xl font-extrabold text-ink">Seven weighted signals</h3>
              </div>
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-pine-900 text-lime-300">
                <Gauge className="h-5 w-5" />
              </span>
            </div>

            <div className="mt-6 flex h-3 overflow-hidden rounded-full">
              {METHOD_SIGNALS.map((signal, index) => (
                <div
                  key={signal.label}
                  className={
                    index % 3 === 0
                      ? 'bg-pine-700'
                      : index % 3 === 1
                        ? 'bg-pine-500'
                        : 'bg-lime-400'
                  }
                  style={{ width: `${signal.weight}%` }}
                />
              ))}
            </div>

            <div className="mt-6 space-y-3">
              {METHOD_SIGNALS.map((signal) => (
                <div key={signal.label} className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <span className="h-2 w-2 rounded-full bg-pine-500" />
                    <span className="text-sm text-pine-900/70">{signal.label}</span>
                  </div>
                  <span className="text-sm font-bold text-ink">{signal.weight}%</span>
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-2xl bg-canvas px-4 py-3 text-xs leading-relaxed text-pine-900/50">
              Scores are relative to the selected season. A high score means “strong fit for these
              inputs”, not a promise of yield.
            </div>
          </div>
        </div>
      </section>

      {/* Disclaimer ---------------------------------------------------------- */}
      <section id="disclaimer" className="container-page py-12">
        <div className="flex flex-col gap-4 rounded-2xl border border-harvest-600/10 bg-harvest-50/70 p-5 sm:flex-row sm:items-center">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-harvest-100 text-harvest-700">
            <ShieldAlert className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-harvest-900">A planning aid, not an agronomic prescription</p>
            <p className="mt-1 text-xs leading-relaxed text-harvest-900/70">
              Estimates are indicative. Soil tests, local variety trials and advice from your KVK or
              agriculture officer should always come first. Pesticide use must follow the current label and local rules.
            </p>
          </div>
        </div>
      </section>

      {/* CTA ----------------------------------------------------------------- */}
      <section className="container-page pb-20">
        <div className="relative overflow-hidden rounded-[32px] bg-pine-900 px-6 py-14 text-center sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute inset-0 bg-grid bg-[size:44px_44px] opacity-20" aria-hidden="true" />
          <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-lime-300/10 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-24 -right-10 h-64 w-64 rounded-full bg-pine-400/30 blur-3xl" aria-hidden="true" />

          <div className="relative mx-auto max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs font-semibold text-pine-100">
              <Zap className="h-3.5 w-3.5 text-lime-300" />
              Takes about a minute
            </span>
            <h2 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Plan your next season with the numbers in view.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-pine-100/70 sm:text-base">
              Add your soil and climate once. Compare five crops, then carry the best one into a
              full irrigation, nutrition and profit plan.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Button to="/recommend" variant="light" size="lg" className="group">
                Get my crop shortlist
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
              <Button to="/crops" variant="outlineLight" size="lg">
                Browse crops first
              </Button>
            </div>
            <p className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] text-pine-200/50">
              <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> 17 states</span>
              <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" /> 3 seasons</span>
              <span className="inline-flex items-center gap-1.5"><TrendingUp className="h-3.5 w-3.5" /> Profit scenarios</span>
            </p>
          </div>
        </div>
      </section>
    </>
  )
}
