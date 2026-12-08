import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  BarChart3,
  CalendarDays,
  Check,
  ChevronRight,
  CloudSun,
  Database,
  Droplets,
  FlaskConical,
  Gauge,
  IndianRupee,
  Leaf,
  MapPin,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sprout,
  TrendingUp,
  Zap,
} from 'lucide-react'
import { Badge, Button, CropIcon, ScoreRing, SectionHeading, Stat } from '../components/UI'
import { CROPS, STATES, seasonMeta } from '../data/crops'
import { buildRecommendationView } from '../data/mlCrops'
import { api } from '../lib/api'

const DEMO_INPUTS = {
  n: 95,
  p: 48,
  k: 45,
  temperature: 30,
  humidity: 84,
  ph: 6.5,
  rainfall: 220,
  top_k: 3,
}

const FEATURES = [
  {
    icon: Sprout,
    title: 'Crop ranking',
    text: 'A Random Forest classifier ranks 22 crop classes from seven soil and climate values, with live SHAP contributions.',
  },
  {
    icon: TrendingUp,
    title: 'Yield scenarios',
    text: 'An XGBoost regressor estimates tonnes per hectare with a chronological 2019 holdout and an empirical interval.',
  },
  {
    icon: FlaskConical,
    title: 'Fertilizer classes',
    text: 'A seven-class model ranks nutrient sources from soil, crop stage, weather and rotation context.',
  },
  {
    icon: Droplets,
    title: 'Irrigation need',
    text: 'A three-class model reads soil moisture, weather, crop stage and water source to flag Low, Medium or High need.',
  },
  {
    icon: ShieldCheck,
    title: 'Limitations in view',
    text: 'Every model page shows its measured metrics, data provenance and the decisions it cannot make.',
  },
  {
    icon: IndianRupee,
    title: 'Field-guide economics',
    text: 'Reference water, nutrition and profit planning is clearly separated from the trained model outputs.',
  },
]

const STEPS = [
  {
    number: '01',
    icon: Gauge,
    title: 'Describe the field',
    text: 'Add soil test values, local climate and season. The crop model needs seven numeric features; the other models use categorical context too.',
  },
  {
    number: '02',
    icon: Sparkles,
    title: 'Call the trained model',
    text: 'FastAPI loads the persisted pipeline once. Inference returns real class probabilities or a regression estimate — no rule-based score.',
  },
  {
    number: '03',
    icon: Leaf,
    title: 'Read the evidence',
    text: 'See SHAP contributions where available, the model version, the measured holdout metrics and the dataset limitations before you decide.',
  },
]

const MODEL_SUITE = [
  {
    key: 'crop',
    to: '/recommend',
    icon: Sprout,
    name: 'Crop recommendation',
    algorithm: 'Random Forest',
    output: '22 class probabilities + SHAP',
    metric: (metrics) =>
      metrics?.crop?.test?.macro_f1 != null
        ? `Macro-F1 ${metrics.crop.test.macro_f1.toFixed(3)} · ${(metrics.crop.test.accuracy * 100).toFixed(1)}% accuracy`
        : 'View measured metrics',
  },
  {
    key: 'yield',
    to: '/yield',
    icon: TrendingUp,
    name: 'Yield prediction',
    algorithm: 'XGBoost',
    output: 't/ha with empirical interval',
    metric: (metrics) =>
      metrics?.yield?.test?.r2 != null
        ? `R² ${metrics.yield.test.r2.toFixed(3)} · MAE ${metrics.yield.test.mae.toFixed(2)}`
        : 'View measured metrics',
  },
  {
    key: 'fertilizer',
    to: '/fertilizer',
    icon: FlaskConical,
    name: 'Fertilizer recommendation',
    algorithm: 'Random Forest',
    output: '7 fertilizer-class probabilities',
    metric: (metrics) =>
      metrics?.fertilizer?.test?.macro_f1 != null
        ? `Macro-F1 ${metrics.fertilizer.test.macro_f1.toFixed(3)} · ${(metrics.fertilizer.test.accuracy * 100).toFixed(1)}% accuracy`
        : 'View measured metrics',
  },
  {
    key: 'irrigation',
    to: '/irrigation',
    icon: Droplets,
    name: 'Irrigation prediction',
    algorithm: 'Random Forest',
    output: 'Low / Medium / High probabilities',
    metric: (metrics) =>
      metrics?.irrigation?.test?.macro_f1 != null
        ? `Macro-F1 ${metrics.irrigation.test.macro_f1.toFixed(3)} · ${(metrics.irrigation.test.accuracy * 100).toFixed(1)}% accuracy`
        : 'View measured metrics',
  },
]

function ShapPreview({ contributions }) {
  if (!contributions?.length) return null
  const top = contributions.slice(0, 3)
  const max = Math.max(...top.map((item) => Math.abs(item.contribution)), 0.0001)
  return (
    <div className="space-y-2.5">
      {top.map((item) => (
        <div key={item.feature}>
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="truncate font-semibold text-pine-900/55">{item.display_name}</span>
            <span className={`shrink-0 font-bold tabular-nums ${item.contribution >= 0 ? 'text-pine-700' : 'text-harvest-700'}`}>
              {item.contribution >= 0 ? '+' : ''}
              {item.contribution.toFixed(3)}
            </span>
          </div>
          <div className="mt-1 flex h-1.5 overflow-hidden rounded-full bg-pine-100">
            <div
              className={`h-full rounded-full ${item.contribution >= 0 ? 'bg-pine-600' : 'bg-harvest-500'}`}
              style={{ width: `${(Math.abs(item.contribution) / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

function LiveSample() {
  const [state, setState] = useState({ loading: true, error: '', payload: null })

  const load = () => {
    setState({ loading: true, error: '', payload: null })
    api
      .recommendCrops(DEMO_INPUTS)
      .then((payload) => setState({ loading: false, error: '', payload }))
      .catch((error) =>
        setState({
          loading: false,
          error: error.message || 'The AgriNova API is unavailable.',
          payload: null,
        }),
      )
  }

  useEffect(() => {
    load()
  }, [])

  const payload = state.payload
  const top = payload ? buildRecommendationView(payload.recommendations[0]) : null

  return (
    <div className="relative mx-auto w-full max-w-md animate-fade-up lg:mx-0 lg:ml-auto">
      <div className="relative overflow-hidden rounded-[28px] border border-pine-900/10 bg-white p-5 shadow-lift sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-pine-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-pine-700">
            {state.loading ? (
              <RefreshCw className="h-3 w-3 animate-spin" />
            ) : (
              <span className={`h-1.5 w-1.5 rounded-full ${payload ? 'bg-pine-500' : 'bg-harvest-500'}`} />
            )}
            {state.loading ? 'Calling the API' : payload ? 'Live sample call' : 'API offline'}
          </span>
          <span className="text-[11px] font-medium text-pine-900/40">Kharif · West Bengal</span>
        </div>

        {state.loading ? (
          <div className="mt-6 animate-pulse space-y-3">
            <div className="h-20 rounded-2xl bg-pine-50" />
            <div className="h-28 rounded-2xl bg-pine-50" />
            <div className="h-16 rounded-2xl bg-pine-50" />
          </div>
        ) : null}

        {!state.loading && state.error ? (
          <div className="mt-8">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-harvest-50 text-harvest-700">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <h3 className="mt-4 font-display text-xl font-extrabold text-ink">The model service is offline</h3>
            <p className="mt-2 text-sm leading-relaxed text-pine-900/55">{state.error}</p>
            <p className="mt-3 rounded-xl bg-canvas px-3 py-2 font-mono text-[11px] text-pine-900/55">
              npm run api
            </p>
            <Button onClick={load} size="sm" variant="secondary" className="mt-4">
              Retry the model call
            </Button>
            <Link to="/models" className="mt-4 flex items-center gap-1 text-xs font-bold text-pine-700 hover:text-pine-900">
              Open model documentation <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : null}

        {top ? (
          <>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <CropIcon crop={top} size="lg" />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-pine-600">
                  Top model class
                </p>
                <h3 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-ink">
                  {top.name}
                </h3>
                <p className="text-sm text-pine-900/50">{top.localName}</p>
              </div>
              <div className="ml-auto shrink-0">
                <ScoreRing score={Number((top.probability * 100).toFixed(1))} size={88} label="prob." />
              </div>
            </div>

            <div className="mt-5 rounded-2xl bg-canvas p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-pine-900/40">
                  Live SHAP contributions
                </p>
                <span className="text-[10px] font-semibold text-pine-900/30">probability units</span>
              </div>
              <div className="mt-3">
                <ShapPreview contributions={top.shap_contributions} />
              </div>
            </div>

            <div className="mt-4 space-y-1.5">
              {payload.recommendations.slice(1).map((item) => {
                const view = buildRecommendationView(item)
                return (
                  <div key={item.crop_id} className="flex items-center gap-2 text-xs">
                    <span className="w-4 text-right font-bold text-pine-900/25">{item.rank}</span>
                    <span className="flex-1 truncate font-semibold text-pine-900/60">{view.name}</span>
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-pine-100">
                      <div className="h-full rounded-full bg-pine-400" style={{ width: `${Math.max(2, item.probability * 100)}%` }} />
                    </div>
                    <span className="w-11 text-right font-bold tabular-nums text-pine-900/45">
                      {(item.probability * 100).toFixed(1)}%
                    </span>
                  </div>
                )
              })}
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-pine-900 px-4 py-2.5 text-white">
              <p className="text-[10px] leading-tight text-pine-100/60">
                <span className="font-bold text-lime-300">{payload.model.algorithm.replaceAll('_', ' ')}</span>
                {' · '}{payload.model.version}
              </p>
              <Link to="/recommend" className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-lime-300 hover:text-lime-200">
                Run yours <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            <p className="mt-3 text-[10px] leading-relaxed text-pine-900/35">
              Sample input vector, not your farm: N 95, P 48, K 45, 30°C, 84% humidity, pH 6.5,
              220 mm rainfall. Probabilities are spread across all 22 classes.
            </p>
          </>
        ) : null}
      </div>

      <div className="absolute -bottom-4 left-6 right-6 -z-10 h-8 rounded-full bg-pine-950/10 blur-2xl" aria-hidden="true" />
    </div>
  )
}

export default function Home() {
  const [metrics, setMetrics] = useState(null)

  useEffect(() => {
    let active = true
    api
      .modelMetrics()
      .then((payload) => active && setMetrics(payload.models))
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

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
              4 trained models · 22 crop classes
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
              AgriNova runs four trained machine-learning models on your field context. Crop
              ranking, yield scenarios, fertilizer classes and irrigation need come from persisted
              Python pipelines — with SHAP evidence where it applies and measured holdout metrics.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button to="/recommend" size="lg" className="group w-full sm:w-auto">
                Analyse my farm
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
              <Button to="/models" size="lg" variant="secondary" className="w-full sm:w-auto">
                See model performance
              </Button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-medium text-pine-900/50">
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck className="h-4 w-4 text-pine-600" /> No sign-up
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck className="h-4 w-4 text-pine-600" /> Real model outputs
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck className="h-4 w-4 text-pine-600" /> CPU-only inference
              </span>
            </div>
          </div>

          <LiveSample />
        </div>

        <div className="container-page relative pb-10">
          <div className="grid grid-cols-2 gap-6 rounded-3xl border border-pine-900/10 bg-white/80 px-6 py-6 shadow-sm backdrop-blur sm:grid-cols-4 sm:px-8">
            <Stat value="4" label="Trained models" detail="Crop, yield, fertilizer, irrigation" />
            <Stat value="22" label="Crop classes" detail="From the crop classifier" />
            <Stat value="12" label="Evaluation plots" detail="From the persisted training run" />
            <Stat value="CPU" label="Inference target" detail="No GPU or cloud dependency" />
          </div>
        </div>
      </section>

      {/* Features ------------------------------------------------------------ */}
      <section id="features" className="container-page py-20 sm:py-24">
        <SectionHeading
          eyebrow="What you get"
          title="Four models, one field workflow"
          description="Most demos stop at a classifier. AgriNova carries the same field context through crop choice, yield scenario, nutrition and irrigation — and publishes the evidence behind each output."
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

      {/* Model suite --------------------------------------------------------- */}
      <section id="model-suite" className="container-page pb-20 sm:pb-24">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            eyebrow="Model suite"
            title="Each model has its own job"
            description="Algorithms were compared on a validation split, selected there, and evaluated once on a holdout set. The metric shown here is read from the generated model index."
            align="left"
          />
          <Button to="/models" variant="secondary" className="shrink-0">
            <BarChart3 className="h-4 w-4" /> Metrics and plots
          </Button>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {MODEL_SUITE.map((model) => (
            <Link
              key={model.key}
              to={model.to}
              className="group card flex items-start gap-4 p-5 transition duration-300 hover:-translate-y-0.5 hover:border-pine-400/50"
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-pine-50 text-pine-700 transition group-hover:bg-pine-800 group-hover:text-lime-300">
                <model.icon className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-lg font-extrabold tracking-tight text-ink">{model.name}</h3>
                  <Badge tone="pine" className="!px-2 !py-0.5 !text-[10px]">{model.algorithm}</Badge>
                </div>
                <p className="mt-1 text-xs text-pine-900/50">{model.output}</p>
                <p className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-bold text-pine-700">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {model.metric(metrics)}
                </p>
              </div>
              <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-pine-900/25 transition group-hover:translate-x-0.5 group-hover:text-pine-600" />
            </Link>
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
              title="From field context to model evidence"
              description="AgriNova is deliberately narrow about what the ML does: it predicts. The field guide and economics remain advisory content, clearly separated."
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
            title={`${CROPS.length} crop field guides, mapped to the model classes`}
            description="Each guide carries a nutrient reference band, climate window, water demand, pest playbook and economics. The ML ranking uses only the seven crop-model features."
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
              title="Measured, not asserted"
              description="The project publishes its splits, candidate comparisons, holds out a test set, and reports limitations instead of hiding them behind a single accuracy claim."
              align="left"
            />
            <ul className="mt-8 space-y-3">
              {[
                'Hyperparameters are tuned on the training partition only.',
                'The validation partition selects the algorithm; test is evaluated once.',
                'Crop uses per-request SHAP; every model publishes global importance plots.',
                'Synthetic or state-aggregated datasets are labelled as such in the UI.',
                'No model retrains during inference, and no score is hardcoded in React.',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-pine-900/70">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-pine-700 text-lime-300">
                    <Check className="h-3 w-3" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-2">
              <Button to="/models" variant="secondary">
                Open model performance
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button to="/crops" variant="ghost">
                Browse field guides
              </Button>
            </div>
          </div>

          <div className="card p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-pine-600">Pipeline anatomy</p>
                <h3 className="mt-1 font-display text-xl font-extrabold text-ink">From CSV to a served prediction</h3>
              </div>
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-pine-900 text-lime-300">
                <Database className="h-5 w-5" />
              </span>
            </div>

            <ol className="mt-6 space-y-3">
              {[
                ['Dataset + SHA-256', 'Public source, licence and hash recorded per model.'],
                ['Preprocessing', 'Cleaning rules and feature engineering are versioned in Python.'],
                ['Train / validation / test', 'Chronological for yield; stratified for the classifiers.'],
                ['Artifact + metrics JSON', 'Joblib pipelines and generated metrics, never UI constants.'],
                ['FastAPI inference', 'Models load once at startup and return probabilities or estimates.'],
              ].map(([title, text], index) => (
                <li key={title} className="flex gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-pine-100 font-display text-[11px] font-extrabold text-pine-700">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-ink">{title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-pine-900/50">{text}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-6 rounded-2xl bg-canvas px-4 py-3 text-xs leading-relaxed text-pine-900/50">
              The UI displays only values returned by the API or read from generated artifacts. A
              high probability is model confidence, not a guarantee of profit.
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
            <p className="text-sm font-bold text-harvest-900">A model output is not an agronomic prescription</p>
            <p className="mt-1 text-xs leading-relaxed text-harvest-900/70">
              Two datasets in this project appear synthetic, and the yield dataset is
              state-aggregated. Confirm with a soil test, local variety trials and your KVK or
              agriculture officer. Pesticide use must follow the current label and local rules.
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
              Put four trained models behind your next season.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-pine-100/70 sm:text-base">
              Start with the seven-value crop classifier, then carry the same field context into
              yield, fertilizer and irrigation decisions.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Button to="/recommend" variant="light" size="lg" className="group">
                Get my crop shortlist
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
              <Button to="/models" variant="outlineLight" size="lg">
                Review the evidence
              </Button>
            </div>
            <p className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] text-pine-200/50">
              <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> {STATES.length} field-guide states</span>
              <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" /> 3 field-guide seasons</span>
              <span className="inline-flex items-center gap-1.5"><CloudSun className="h-3.5 w-3.5" /> 7 soil & climate features for crop ranking</span>
            </p>
          </div>
        </div>
      </section>
    </>
  )
}
