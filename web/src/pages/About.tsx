import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  Boxes,
  CheckCircle2,
  Code2,
  Cpu,
  Database,
  FileArchive,
  FlaskConical,
  FolderTree,
  GraduationCap,
  Layers,
  Lock,
  Server,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'
import { api } from '../lib/api'
import { useAsync } from '../lib/hooks'
import { formatBytes, formatNumber } from '../lib/format'
import { Badge, ErrorState, LoadingBlock, PageHeader, SectionHead } from '../components/ui'

const STACK = [
  { name: 'React 19', detail: 'interface e estado', tone: 'cyan' },
  { name: 'Vite 6', detail: 'build e dev server', tone: 'indigo' },
  { name: 'TypeScript', detail: 'tipos de ponta a ponta', tone: 'teal' },
  { name: 'Express 5', detail: 'API sobre os ficheiros', tone: 'slate' },
  { name: 'Recharts', detail: 'gráficos acessíveis', tone: 'rose' },
  { name: 'Python', detail: 'inferência real', tone: 'amber' },
]

const PRINCIPLES = [
  {
    icon: Lock,
    title: 'Somente leitura',
    text: 'A API lê CSVs, JSON, notebooks e artefactos. Nenhum ficheiro do projecto é reescrito; o bytecode Python está desactivado.',
  },
  {
    icon: ShieldCheck,
    title: 'Fonte única de verdade',
    text: 'Métricas, textos e previsões vêm sempre dos dados do projecto. A interface não mantém cópias persistentes dos dados.',
  },
  {
    icon: Cpu,
    title: 'Modelos a sério',
    text: 'Um processo Python persistente carrega os cinco modelos e usa exactamente o mesmo pré-processamento dos scripts originais.',
  },
  {
    icon: Server,
    title: 'Independente',
    text: 'A aplicação vive em web/ e lê os dados do projecto apenas por leitura. Pode ser removida sem deixar rasto nos datasets ou modelos.',
  },
]

export function About() {
  const { data, error, loading, reload } = useAsync(() => api.overview(), [])

  if (loading) {
    return (
      <div>
        <PageHeader eyebrow="Sobre" title="Por dentro do DetectAI Lab" lead="A carregar informação do projecto…" />
        <LoadingBlock rows={8} />
      </div>
    )
  }

  if (error || !data) {
    return <ErrorState message={error || 'Não foi possível carregar a informação.'} onRetry={reload} />
  }

  const project = data.project

  return (
    <div>
      <PageHeader
        eyebrow="Sobre"
        title="Uma camada nova sobre um trabalho existente"
        lead="O DetectAI Lab não substitui o projecto: dá-lhe uma segunda vida. A mesma base de dados, os mesmos modelos e os mesmos resultados, agora navegáveis e testáveis."
        actions={<Link to="/classificador" className="btn btn-primary"><FlaskConical /> Abrir laboratório</Link>}
      />

      <div className="about-grid">
        <div className="card card-body">
          <div className="eyebrow accent">O projecto</div>
          <h2 className="section-title" style={{ marginTop: 6 }}>{project.title}</h2>
          <p className="text-sm muted" style={{ marginTop: 10, lineHeight: 1.7 }}>
            {project.subtitle}. Trabalho de {project.course}, {project.degree}, {project.institute} da {project.university}.
            O objectivo é distinguir textos escritos por pessoas de textos gerados por IA, comparando implementações
            didácticas em NumPy com redes neuronais em PyTorch.
          </p>
          <div className="divider" />
          <div className="grid grid-2" style={{ gap: 14 }}>
            <div>
              <div className="eyebrow">Docentes</div>
              <div className="stack stack-2" style={{ marginTop: 7 }}>
                {project.teachers.map((teacher) => (
                  <div key={teacher} className="row" style={{ gap: 8 }}>
                    <GraduationCap style={{ width: 15, color: 'var(--accent)' }} />
                    <span className="text-sm">{teacher}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div className="eyebrow">Turma</div>
              <div className="text-sm" style={{ marginTop: 7 }}>{project.group}</div>
              <div className="text-xs muted">{project.course}</div>
              <div className="text-xs muted">{project.degree}</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <div className="card-title">Equipa</div>
              <div className="card-sub">{project.group} · {project.team.length} elementos</div>
            </div>
            <Users style={{ width: 18, color: 'var(--muted)' }} />
          </div>
          <div className="card-body">
            <div className="team-list">
              {project.team.map((member, index) => {
                const initials = member.split(' ').map((part) => part[0]).slice(0, 2).join('')
                const tones = ['teal', 'amber', 'indigo', 'rose']
                return (
                  <div key={member} className="team-member">
                    <span className="avatar" data-tone={tones[index % tones.length]}>{initials}</span>
                    <div>
                      <b>{member}</b>
                      <span>Mestrado em Engenharia Informática</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      <SectionHead
        title="Como esta aplicação se liga ao projecto"
        subtitle="Sem cópias, sem escritas, sem duplicar a lógica de treino."
      />
      <div className="grid grid-4">
        {PRINCIPLES.map((principle) => {
          const Icon = principle.icon
          return (
            <div key={principle.title} className="card card-body">
              <span className="kpi-icon" style={{ marginBottom: 12 }}><Icon /></span>
              <b style={{ fontSize: 13.5 }}>{principle.title}</b>
              <p className="text-xs muted" style={{ marginTop: 6, lineHeight: 1.6 }}>{principle.text}</p>
            </div>
          )
        })}
      </div>

      <div className="split-2-1" style={{ marginTop: 16 }}>
        <div className="card">
          <div className="card-head">
            <div>
              <div className="card-title">Arquitectura em três camadas</div>
              <div className="card-sub">Do ficheiro original ao ecrã, em tempo real.</div>
            </div>
            <Badge variant="neutral"><Boxes style={{ width: 12 }} /> Fluxo</Badge>
          </div>
          <div className="card-body">
            <div className="pipeline">
              {[
                { title: 'trabalho/ · fonte de verdade', detail: 'CSVs, modelos .npz/.pt, vectorizers, métricas, notebooks e Markdown.', command: 'leitura directa' },
                { title: 'server/ · API Express', detail: 'project-data.mjs lê e agrega; inference-client.mjs mantém o worker Python vivo.', command: 'porta 8787' },
                { title: 'web/ · interface React', detail: 'Vite serve as páginas; em produção o Express serve o build estático.', command: 'porta 5173' },
              ].map((step, index) => (
                <div key={step.title} className="pipeline-step done">
                  <span className="pipeline-dot">{index + 1}</span>
                  <div style={{ flex: 1 }}>
                    <div className="spread">
                      <b>{step.title}</b>
                      <span className="mono text-xs muted">{step.command}</span>
                    </div>
                    <span>{step.detail}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="alert" style={{ marginTop: 4 }}>
              <FolderTree />
              <div>
                O caminho do projecto é resolvido em runtime. Pode apontar para outro sítio com a variável de ambiente{' '}
                <code className="mono" style={{ fontSize: 11 }}>PROJECT_DIR</code>.
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <div className="card-title">Stack</div>
              <div className="card-sub">Ferramentas usadas na interface</div>
            </div>
            <Code2 style={{ width: 18, color: 'var(--muted)' }} />
          </div>
          <div className="card-body">
            <div className="stack stack-3">
              {STACK.map((item) => (
                <div key={item.name} className="spread" style={{ gap: 10 }} data-tone={item.tone}>
                  <div className="row" style={{ gap: 9 }}>
                    <span className="chip-dot" />
                    <b style={{ fontSize: 12.5 }}>{item.name}</b>
                  </div>
                  <span className="text-xs muted" style={{ textAlign: 'right' }}>{item.detail}</span>
                </div>
              ))}
            </div>
            <div className="divider" />
            <div className="fact">
              <CheckCircle2 />
              <span>Tipografia: Newsreader, Manrope e JetBrains Mono. Tema claro e escuro com persistência local.</span>
            </div>
          </div>
        </div>
      </div>

      <SectionHead title="O projecto em números" subtitle="Valores lidos directamente dos artefactos originais." />
      <div className="grid grid-4">
        <div className="kpi" data-tone="teal">
          <div className="kpi-top"><span className="kpi-icon"><Layers /></span></div>
          <div className="kpi-value">{data.models.length}</div>
          <div className="kpi-label">Modelos carregados</div>
          <div className="kpi-foot">{formatNumber(data.models.reduce((sum, model) => sum + model.params, 0))} parâmetros</div>
        </div>
        <div className="kpi" data-tone="amber">
          <div className="kpi-top"><span className="kpi-icon"><Database /></span></div>
          <div className="kpi-value">{formatNumber(data.data.trainingExamples)}</div>
          <div className="kpi-label">Textos de treino</div>
          <div className="kpi-foot">dataset_unificado.csv</div>
        </div>
        <div className="kpi" data-tone="indigo">
          <div className="kpi-top"><span className="kpi-icon"><BookOpen /></span></div>
          <div className="kpi-value">9</div>
          <div className="kpi-label">Notebooks convertidos</div>
          <div className="kpi-foot">Com laboratórios interactivos</div>
        </div>
        <div className="kpi" data-tone="emerald">
          <div className="kpi-top"><span className="kpi-icon"><Sparkles /></span></div>
          <div className="kpi-value">2</div>
          <div className="kpi-label">Provas de avaliação</div>
          <div className="kpi-foot">Divisão interna + 93 textos externos</div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-head">
          <div>
            <div className="card-title">Artefactos de submissão</div>
            <div className="card-sub">CSVs produzidos pelos notebooks e scripts em trabalho/resultados.</div>
          </div>
          <Badge variant="neutral"><FileArchive style={{ width: 12 }} /> {data.artifacts.length} ficheiros</Badge>
        </div>
        <div className="table-wrap" style={{ border: 0, borderRadius: 0 }}>
          <table className="data">
            <thead>
              <tr>
                <th>Ficheiro</th>
                <th style={{ textAlign: 'right' }}>Tamanho</th>
                <th style={{ textAlign: 'right' }}>Modificado</th>
              </tr>
            </thead>
            <tbody>
              {data.artifacts.map((artifact) => (
                <tr key={artifact.name}>
                  <td className="mono" style={{ fontSize: 11.5 }}>{artifact.name}</td>
                  <td className="num">{formatBytes(artifact.size)}</td>
                  <td className="num">{artifact.modified ? new Date(artifact.modified).toLocaleDateString('pt-PT') : '—'}</td>
                </tr>
              ))}
              {!data.artifacts.length ? <tr><td colSpan={3} className="muted">Sem artefactos CSV.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card card-body" style={{ marginTop: 16 }}>
        <div className="split-2-1" style={{ alignItems: 'center', gap: 24 }}>
          <div>
            <div className="eyebrow accent">Começar</div>
            <h2 className="section-title" style={{ marginTop: 6 }}>O laboratório está aberto</h2>
            <p className="text-sm muted" style={{ marginTop: 8, maxWidth: '62ch' }}>
              Explore os dados, compare os modelos ou escreva um texto e veja os cinco classificadores a decidir.
              Tudo o que acontece aqui é uma leitura do trabalho original.
            </p>
          </div>
          <div className="row" style={{ gap: 9, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <Link to="/dados" className="btn btn-outline"><Database /> Dados</Link>
            <Link to="/classificador" className="btn btn-primary"><FlaskConical /> Classificar <ArrowRight /></Link>
          </div>
        </div>
      </div>

      <footer className="text-xs muted" style={{ marginTop: 24, textAlign: 'center', lineHeight: 1.7 }}>
        DetectAI Lab · interface independente para o trabalho de {project.course} · {project.group}<br />
        Projecto lido de <code className="mono">{project.projectDir}</code>
      </footer>
    </div>
  )
}
