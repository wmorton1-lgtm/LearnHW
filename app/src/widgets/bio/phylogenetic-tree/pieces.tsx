import { isSpecies, SPECIES, type Piece, type Trait } from './model'

const MARKS: Record<Trait, string> = {
  Backbone: 'B',
  'Four limbs': '4',
  Amnion: 'A',
  Hair: 'H',
  Feathers: 'F',
}

export function TraitMark({ trait }: { trait: Trait }) {
  return <span className="phy-mark" data-mark={MARKS[trait]} aria-hidden="true" />
}

export function PieceLabel({ piece }: { piece: Piece }) {
  if (!isSpecies(piece)) {
    return <><TraitMark trait={piece} /><span className="phy-name">{piece}</span></>
  }
  const index = SPECIES.indexOf(piece)
  return (
    <>
      <span className="phy-animal" aria-hidden="true"
        style={{ backgroundPosition: `${index % 3 * 50}% ${index < 3 ? 0 : 100}%` }} />
      <span className="phy-name">{piece}</span>
    </>
  )
}

const paths = {
  check: 'M4 12l5 5L20 6',
  undo: 'M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2',
  reset: 'M3 4v6h6M3 10a9 9 0 1 1 2 8',
  flip: 'M7 20V4L3 8m4-4 4 4m6-4v16l4-4m-4 4-4-4',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3v.2',
  plus: 'M12 4v16M4 12h16',
}

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}
