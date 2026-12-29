import type { Game } from './game.ts'
import { currentStory } from './landing.ts'
import { groups } from './listings.ts'

// Every story has its own picture, named after its title.
export const pictureName = (title: string) =>
  title.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function pictureKey(g: Game) {
  const story = currentStory(g)
  if (!story) return
  // These titles carry the name of an investment or a share, so one picture serves each kind.
  if (story.title.startsWith('A buyer for the ')) {
    const wanted = g.players.flatMap((p) => p.assets).find((a) => a.name === g.bid?.target)
    return !wanted || wanted.kind === 'Business' ? 'buyer-business' : wanted.special === 'land' ? 'buyer-land'
      : groups.multi(wanted) || groups.apartments(wanted) ? 'buyer-flats' : 'buyer-home'
  }
  if (story.title.endsWith(' got here first')) return 'taken'
  return / (splits in two|combines shares)$/.test(story.title) ? 'split' : pictureName(story.title)
}
