import { playerKey } from './state.ts'

// medal artwork follows game ids 1–5, 7–18 and 21 in the supplied game files.
export const medalGames = [
  'mahjongg', 'jumping', 'tower', 'huhu_river', 'yeknom_river', 'invaders_coco',
  'crystal_caves', 'huhu_cactussearch', 'huhu_hoverrace', 'huhu_cogcalamity', 'huhu_sheepshelter', 'yek_fishing',
  'yek_temple_puz', 'yek_gemswap', 'yek_coconut', 'volcano_lavatube', 'huhu_gemswap', 'yek_marble',
]

const session = new Map<string, number>()

export function medalTier(id: string) {
  const key = playerKey('cocolani.medal.' + id)
  if (session.has(key)) return session.get(key)!
  try {
    const tier = Number(localStorage.getItem(key))
    if ([1, 2, 3].includes(tier)) return tier
  } catch { /* storage unavailable */ }
  return 0
}

export function awardWin(id: string) {
  if (!medalGames.includes(id)) return 0
  const tier = medalTier(id) + 1
  if (tier > 3) return 0
  const key = playerKey('cocolani.medal.' + id)
  try {
    localStorage.setItem(key, String(tier))
  } catch {
    session.set(key, tier)
  }
  return tier
}
