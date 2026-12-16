import { useEffect, useRef, useState } from 'react'
import { WidgetShell } from '../../../components/widget'
import {
  EVIDENCE, SPECIES, TRAITS, branchOf, branches, canPlace, checkTree, descendants, flip, isSpecies, place, remove,
  type Branch, type Feedback, type Piece, type Tree,
} from './model'
import { Icon, PieceLabel, TraitMark } from './pieces'
import { Stage } from './stage'
import { usePlacement, type Placement } from './usePlacement'

function Tray({ pieces, title, tree, input }: {
  pieces: readonly Piece[]
  title: string
  tree: Tree
  input: Placement
}) {
  const placed = pieces.filter(piece => branchOf(tree, piece))
  return (
    <section className="panel phy-tray" aria-label={title}>
      <div className="phy-row">
        <h2 className="h5 eyebrow">{title}</h2>
        <span className="phy-count">{placed.length} of {pieces.length} placed</span>
      </div>
      <div className={title === 'Species' ? 'phy-species' : 'phy-traits'}>
        {pieces.map(piece => {
          const onTree = placed.includes(piece)
          return (
            <button key={piece} className="phy-piece phy-tile" data-tray={piece} data-placed={onTree}
              {...input.pieceProps(piece)} disabled={!tree && !isSpecies(piece)}
              aria-label={onTree ? `Move ${piece} on the tree` : piece}>
              <span className="phy-grip" aria-hidden="true" />
              <PieceLabel piece={piece} />
              {onTree && <span className="phy-done"><Icon name="check" /></span>}
            </button>
          )
        })}
      </div>
    </section>
  )
}

function EvidenceTable({ selected, feedback }: { selected: Piece | null; feedback?: Feedback }) {
  return (
    <section className="panel phy-table">
      <div className="phy-row">
        <h2 className="h5 eyebrow">Trait table</h2>
        <div className="legend-key">
          <span className="legend-key__item"><Icon name="check" /> Present</span>
          <span className="legend-key__item"><span aria-hidden="true">—</span> Absent</span>
        </div>
      </div>
      <div className="phy-table-scroll">
        <table className="table table--sm" aria-label="Traits observed in each species">
          <thead>
            <tr>
              <th scope="col">Species</th>
              {TRAITS.map(trait => (
                <th scope="col" key={trait} data-active={trait === selected}>
                  <TraitMark trait={trait} /> {trait}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SPECIES.map(species => (
              <tr key={species} data-active={species === selected}>
                <th scope="row">{species}</th>
                {TRAITS.map(trait => {
                  const present = EVIDENCE[trait].includes(species)
                  return (
                    <td key={trait} data-active={trait === selected}
                      data-mismatch={trait === feedback?.trait && species === feedback.species}>
                      <span className="sr-only">{present ? 'Present' : 'Absent'}</span>
                      {present ? <Icon name="check" /> : <span aria-hidden="true">—</span>}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function Instructions() {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button className="btn btn--ghost btn--sm" onClick={() => dialog.current?.showModal()}>
        <Icon name="help" /> How to build
      </button>
      <dialog ref={dialog} aria-labelledby="phy-help" className="panel popup popup--sm phy-guide">
        <div className="popup__header">
          <h2 id="phy-help" className="h5 eyebrow">How to build a tree</h2>
          <form method="dialog"><button className="btn btn--outline btn--sm">Close</button></form>
        </div>
        <p><strong>Read the table.</strong> Look for species that share a trait. Wings count as front limbs. An amnion is a membrane that surrounds a developing embryo.</p>
        <p><strong>Grow a branch.</strong> Start with any species. Drop another onto a branch to split it. Use the branch before a group to pair the new species with that entire group.</p>
        <p><strong>Place each trait once.</strong> In this exercise, every species beyond the mark inherits the trait. Splitting a marked branch passes its traits to both sides.</p>
        <p><strong>Flip a branch point.</strong> Each red circle represents a common ancestor. Click it to swap the two groups, then check the tree again. Branch lengths have no time scale here.</p>
        <p><strong>Revise your tree.</strong> Drag an item again or select it and tap a branch. With a keyboard, select with Enter, use the arrow keys to preview branches and press Enter to place or Escape to cancel.</p>
        <a className="link" href="https://openstax.org/books/biology-2e/pages/29-1-chordates" target="_blank" rel="noreferrer">
          Vertebrate traits in OpenStax Biology 2e
        </a>
      </dialog>
    </>
  )
}

const list = new Intl.ListFormat('en', { type: 'conjunction' })

function placementHint(tree: Tree, selected: Piece, preview?: Branch) {
  if (!tree) return 'Place the first species anywhere in the tree area.'
  if (preview) {
    const group = list.format(descendants(preview))
    if (!isSpecies(selected)) return `“${selected}” would pass to ${group}.`
    return preview.children ? `Pair ${selected} with the group containing ${group}.` : `Pair ${selected} with ${group}.`
  }
  if (!isSpecies(selected)) return `Choose a branch for “${selected}” to see which species would inherit it.`
  if (branchOf(tree, selected) && descendants(tree).length < 3) return 'Add a third species to make a different group.'
  return `Choose a branch to pair ${selected} with a species or a group.`
}

export default function PhylogeneticTree() {
  const [history, setHistory] = useState<Tree[]>([null])
  const [checked, setChecked] = useState(false)
  const [notice, setNotice] = useState('')
  const [inspected, setInspected] = useState<Branch>()
  const tree = history[history.length - 1]
  const input = usePlacement(drop)
  const { selected, hovered, drag, cancel } = input
  const preview = selected ? branches(tree).find(node => node.id === hovered && canPlace(tree, selected, node)) : undefined
  const feedback = checked && !selected ? checkTree(tree) : undefined

  useEffect(() => {
    const original = document.title
    document.title = 'Phylogenetic Tree Builder · Class Resources'
    return () => { document.title = original }
  }, [])

  function edit(next: Tree, message = '', rotation = false) {
    if (next === tree) return
    setHistory([...history.slice(-99), next])
    setNotice(message)
    if (!rotation) setChecked(false)
    setInspected(undefined)
    cancel()
  }

  function drop(piece: Piece, target: string, keyboard: boolean) {
    const next = place(tree, piece, target)
    edit(next)
    if (keyboard) {
      const remaining = [...SPECIES, ...TRAITS].find(item => !branchOf(next, item))
      const selector = remaining ? `[data-tray="${remaining}"]` : '.phy-check'
      requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(selector)?.focus())
    }
  }

  function rotate(branch: Branch) {
    const tips = descendants(branch)
    const message = tips.length === 2
      ? `${list.format(tips)} switched places. They still share the same branch point.`
      : `The tip order changed. The same ${tips.length} species still descend from this branch point.`
    const next = flip(tree, branch.id)
    edit(next, message, true)
    setInspected(branches(next).find(node => node.id === branch.id))
  }

  function undo() {
    setHistory(history.slice(0, -1))
    setChecked(false)
    setNotice('')
    setInspected(undefined)
    cancel()
  }

  function check() {
    cancel()
    setChecked(true)
  }

  function hint() {
    if (selected) return placementHint(tree, selected, preview)
    if (feedback) {
      if (feedback.kind === 'correct' && notice) return `Still correct. ${notice}`
      return feedback.message
    }
    if (notice) return notice
    if (!tree) return 'Each trait appears once and passes to every species beyond that point.'
    if (!tree.children) return 'Drop a second species onto the branch to make the first split.'
    return 'Click a red branch point to flip its two groups. Drag any item to move it.'
  }

  return (
    <main className="page phy-page" onKeyDown={input.onKeyDown}>
      <div className="container container--wide">
        <header className="phy-intro">
          <div>
            <h1 className="h2">Phylogenetic Tree Builder</h1>
            <p>Use the trait table to group the species. Drag each trait to the branch where it first appeared.</p>
          </div>
          <Instructions />
        </header>
        <WidgetShell className="phy-shell" controls={
          <>
            <Tray title="Species" pieces={SPECIES} tree={tree} input={input} />
            <Tray title="Traits" pieces={TRAITS} tree={tree} input={input} />
          </>
        }>
          <section className="panel phy-workspace" aria-label="Tree builder">
            <div className="phy-row phy-toolbar">
              <h2 className="h5 eyebrow">Your tree</h2>
              <div className="phy-actions">
                <button className="btn btn--ghost btn--sm" onClick={undo} disabled={history.length === 1}>
                  <Icon name="undo" /> Undo
                </button>
                <button className="btn btn--ghost btn--sm" onClick={() => edit(null, 'Tree cleared. Undo restores your work.')} disabled={!tree}>
                  <Icon name="reset" /> Reset
                </button>
                <button className="btn btn--sm phy-check" onClick={check}><Icon name="check" /> Check tree</button>
              </div>
            </div>
            <Stage tree={tree} input={input} highlight={selected ? preview : inspected}
              mismatch={feedback?.kind === 'placement' ? feedback.trait : undefined}
              onFlip={rotate} onInspect={setInspected} />
            <div className="phy-feedback" data-kind={feedback?.kind} data-active={!!selected}>
              <span role="status" aria-atomic="true">{hint()}</span>
              {selected && !drag && (
                <div className="phy-actions">
                  {branchOf(tree, selected) && (
                    <button className="btn btn--ghost btn--sm" onClick={() => edit(remove(tree, selected), `${selected} returned to the tray.`)}>
                      Remove
                    </button>
                  )}
                  <button className="btn btn--ghost btn--sm" onClick={cancel}>Cancel</button>
                </div>
              )}
            </div>
          </section>
          <EvidenceTable selected={selected} feedback={feedback} />
        </WidgetShell>
        {selected && drag && (
          <div className="phy-drag" aria-hidden="true" style={{ left: drag.x, top: drag.y }}>
            <PieceLabel piece={selected} />
          </div>
        )}
      </div>
    </main>
  )
}
