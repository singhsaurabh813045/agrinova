import { CROP_MAP } from './crops'

/**
 * The ML dataset uses a few labels that differ from the crop-library ids.
 * Keep the mapping in one place so results and advisory links stay aligned.
 */
export const ML_PROFILE_ALIASES = {
  mungbean: 'moong',
}

export function profileIdForLabel(label) {
  return ML_PROFILE_ALIASES[label] || label
}

export function profileForLabel(label) {
  return CROP_MAP[profileIdForLabel(label)] || null
}

export function buildRecommendationView(recommendation) {
  const profile = profileForLabel(recommendation.crop_id)
  return {
    ...recommendation,
    id: recommendation.crop_id,
    profileId: profile?.id || null,
    name: profile?.name || recommendation.crop,
    localName: profile?.localName || recommendation.local_name,
    icon: profile?.icon || recommendation.icon,
    profile,
  }
}
