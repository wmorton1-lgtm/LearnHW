import { Link } from 'react-router-dom'

export default function Bio() {
  return (
    <main className="page">
      <div className="container widgets-page">
        <h1 className="h1">Biology</h1>
        <h2 className="h5 eyebrow">Interactive Tools</h2>
        <div className="widgets-grid">
          <Link className="widget-card" to="/bio/phylogenetic-tree">
            <div className="title-row">
              <h3>Phylogenetic Tree Builder</h3>
            </div>
            <p>Build a tree from shared traits, then flip its branches to see which species share a common ancestor.</p>
            <span className="button">Open</span>
          </Link>
        </div>
      </div>
    </main>
  )
}
