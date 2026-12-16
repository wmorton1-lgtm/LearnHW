import { describe, expect, it } from 'vitest'
import {
  EVIDENCE, SPECIES, TRAITS, branchOf, branches, checkTree, descendants, flip, place, remove,
  type Branch, type Species, type Tree,
} from './model'

function buildGroups() {
  let tree = place(null, 'Trout')
  tree = place(tree, 'Frog', 'Trout')
  tree = place(tree, 'Mouse', 'Frog')
  tree = place(tree, 'Duck', 'Mouse')
  tree = place(tree, 'Rabbit', 'Mouse')
  return place(tree, 'Pigeon', 'Duck')!
}

function group(tree: Tree, ...species: Species[]) {
  return branches(tree).find(branch => {
    const tips = descendants(branch)
    return tips.length === species.length && species.every(tip => tips.includes(tip))
  })!
}

function solvedTree() {
  let tree = buildGroups()
  for (const trait of TRAITS) tree = place(tree, trait, group(tree, ...EVIDENCE[trait]).id)!
  return tree
}

function relationships(tree: Branch) {
  return branches(tree).map(branch => ({
    id: branch.id,
    tips: descendants(branch).sort(),
    traits: branch.traits,
  })).sort((a, b) => a.id.localeCompare(b.id))
}

describe('Building and revising a cladogram', () => {
  it('lets the first species start the tree and splits a whole group at the stem', () => {
    expect(place(null, 'Hair')).toBeNull()
    let tree = place(null, 'Mouse')!
    tree = place(tree, 'Rabbit', tree.id)!
    const expanded = place(tree, 'Frog', tree.id)!
    expect(expanded.children?.[0]).toEqual(tree)
    expect(descendants(expanded)).toEqual(['Mouse', 'Rabbit', 'Frog'])
    expect(descendants(tree)).toEqual(['Mouse', 'Rabbit'])
  })

  it('inherits marks through a split and can move one of several marks independently', () => {
    let tree = place(null, 'Duck')!
    tree = place(tree, 'Feathers', tree.id)!
    tree = place(tree, 'Hair', tree.id)!
    tree = place(tree, 'Pigeon', tree.id)!
    const moved = place(tree, 'Hair', 'Pigeon')!
    expect(tree.traits).toEqual(['Feathers', 'Hair'])
    expect(moved.traits).toEqual(['Feathers'])
    expect(branchOf(moved, 'Hair')?.id).toBe('Pigeon')
    expect(branchOf(remove(moved, 'Hair'), 'Hair')).toBeUndefined()
  })

  it('moves a tip to an ancestor, carrying its own traits and joining the remaining segments', () => {
    const tree = place(solvedTree(), 'Amnion', 'Rabbit')!
    const moved = place(tree, 'Rabbit', tree.id)!
    expect(moved.children?.[1].id).toBe('Rabbit')
    expect(branchOf(moved, 'Amnion')?.id).toBe('Rabbit')
    expect(branchOf(moved, 'Hair')?.id).toBe('Mouse')
    expect(branchOf(moved, 'Backbone')).toBe(moved)
    expect(descendants(moved).sort()).toEqual(SPECIES)
    expect(branches(moved).flatMap(branch => branch.traits).sort()).toEqual([...TRAITS].sort())
    expect(checkTree(place(moved, 'Rabbit', 'Mouse')).kind).toBe('placement')
  })

  it('ignores invalid moves without losing a tip or trait', () => {
    const tree = solvedTree()
    for (const id of ['Mouse', 'Rabbit', 'bad-id', group(tree, 'Mouse', 'Rabbit').id]) {
      expect(place(tree, 'Rabbit', id)).toBe(tree)
    }
    expect(place(tree, 'Hair', 'bad-id')).toBe(tree)
    expect(flip(tree, 'Rabbit')).toBe(tree)
    expect(remove(place(null, 'Trout'), 'Trout')).toBeNull()
  })
})

describe('Checking the evidence', () => {
  it('distinguishes unfinished groups, incompatible groupings and a misplaced mark', () => {
    expect(checkTree(null).kind).toBe('incomplete')
    expect(checkTree(buildGroups()).kind).toBe('incomplete')
    const wrongGroup = place(buildGroups(), 'Frog', 'Duck')!
    const feedback = checkTree(wrongGroup)
    expect(feedback).toMatchObject({ kind: 'group', trait: 'Feathers', species: 'Frog' })
    expect(checkTree(flip(wrongGroup, wrongGroup.id))).toEqual(feedback)
    const tree = solvedTree()
    expect(checkTree(place(tree, 'Hair', tree.id))).toMatchObject({ kind: 'placement', trait: 'Hair', species: 'Duck' })
    expect(checkTree(place(tree, 'Hair', 'Mouse'))).toMatchObject({ kind: 'placement', trait: 'Hair', species: 'Rabbit' })
  })

  it('keeps all groups and their traits through all 32 flip combinations', () => {
    const tree = solvedTree()
    const original = relationships(tree)
    const forks = branches(tree).filter(branch => branch.children)
    const orders = new Set<string>()
    for (let mask = 0; mask < 32; mask++) {
      let rotated = tree
      forks.forEach(({ id }, index) => {
        if (mask & (1 << index)) rotated = flip(rotated, id)!
      })
      orders.add(descendants(rotated).join())
      expect(relationships(rotated)).toEqual(original)
      expect(checkTree(rotated).kind).toBe('correct')
    }
    expect(orders.size).toBe(32)
    expect(descendants(tree)).toEqual(['Trout', 'Frog', 'Mouse', 'Rabbit', 'Duck', 'Pigeon'])
  })
})
