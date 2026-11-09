import { Link } from 'react-router-dom'
import { ArrowLeft, Compass, Home } from 'lucide-react'

export function NotFound() {
  return (
    <div className="card" style={{ maxWidth: 720, margin: '8vh auto', textAlign: 'center' }}>
      <div className="card-body" style={{ padding: '54px 32px' }}>
        <span className="empty-icon" style={{ margin: '0 auto 18px' }}><Compass /></span>
        <div className="eyebrow accent">Erro 404</div>
        <h1 className="section-title" style={{ fontSize: 34, marginTop: 8 }}>Esta página não existe</h1>
        <p className="text-sm muted" style={{ marginTop: 10, maxWidth: '46ch', marginInline: 'auto' }}>
          O endereço pode estar errado ou a página foi movida. Volte ao dashboard e continue a explorar o projecto.
        </p>
        <div className="row" style={{ gap: 10, justifyContent: 'center', marginTop: 24 }}>
          <Link to="/" className="btn btn-primary"><Home /> Dashboard</Link>
          <button type="button" className="btn btn-outline" onClick={() => window.history.back()}>
            <ArrowLeft /> Voltar atrás
          </button>
        </div>
      </div>
    </div>
  )
}
