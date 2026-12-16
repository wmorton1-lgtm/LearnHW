import { Fragment } from 'react'
import { canPlace, descendants, isSpecies, type Branch, type Trait, type Tree } from './model'
import { Icon, PieceLabel } from './pieces'
import type { Placement } from './usePlacement'

interface Row {
  branch: Branch
  parent?: Row
  depth: number
  y: number
  order: number
}

function layout(root: Branch) {
  const rows: Row[] = []
  const widths: number[] = []
  const count = descendants(root).length
  let nextTip = 0

  function visit(branch: Branch, depth: number, parent?: Row): number {
    const row: Row = { branch, depth, parent, y: 0, order: rows.length }
    rows.push(row)
    // Widen a column for multiple marks, including on an incorrect tree.
    const extra = Math.max(0, branch.traits.length - 1)
    widths[depth] = Math.max(widths[depth] ?? 0, 3 + extra)
    if (branch.children) {
      const [a, b] = branch.children
      row.y = (visit(a, depth + 1, row) + visit(b, depth + 1, row)) / 2
    } else {
      row.y = (nextTip++ + 0.5) / count
    }
    return row.y
  }
  const rootY = visit(root, 0)

  const offsets = [0]
  for (const width of widths) offsets.push(offsets[offsets.length - 1] + width)
  const total = offsets[offsets.length - 1]
  // Re-inserting a DOM node cancels its CSS transition. Keep the drawing order
  // stable through a flip and use the traversal order for keyboard navigation.
  rows.sort((a, b) => a.branch.id.localeCompare(b.branch.id))
  return { rows, rootY, column: offsets.map(x => x / total * 100) }
}

function EmptyTree({ input }: { input: Placement }) {
  const { selected, hovered } = input
  return (
    <button className="phy-empty empty-state" {...input.targetProps('start')}
      disabled={!selected} data-over={!!selected && hovered === 'start'}>
      {selected
        ? <span className="phy-first"><PieceLabel piece={selected} /></span>
        : (
          <svg className="phy-example" viewBox="0 0 180 110" fill="none" aria-hidden="true">
            <g stroke="currentColor" strokeWidth="3" strokeLinejoin="round">
              <path d="M12 62H46M143 15H91V47H143M91 31H46V95H110" />
              <circle cx="12" cy="62" r="4" fill="currentColor" />
              <circle cx="46" cy="62" r="7" fill="white" />
              <circle cx="91" cy="31" r="7" fill="white" />
            </g>
            <circle cx="143" cy="15" r="8" fill="var(--hw-gold)" />
            <circle cx="143" cy="47" r="8" fill="var(--hw-secondary-blue)" />
            <path d="M110 95h16" stroke="var(--hw-red)" strokeDasharray="4 4" strokeWidth="3" />
            <circle cx="143" cy="95" r="14" fill="var(--hw-red)" />
            <path d="M143 88v14m-7-7h14" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        )}
      <span className="empty-state__title">{selected ? `Start with the ${selected.toLowerCase()}` : 'Drop your first species here'}</span>
      <span className="empty-state__body">{selected ? 'Drop or tap here to place it.' : 'You can also select a species and tap here.'}</span>
    </button>
  )
}

interface StageProps {
  tree: Tree
  input: Placement
  highlight?: Branch
  mismatch?: Trait
  onFlip: (branch: Branch) => void
  onInspect: (branch?: Branch) => void
}

export function Stage({ tree, input, highlight, mismatch, onFlip, onInspect }: StageProps) {
  if (!tree) return <EmptyTree input={input} />
  const { selected, pieceProps, targetProps } = input
  const { rows, rootY, column } = layout(tree)
  const highlighted = highlight ? descendants(highlight) : []

  return (
    <div className="phy-stage" role="group" data-placing={!!selected}
      aria-label={`Root on the left. Tips from top to bottom are ${descendants(tree).join(', ')}.`}>
      <div className="phy-plot">
        <span className="phy-root" style={{ top: `${rootY * 100}%` }}>Root</span>
        {rows.map(({ branch, parent, depth, y, order }) => {
          const x = column[depth]
          const end = branch.children ? column[depth + 1] : 100
          const tips = descendants(branch)
          const group = tips.join(', ')
          const lit = tips.every(tip => highlighted.includes(tip))
          const over = !!selected && highlight === branch
          const valid = selected && canPlace(tree, selected, branch)
          const inspect = {
            onPointerEnter: () => onInspect(branch),
            onFocus: () => onInspect(branch),
            onPointerLeave: () => onInspect(),
            onBlur: () => onInspect(),
          }
          return (
            <Fragment key={branch.id}>
              {parent && (
                <span aria-hidden="true" className="phy-vertical" data-lit={lit && highlight !== branch}
                  {...valid ? targetProps(branch.id) : {}} data-over={over}
                  style={{ left: `${x}%`, top: `${parent.y * 100}%`, transform: `scaleY(${y - parent.y})` }} />
              )}
              <div className="phy-branch" data-lit={lit} data-over={over} data-tip={!branch.children} data-top={y < 0.5}
                style={{ left: `${x}%`, width: `${end - x}%`, top: `${y * 100}%` }}>
                <button className="phy-drop" {...targetProps(branch.id)} data-order={order} disabled={!valid} aria-hidden={!valid}
                  aria-label={valid ? `Place ${selected} on the branch leading to ${group}` : undefined}>
                  {valid && (over && isSpecies(selected)
                    ? <span className="phy-split" aria-hidden="true"><Icon name="plus" /></span>
                    : <span className="phy-add"><Icon name="plus" /></span>)}
                </button>
                {branch.traits.length > 0 && (
                  <div className="phy-marks">
                    {branch.traits.map(trait => (
                      <button key={trait} className="phy-piece phy-tag" data-mismatch={trait === mismatch}
                        {...pieceProps(trait)} {...inspect} tabIndex={selected ? -1 : 0}
                        aria-label={`Move ${trait}, inherited by ${group}`} title={`${trait} · ${group}`}>
                        <PieceLabel piece={trait} />
                      </button>
                    ))}
                  </div>
                )}
                {branch.children ? (
                  <button type="button" className="phy-flip" onClick={() => onFlip(branch)}
                    aria-label={`Flip branch point for ${group}`} title={`Flip branches for ${group}`}
                    tabIndex={selected ? -1 : 0} {...inspect}>
                    <Icon name="flip" />
                  </button>
                ) : (
                  <button className="phy-piece phy-tip" {...pieceProps(branch.id)} tabIndex={selected ? -1 : 0}
                    aria-label={`Move ${branch.id}`}>
                    <PieceLabel piece={branch.id} />
                  </button>
                )}
              </div>
            </Fragment>
          )
        })}
      </div>
    </div>
  )
}
