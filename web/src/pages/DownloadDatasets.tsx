import { BookOpen, Download, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { DownloadLab } from '../components/NotebookLab'
import { ErrorState, LoadingBlock, PageHeader } from '../components/ui'
import { api } from '../lib/api'
import { useAsync } from '../lib/hooks'

export function DownloadDatasets() {
  const { data, error, loading, reload } = useAsync(() => api.datasets(), [])

  if (loading) {
    return (
      <div>
        <PageHeader eyebrow="Dados" title="Descarregar datasets" lead="A preparar o descarregador…" />
        <LoadingBlock rows={6} />
      </div>
    )
  }

  if (error || !data) {
    return <ErrorState message={error || 'Não foi possível carregar os datasets do projecto.'} onRetry={reload} />
  }

  return (
    <div>
      <PageHeader
        eyebrow="Dados"
        title="Descarregar datasets"
        lead="Escolha uma fonte do Hugging Face e descarregue um CSV id,text,label pronto para o projecto. O servidor aplica os mesmos adaptadores do notebook D2."
        actions={
          <Link to="/notebooks/data--descarregar_dataset_interactivo" className="btn btn-outline">
            <BookOpen /> Ver notebook D2
          </Link>
        }
      />

      <div className="stat-strip">
        <div><b>6</b><span>Fontes Hugging Face</span></div>
        <div><b>Todas</b><span>Linhas por descarga</span></div>
        <div><b>id,text,label</b><span>Formato do projecto</span></div>
        <div><b>0</b><span>Alterações aos dados do projecto</span></div>
      </div>

      <div className="panel" style={{ marginTop: 16, padding: '12px 14px' }}>
        <div className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
          <ShieldCheck style={{ width: 18, height: 18, color: 'var(--accent)', flex: 'none', marginTop: 1 }} />
          <div className="text-sm" style={{ lineHeight: 1.6 }}>
            A descarga corre no servidor e escreve os CSV em <code className="mono">web/downloads/</code>. Os dados do
            projecto (<code className="mono">data/</code>) são apenas lidos; nenhum ficheiro seu é substituído. Depois de
            gerar, use <b>Descarregar ficheiro</b> para guardar o CSV no computador ou copie-o para
            <code className="mono"> data/</code> quando quiser usá-lo no notebook.
          </div>
        </div>
      </div>

      <div style={{ marginTop: 18 }}>
        <DownloadLab datasets={data.datasets} interactive />
      </div>

      <div className="text-xs muted" style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
        <Download style={{ width: 13, height: 13 }} />
        Indique a quantidade de linhas no campo <b>Linhas</b>; deixando-o vazio, todas as linhas disponíveis são percorridas. Os duplicados são removidos antes de gravar o CSV.
      </div>
    </div>
  )
}
