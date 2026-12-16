export const SPECIES = ['Duck', 'Frog', 'Mouse', 'Pigeon', 'Rabbit', 'Trout'] as const
export const TRAITS = ['Backbone', 'Four limbs', 'Amnion', 'Hair', 'Feathers'] as const

export type Species = typeof SPECIES[number]
export type Trait = typeof TRAITS[number]
export type Piece = Species | Trait

// In this exercise each trait originates once, with no subsequent losses.
export const EVIDENCE: Record<Trait, readonly Species[]> = {
  Backbone: SPECIES,
  'Four limbs': ['Duck', 'Frog', 'Mouse', 'Pigeon', 'Rabbit'],
  Amnion: ['Duck', 'Mouse', 'Pigeon', 'Rabbit'],
  Hair: ['Mouse', 'Rabbit'],
  Feathers: ['Duck', 'Pigeon'],
}

export function isSpecies(piece: Piece): piece is Species {
  return !Object.hasOwn(EVIDENCE, piece)
}

// Traits live on the incoming branch, including the stem before the first split.
// A tip's ID is its species. Internal IDs survive flips and are never tip positions.
export type Branch = { traits: Trait[] } & (
  | { id: Species; children?: never }
  | { id: string; children: [Branch, Branch] }
)
export type Tree = Branch | null

export function branches(tree: Tree): Branch[] {
  if (!tree) return []
  return tree.children ? [tree, ...tree.children.flatMap(branches)] : [tree]
}

export function descendants(branch: Branch): Species[] {
  return branch.children ? branch.children.flatMap(descendants) : [branch.id]
}

export function branchOf(tree: Tree, piece: Piece) {
  return branches(tree).find(branch => isSpecies(piece) ? branch.id === piece : branch.traits.includes(piece))
}

function replace(branch: Branch, id: string, replacement: Branch): Branch {
  if (branch.id === id) return replacement
  if (!branch.children) return branch
  const [a, b] = branch.children
  return { ...branch, children: [replace(a, id, replacement), replace(b, id, replacement)] }
}

export function flip(tree: Tree, id: string): Tree {
  const fork = branches(tree).find(branch => branch.id === id)
  if (!tree || !fork?.children) return tree
  const [a, b] = fork.children
  return replace(tree, id, { ...fork, children: [b, a] })
}

function parentOf(tree: Tree, species: Species) {
  return branches(tree).find(branch => branch.children?.some(child => child.id === species))
}

export function remove(tree: Tree, piece: Piece): Tree {
  const source = branchOf(tree, piece)
  if (!tree || !source) return tree
  if (!isSpecies(piece)) {
    return replace(tree, source.id, { ...source, traits: source.traits.filter(trait => trait !== piece) })
  }

  const parent = parentOf(tree, piece)
  if (!parent?.children) return null
  // Suppressing a split joins the two remaining branch segments and their marks.
  const [a, b] = parent.children
  const sibling = a.id === piece ? b : a
  return replace(tree, parent.id, { ...sibling, traits: [...parent.traits, ...sibling.traits] })
}

export function canPlace(tree: Tree, piece: Piece, target: Branch) {
  if (!isSpecies(piece)) return !target.traits.includes(piece)
  // Moving to the same split or its other child would only reorder the tips.
  const parent = parentOf(tree, piece)
  return target.id !== piece && parent !== target && !parent?.children?.includes(target)
}

export function place(tree: Tree, piece: Piece, targetId?: string): Tree {
  if (!tree) return isSpecies(piece) ? { id: piece, traits: [] } : null
  const nodes = branches(tree)
  const target = nodes.find(branch => branch.id === targetId)
  if (!target || !canPlace(tree, piece, target)) return tree

  // Find the target again after pruning. It may be an ancestor of the old tip.
  const pruned = remove(tree, piece)
  const destination = branches(pruned).find(branch => branch.id === targetId)
  if (!pruned || !destination) return tree
  if (!isSpecies(piece)) {
    return replace(pruned, destination.id, { ...destination, traits: [...destination.traits, piece] })
  }

  const tip = branchOf(tree, piece) ?? { id: piece, traits: [] }
  let number = 1
  while (nodes.some(node => node.id === `fork-${number}`)) number++
  // Split after the branch's marks so both sides inherit existing traits.
  return replace(pruned, destination.id, {
    id: `fork-${number}`,
    traits: destination.traits,
    children: [{ ...destination, traits: [] }, tip],
  })
}

export interface Feedback {
  kind: 'incomplete' | 'group' | 'placement' | 'correct'
  message: string
  trait?: Trait
  species?: Species
}

export function checkTree(tree: Tree): Feedback {
  const missing = SPECIES.length - (tree ? descendants(tree).length : 0)
  if (missing) {
    return { kind: 'incomplete', message: `Add ${missing === 1 ? 'the last species' : `${missing} more species`} to check the groups.` }
  }

  const groups = branches(tree).map(branch => ({ branch, tips: descendants(branch) }))
  // In a preorder traversal the last group containing all carriers is their
  // smallest common clade. Extra tips there make a single origin impossible.
  for (const trait of [...TRAITS].reverse()) {
    const carriers = EVIDENCE[trait]
    const common = groups.filter(({ tips }) => carriers.every(species => tips.includes(species))).at(-1)!
    const extra = SPECIES.find(species => common.tips.includes(species) && !carriers.includes(species))
    if (extra) {
      return {
        kind: 'group', trait, species: extra,
        message: `One branch needs to reach all species with “${trait}”. Right now it would also reach the ${extra.toLowerCase()}. Try moving a species.`,
      }
    }
  }

  for (const trait of TRAITS) {
    const placement = groups.find(({ branch }) => branch.traits.includes(trait))
    if (!placement) continue
    const species = SPECIES.find(tip => EVIDENCE[trait].includes(tip) !== placement.tips.includes(tip))
    if (species) {
      const present = EVIDENCE[trait].includes(species)
      return {
        kind: 'placement', trait, species,
        message: `“${trait}” ${present ? 'misses' : 'reaches'} the ${species.toLowerCase()} on your tree. The table shows this trait is ${present ? 'present' : 'absent'}. Try another branch.`,
      }
    }
  }
  const unplaced = TRAITS.filter(trait => !branchOf(tree, trait))
  if (unplaced.length) {
    return {
      kind: 'incomplete', trait: unplaced[0],
      message: `Your groups match the table. ${unplaced.length === 1 ? `Place “${unplaced[0]}” to finish.` : `Place the remaining ${unplaced.length} traits on branches.`}`,
    }
  }
  return { kind: 'correct', message: 'Every group and trait matches the table. Flip a branch point and check again.' }
}
