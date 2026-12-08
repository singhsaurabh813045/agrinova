import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  Droplets,
  Search,
  SlidersHorizontal,
  Sparkles,
  Sprout,
  X,
} from 'lucide-react'
import { Badge, Button, CropIcon } from '../components/UI'
import { CROPS, SEASONS, seasonMeta } from '../data/crops'

const FILTERS = [{ id: 'all', name: 'All seasons' }, ...SEASONS.map((season) => ({ id: season.id, name: season.name }))]

export default function CropLibrary() {
  const [query, setQuery] = useState('')
  const [season, setSeason] = useState('all')

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return CROPS.filter((crop) => {
      const matchesSeason = season === 'all' || crop.seasons.includes(season)
      const matchesQuery =
        !needle ||
        crop.name.toLowerCase().includes(needle) ||
        crop.localName.toLowerCase().includes(needle) ||
        crop.family.includes(needle)
      return matchesSeason && matchesQuery
    }).sort((a, b) => a.name.localeCompare(b.name))
  }, [query, season])

  return (
    <div className="relative overflow-hidden bg-hero-glow">
      <div
        className="pointer-events-none absolute inset-0 bg-grid bg-[size:56px_56px] opacity-50 [mask-image:linear-gradient(to_bottom,black,transparent_55%)]"
        aria-hidden="true"
      />
      <div className="container-page relative py-12 sm:py-16">
        <div className="max-w-3xl">
          <Badge tone="pine">
            <Sprout className="h-3.5 w-3.5" />
            Crop library · {CROPS.length} profiles
          </Badge>
          <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
            Know the crop before you sow it.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-pine-900/60">
            Explore nutrient bands, climate windows, water demand, pest playbooks and reference
            economics for every crop in AgriNova. Open any profile, or run your farm analysis for a
            personalised ranking.
          </p>
        </div>

        <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-pine-900/10 bg-white/80 p-3 shadow-card backdrop-blur sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-pine-500" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="input border-0 bg-transparent pl-9 shadow-none focus:ring-0"
              placeholder="Search rice, chana, millet, legume…"
              aria-label="Search crops"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-lg text-pine-900/30 hover:bg-pine-50 hover:text-pine-800"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <SlidersHorizontal className="ml-1 hidden h-3.5 w-3.5 shrink-0 text-pine-500 sm:block" />
            {FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => setSeason(filter.id)}
                className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  season === filter.id
                    ? 'bg-pine-800 text-white'
                    : 'text-pine-900/50 hover:bg-pine-50 hover:text-pine-900'
                }`}
                aria-pressed={season === filter.id}
              >
                {filter.name}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between text-xs text-pine-900/40">
          <p>
            Showing <span className="font-bold text-pine-800">{filtered.length}</span> of {CROPS.length} crops
          </p>
          <p className="hidden items-center gap-1.5 sm:flex">
            <Sparkles className="h-3.5 w-3.5 text-pine-500" />
            Every profile maps to a field guide — the ML ranking uses model classes
          </p>
        </div>

        {filtered.length ? (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((crop) => (
              <Link
                key={crop.id}
                to={`/advisory/${crop.id}`}
                className="group flex flex-col rounded-3xl border border-pine-900/10 bg-white p-5 shadow-card transition duration-300 hover:-translate-y-1 hover:border-pine-400/50 hover:shadow-lift"
              >
                <div className="flex items-start justify-between">
                  <CropIcon crop={crop} size="md" />
                  <span className="grid h-8 w-8 place-items-center rounded-full border border-pine-900/10 text-pine-900/30 transition group-hover:border-pine-600 group-hover:bg-pine-700 group-hover:text-white">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
                <h2 className="mt-4 font-display text-lg font-extrabold tracking-tight text-ink">{crop.name}</h2>
                <p className="text-xs text-pine-900/40">{crop.localName}</p>
                <p className="mt-2 line-clamp-3 flex-1 text-xs leading-relaxed text-pine-900/50">
                  {crop.summary}
                </p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {crop.seasons.map((seasonId) => (
                    <Badge key={seasonId}>{seasonMeta(seasonId).name}</Badge>
                  ))}
                  <Badge tone="harvest">{crop.waterLabel} water</Badge>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-pine-900/10 pt-3 text-[10px] font-medium text-pine-900/40">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="h-3 w-3" /> {crop.durationLabel}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Droplets className="h-3 w-3" /> {crop.waterLabel} demand
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded-3xl border border-dashed border-pine-300 bg-white/60 p-12 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-pine-50 text-pine-600">
              <Search className="h-5 w-5" />
            </span>
            <h2 className="mt-4 font-display text-lg font-bold text-ink">No crop matches that search</h2>
            <p className="mt-1 text-sm text-pine-900/50">Try “rice”, “pulse” or clear the season filter.</p>
            <button
              type="button"
              onClick={() => { setQuery(''); setSeason('all') }}
              className="mt-4 text-sm font-bold text-pine-700 underline underline-offset-4 hover:text-pine-900"
            >
              Reset filters
            </button>
          </div>
        )}

        <div className="mt-12 flex flex-col items-start justify-between gap-5 rounded-3xl bg-pine-900 p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-pine-200/60">Skip the browsing</p>
            <h2 className="mt-1 font-display text-xl font-extrabold tracking-tight">
              Let your soil and season pick the shortlist.
            </h2>
            <p className="mt-1 text-sm text-pine-100/60">
              Five ranked crops, with reasons, water needs and profit math.
            </p>
          </div>
          <Button to="/recommend" variant="light" className="shrink-0">
            Analyse my farm <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
