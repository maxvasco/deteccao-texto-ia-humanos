import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Clock3,
  Code2,
  Cpu,
  Database,
  Expand,
  FileText,
  FlaskConical,
  Gauge,
  GitCompareArrows,
  Globe2,
  GraduationCap,
  Keyboard,
  Layers,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Presentation as PresentationIcon,
  RotateCcw,
  Ruler,
  ShieldAlert,
  Sparkles,
  StickyNote,
  Timer,
  Type,
  Users,
  Wand2,
  X,
  Zap,
} from 'lucide-react'
import { api } from '../lib/api'
import { formatMetric, formatNumber } from '../lib/format'
import { useAsync } from '../lib/hooks'
import type { ModelSummary, Tone } from '../lib/types'
import { CodeBlock } from '../components/CodeBlock'
import { ConfusionMatrix } from '../components/charts'
import { Badge, cn, ErrorState, LoadingBlock } from '../components/ui'

/* -------------------------------------------------------------------------- */
/*  Conteúdo e metadados                                                      */
/* -------------------------------------------------------------------------- */

const TOTAL_SECONDS = 15 * 60

type SlideTransition = 'transformer' | 'slide' | 'fade' | 'zoom'

const TRANSITIONS: { id: SlideTransition; label: string; hint: string }[] = [
  { id: 'transformer', label: 'Transformer', hint: 'Perspectiva 3D + atenção' },
  { id: 'slide', label: 'Deslizar', hint: 'Entrada lateral' },
  { id: 'fade', label: 'Fundir', hint: 'Fade com desfoque' },
  { id: 'zoom', label: 'Zoom', hint: 'Aproximação suave' },
]

const TRANSITION_KEY = 'detectai.presentation.transition'

interface SlideNote {
  say: string[]
  phrase?: string
  tip?: string
}

interface SlideMeta {
  id: string
  nav: string
  kicker: string
  title: string
  lead?: string
  time: string
  notes: SlideNote
}

const SLIDES: SlideMeta[] = [
  {
    id: 'capa',
    nav: 'Abertura',
    kicker: 'Aprendizagem Profunda · Grupo nº 4',
    title: 'Humano ou IA?',
    lead: 'Classificação binária de textos em inglês com modelos NumPy e PyTorch.',
    time: '15 min',
    notes: {
      say: [
        'Cumprimentar e apresentar o grupo.',
        'Enquadrar a sessão: 15 minutos, oito blocos, do problema aos resultados.',
        'Dizer que esta aplicação acompanha a apresentação e permite explorar os modelos em tempo real.',
      ],
      phrase: 'A pergunta central: conseguimos distinguir texto humano de texto gerado por IA?',
      tip: 'Começar pelo problema, não pelos modelos.',
    },
  },
  {
    id: 'contexto',
    nav: 'Contexto',
    kicker: '01 · Contexto e objetivo',
    title: 'Duas classes, uma decisão binária',
    lead: 'Distinguir textos humanos (human) de textos gerados por IA (ai).',
    time: '1 min',
    notes: {
      say: [
        'O problema é uma classificação binária de textos em inglês.',
        'A classe human representa texto escrito por uma pessoa; a classe ai representa texto gerado por um modelo.',
        'O objetivo não é provar autoria, mas avaliar se os padrões aprendidos separam os dois estilos.',
      ],
      phrase:
        '“O objetivo é avaliar se modelos treinados com exemplos rotulados conseguem separar textos humanos de textos gerados por IA.”',
      tip: 'A explicação em uma frase deve caber em dez segundos.',
    },
  },
  {
    id: 'dados',
    nav: 'Dados',
    kicker: '02 · Dados',
    title: 'Três fontes, duas avaliações',
    lead: 'Combinámos fontes gerais e científicas, equilibrámos as classes e reservámos o dataset2.',
    time: '2 min',
    notes: {
      say: [
        'O treino integrou três fontes rotuladas: dataset1 do professor (30 exemplos), dataset_externo (52 492 exemplos gerais) e dataset_cientifico (20 000 textos científicos).',
        'Após normalização, remoção de duplicados e balanceamento, o dataset_unificado ficou com 53 152 exemplos: 26 576 por classe.',
        'A divisão interna foi estratificada, com semente 42: 37 206 de treino, 7 972 de validação e 7 974 de teste.',
        'O dataset2 do professor ficou separado para avaliação externa: 93 exemplos, 51 human e 42 ai.',
      ],
      phrase:
        '“Combinámos fontes gerais e científicas com os exemplos do professor, equilibrámos as classes e reservámos o dataset2 para avaliar o desempenho em dados externos.”',
      tip: 'Não misturar o dataset2 com o treino: ele é a avaliação externa.',
    },
  },
  {
    id: 'pipeline',
    nav: 'Pipeline',
    kicker: '03 · Pipeline',
    title: 'Do texto à previsão',
    lead: 'Limpeza → representação numérica → modelo → human / ai.',
    time: '2 min',
    notes: {
      say: [
        'O texto passa por limpeza: minúsculas, remoção de HTML e URLs e normalização de espaços.',
        'Como os modelos recebem números, convertemos o texto em TF-IDF (NumPy) ou em sequências de tokens (PyTorch).',
        'Cada modelo produz uma probabilidade; o limiar de 0,5 decide entre human e ai.',
      ],
      phrase:
        '“Como os modelos recebem números, primeiro limpamos e transformamos os textos; depois o modelo aprende padrões associados às duas classes.”',
      tip: 'Percorrer os cinco passos na app durante a explicação.',
    },
  },
  {
    id: 'numpy',
    nav: 'NumPy',
    kicker: '04 · Modelos NumPy',
    title: 'A baseline e a primeira rede',
    lead: 'Duas implementações feitas de raiz, sem bibliotecas de treino de machine learning.',
    time: '3 min',
    notes: {
      say: [
        'A regressão logística usa TF-IDF de unigramas e bigramas como baseline.',
        'A DNN tem uma camada escondida ReLU, saída sigmoide, SGD, regularização L2 e early stopping.',
        'As duas variantes foram implementadas apenas com NumPy: os gradientes são calculados à mão.',
      ],
      phrase:
        '“Implementámos primeiro uma baseline linear e depois uma rede neural pequena para comparar o que uma camada escondida acrescenta.”',
      tip: 'Mostrar a sigmóide como uma probabilidade, não como um rótulo.',
    },
  },
  {
    id: 'pytorch',
    nav: 'PyTorch',
    kicker: '05 · Modelos PyTorch',
    title: 'Três arquiteturas, um protocolo',
    lead: 'BoW, BiLSTM e Transformer treinados com o mesmo esquema de validação.',
    time: '3 min',
    notes: {
      say: [
        'Comparamos BoW (média de embeddings), BiLSTM bidirecional e Transformer.',
        'O treino usa BCEWithLogitsLoss, AdamW, clipping de gradiente e early stopping; os pesos são escolhidos pela validação.',
        'A BiLSTM lidera no teste interno, mas o Transformer obtém o melhor F1 no conjunto externo.',
      ],
      phrase:
        '“A BiLSTM foi mais forte no teste interno; no dataset2, de outra origem, o Transformer equilibrou melhor precisão e recall.”',
      tip: 'Cada arquitetura tem uma aba com o código real do projeto.',
    },
  },
  {
    id: 'resultados',
    nav: 'Resultados',
    kicker: '06 · Resultados',
    title: 'Interno vs externo',
    lead: 'O ranking muda quando mudamos o conjunto de avaliação.',
    time: '2 min',
    notes: {
      say: [
        'No teste interno, a BiLSTM lidera com F1 = 0,946 e exatidão = 0,947; o Transformer fica com F1 = 0,934.',
        'Na avaliação externa, o Transformer é o melhor por F1 (0,691) e tem exatidão = 0,731.',
        'O BoW empata na exatidão, mas fica em segundo por F1 (0,675).',
        'Ranking externo por F1: Transformer 0,691; BoW 0,675; DNN NumPy 0,661; Logística 0,624; BiLSTM 0,580.',
      ],
      phrase:
        '“O Transformer teve o melhor F1 externo, mas a diferença para o BoW é pequena e o dataset2 contém apenas 93 textos.”',
      tip: 'Dizer sempre o contexto antes do número: “no teste interno…” ou “no dataset2…”.',
    },
  },
  {
    id: 'conclusao',
    nav: 'Conclusão',
    kicker: '07 · Limitações e conclusão',
    title: 'Uma pista, não uma prova',
    lead: 'O melhor F1 externo deve ser lido como evidência limitada.',
    time: '1 min',
    notes: {
      say: [
        'Os resultados mudam entre o teste interno e o conjunto externo, o que evidencia sensibilidade à origem e ao domínio dos textos.',
        'A avaliação externa é pequena (93 exemplos); diferenças curtas entre modelos podem variar com outra amostra.',
        'O classificador é apoio experimental e não deve ser tratado como prova isolada de autoria.',
      ],
      phrase:
        '“O Transformer foi o melhor pelo F1 externo nesta amostra, mas é preciso validar em mais textos e domínios antes de generalizar a conclusão.”',
      tip: 'Fechar com as três limitações, sem relativizar os resultados obtidos.',
    },
  },
  {
    id: 'perguntas',
    nav: 'Perguntas',
    kicker: '08 · Perguntas',
    title: 'Perguntas e exploração',
    lead: 'A aplicação, os notebooks e o relatório ficam disponíveis.',
    time: '1 min',
    notes: {
      say: [
        'Deixar o repositório e os notebooks acessíveis.',
        'Ter à mão o README, os notebooks de execução e o relatório final.',
        'Usar os links para demonstrar o classificador, as métricas e a documentação.',
      ],
      tip: 'F1, falsos positivos e falsos negativos estão no glossário deste slide.',
    },
  },
]

/* -------------------------------------------------------------------------- */
/*  Excertos de código reais do projecto                                      */
/* -------------------------------------------------------------------------- */

const LOGISTIC_CODE = `class RegressaoLogistica:
    def fit(self, X, y):
        self.w = rng.normal(0, 0.01, X.shape[1])
        self.b = 0.0
        for _ in range(self.epochs):
            prob = sigmoid(X @ self.w + self.b)
            erro = prob - y
            # gradiente com regularização L2
            self.w -= self.lr * ((X.T @ erro) / len(X) + self.l2 * self.w)
            self.b -= self.lr * erro.mean()
        return self`

const DNN_CODE = `def forward(self, X, treino=False):
    self.z1 = self.camada1.forward(X)
    self.a1 = np.maximum(0, self.z1)      # ReLU
    self.z2 = self.camada2.forward(self.a1)
    return sigmoid(self.z2).ravel()

# backward de uma época
grad = (prob - y).reshape(-1, 1)
grad = self.camada2.backward(grad, self.lr, self.l2)
grad *= (self.z1 > 0)                    # derivada da ReLU
self.camada1.backward(grad, self.lr, self.l2)`

const BOW_CODE = `class ClassificadorBoW(nn.Module):
    def __init__(self, tamanho_vocab, dim_embedding=64):
        super().__init__()
        self.embedding = nn.Embedding(tamanho_vocab, dim_embedding, padding_idx=0)
        self.mlp = nn.Sequential(
            nn.Linear(dim_embedding, 64), nn.ReLU(),
            nn.Dropout(0.25), nn.Linear(64, 1),
        )

    def forward(self, tokens):
        mascara = (tokens != 0).unsqueeze(-1)
        emb = self.embedding(tokens)
        media = (emb * mascara).sum(1) / mascara.sum(1).clamp(min=1)
        return self.mlp(media).squeeze(1)`

const BILSTM_CODE = `class ClassificadorBiLSTM(nn.Module):
    def __init__(self, tamanho_vocab, dim_embedding=64, dim_escondida=64):
        super().__init__()
        self.embedding = nn.Embedding(tamanho_vocab, dim_embedding, padding_idx=0)
        self.lstm = nn.LSTM(dim_embedding, dim_escondida, num_layers=2,
                            batch_first=True, bidirectional=True, dropout=0.2)
        self.classificador = nn.Sequential(
            nn.Dropout(0.3), nn.Linear(dim_escondida * 2, 1),
        )

    def forward(self, tokens):
        _, (hidden, _) = self.lstm(self.embedding(tokens))
        estado = torch.cat((hidden[-2], hidden[-1]), dim=1)
        return self.classificador(estado).squeeze(1)`

const TRANSFORMER_CODE = `class ClassificadorTransformer(nn.Module):
    def __init__(self, tamanho_vocab, max_len=100, dim_embedding=64, cabecas=4):
        super().__init__()
        self.embedding = nn.Embedding(tamanho_vocab, dim_embedding, padding_idx=0)
        self.posicao = nn.Embedding(max_len, dim_embedding)
        bloco = nn.TransformerEncoderLayer(dim_embedding, cabecas, 128, 0.2, batch_first=True)
        self.codificador = nn.TransformerEncoder(bloco, num_layers=2)
        self.classificador = nn.Linear(dim_embedding, 1)

    def forward(self, tokens):
        pos = torch.arange(tokens.shape[1], device=tokens.device).unsqueeze(0)
        x = self.embedding(tokens) + self.posicao(pos)
        x = self.codificador(x, src_key_padding_mask=tokens.eq(0))
        mascara = tokens.ne(0).unsqueeze(-1)
        media = (x * mascara).sum(1) / mascara.sum(1).clamp(min=1)
        return self.classificador(media).squeeze(1)`

const TRAINING_CODE = `otimizador = torch.optim.AdamW(modelo.parameters(), lr=1e-3, weight_decay=1e-4)
perda_fn = nn.BCEWithLogitsLoss()

for epoca in range(epocas):
    modelo.train()
    for textos, labels in loader_treino:
        otimizador.zero_grad()
        logits = modelo(textos.to(dispositivo))
        perda = perda_fn(logits, labels.to(dispositivo))
        perda.backward()
        torch.nn.utils.clip_grad_norm_(modelo.parameters(), 1.0)
        otimizador.step()
    # validação: guarda os melhores pesos
    # early stopping após 5 épocas sem melhoria`

type ArchKey = 'bow' | 'bilstm' | 'transformer'

const ARCH: Record<
  ArchKey,
  {
    name: string
    family: string
    tone: Tone
    params: string
    description: string
    parts: string[]
    code: string
    accent: string
  }
> = {
  bow: {
    name: 'BoW + MLP',
    family: 'Embeddings',
    tone: 'indigo',
    params: '324 225',
    description:
      'Média dos embeddings das palavras, ignorando padding, seguida de um MLP pequeno. É a arquitetura mais simples e rápida das três.',
    parts: ['tokens', 'Embedding', 'média', 'MLP 64→1'],
    code: BOW_CODE,
    accent: 'indigo',
  },
  bilstm: {
    name: 'BiLSTM',
    family: 'Recorrente',
    tone: 'rose',
    params: '486 017',
    description:
      'LSTM bidirecional com duas camadas. Concatena o último estado forward e backward para classificar a sequência completa.',
    parts: ['tokens', 'Embedding 64', 'BiLSTM 2×64', 'concat', 'Linear'],
    code: BILSTM_CODE,
    accent: 'rose',
  },
  transformer: {
    name: 'Transformer',
    family: 'Atenção',
    tone: 'amber',
    params: '393 409',
    description:
      'Codificador Transformer treinado de raiz, com embedding posicional e dois blocos de atenção com quatro cabeças.',
    parts: ['tokens + posição', '2 blocos', 'atenção 4×', 'média', 'Linear'],
    code: TRANSFORMER_CODE,
    accent: 'amber',
  },
}

const PIPELINE = [
  {
    title: 'Texto',
    short: 'inglês em bruto',
    detail: 'Recebemos um texto sem tratamento: pontuação, maiúsculas, URLs e formatação variável.',
    example: '"The experiment suggests that the results are…"',
    result: 'texto não estruturado',
  },
  {
    title: 'Limpeza',
    short: 'normalização',
    detail: 'Minúsculas, remoção de HTML e URLs, colapso de espaços e normalização de caracteres.',
    example: '"the experiment suggests that the results are"',
    result: 'texto normalizado',
  },
  {
    title: 'Representação',
    short: 'números',
    detail: 'NumPy usa TF-IDF de 1–2 gramas; PyTorch usa um vocabulário de 5 000 tokens e sequências de 100 posições.',
    example: 'TF-IDF [0.00, 0.31, 0.12, …, 0.08]  ·  tokens [12, 4, 88, 3, 0, …]',
    result: 'vetor ou sequência',
  },
  {
    title: 'Modelo',
    short: 'padrões aprendidos',
    detail: 'Regressão logística, DNN, BoW, BiLSTM e Transformer produzem uma pontuação para a classe ai.',
    example: 'logit = 1.42  ·  σ(1.42) = 0.806',
    result: 'probabilidade p(ai)',
  },
  {
    title: 'Previsão',
    short: 'limiar 0,5',
    detail: 'Se a probabilidade de ai for maior ou igual a 0,5, o texto é classificado como ai; caso contrário, human.',
    example: 'p(ai) = 0.806 ≥ 0.5',
    result: 'ai',
    verdict: 'ai' as const,
  },
]

/* -------------------------------------------------------------------------- */
/*  Componentes auxiliares                                                    */
/* -------------------------------------------------------------------------- */

function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode
  delay?: number
  className?: string
}) {
  return (
    <div className={cn('reveal', className)} style={{ animationDelay: `${delay}ms` }}>
      {children}
    </div>
  )
}

function MiniLabel({ children }: { children: ReactNode }) {
  return <div className="mini-label">{children}</div>
}

function CountUp({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  duration = 900,
}: {
  value: number
  decimals?: number
  prefix?: string
  suffix?: string
  duration?: number
}) {
  const [display, setDisplay] = useState(0)
  const previous = useRef(0)

  useEffect(() => {
    const from = previous.current
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      setDisplay(value)
      previous.current = value
      return
    }
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(from + (value - from) * eased)
      if (progress < 1) raf = requestAnimationFrame(tick)
      else previous.current = value
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, duration])

  return (
    <>
      {prefix}
      {display.toLocaleString('pt-PT', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </>
  )
}

function SlideFrame({
  meta,
  children,
  className,
}: {
  meta: SlideMeta
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('slide', `slide-${meta.id}`, className)}>
      <div className="slide-head reveal">
        <div className="slide-kicker">
          <span>{meta.kicker}</span>
          <span className="slide-time">{meta.time}</span>
        </div>
        <h2 className="slide-title">{meta.title}</h2>
        {meta.lead ? <p className="slide-lead">{meta.lead}</p> : null}
      </div>
      <div className="slide-body">{children}</div>
    </div>
  )
}

function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

/* -------------------------------------------------------------------------- */
/*  Slide 0 · Capa                                                            */
/* -------------------------------------------------------------------------- */

function CoverSlide({ meta, onStart }: { meta: SlideMeta; onStart: () => void }) {
  return (
    <div className="slide slide-capa">
      <div className="cover-grid">
        <div className="cover-copy">
          <div className="cover-kicker reveal">
            <span className="cover-live" />
            {meta.kicker}
          </div>
          <h1 className="cover-title reveal" style={{ animationDelay: '70ms' }}>
            Humano <span>ou</span> IA?
          </h1>
          <p className="cover-lead reveal" style={{ animationDelay: '140ms' }}>
            Classificação binária de textos em inglês com modelos NumPy e PyTorch.
          </p>
          <div className="cover-meta reveal" style={{ animationDelay: '210ms' }}>
            <span>
              <GraduationCap /> Universidade Katyavala Bwila
            </span>
            <span>
              <Users /> Grupo nº 4
            </span>
          </div>
          <div className="cover-actions reveal" style={{ animationDelay: '280ms' }}>
            <button type="button" className="btn btn-primary btn-lg" onClick={onStart}>
              Começar apresentação <ArrowRight />
            </button>
            <span className="cover-hint">
              <Keyboard /> ← → ou espaço · F ecrã inteiro
            </span>
          </div>
        </div>

        <div className="cover-visual reveal" style={{ animationDelay: '220ms' }}>
          <div className="sample-card sample-human">
            <div className="sample-top">
              <Badge variant="human">human</Badge>
              <span>Carta de motivação</span>
            </div>
            <p>
              “The experiment failed twice before we found the leak. In hindsight, the second attempt taught us
              more than the first.”
            </p>
            <div className="sample-signals">
              <span>experiência</span>
              <span>voz pessoal</span>
              <span>ritmo irregular</span>
            </div>
          </div>

          <div className="sample-vs" aria-hidden="true">
            <span>modelo</span>
            <ArrowRight />
          </div>

          <div className="sample-card sample-ai">
            <div className="sample-top">
              <Badge variant="ai">ai</Badge>
              <span>Relatório técnico</span>
            </div>
            <p>
              “The experiment encountered two initial setbacks before the leak was successfully identified.
              Ultimately, the second iteration provided valuable insights.”
            </p>
            <div className="sample-signals">
              <span>formal</span>
              <span>estrutura paralela</span>
              <span>generalização</span>
            </div>
          </div>

          <div className="cover-scan" aria-hidden="true">
            <span />
          </div>
        </div>
      </div>

      <div className="cover-stats reveal" style={{ animationDelay: '340ms' }}>
        <div>
          <b>53 152</b>
          <span>exemplos de treino</span>
        </div>
        <div>
          <b>5</b>
          <span>modelos comparados</span>
        </div>
        <div>
          <b>2</b>
          <span>avaliações independentes</span>
        </div>
        <div>
          <b>15 min</b>
          <span>oito blocos</span>
        </div>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Slide 1 · Contexto                                                        */
/* -------------------------------------------------------------------------- */

function ContextSlide({ meta }: { meta: SlideMeta }) {
  return (
    <SlideFrame meta={meta}>
      <div className="context-layout">
        <Reveal className="context-quote" delay={60}>
          <span className="quote-mark" aria-hidden="true">
            “
          </span>
          <p>
            O objetivo é avaliar se modelos treinados com exemplos rotulados conseguem separar textos humanos de
            textos gerados por IA.
          </p>
          <span className="quote-source">Objectivo em uma frase</span>
        </Reveal>

        <div className="context-classes">
          <Reveal className="class-card class-human" delay={120}>
            <div className="class-card-top">
              <span className="class-dot" />
              <b>human</b>
              <span className="class-pct">Texto humano</span>
            </div>
            <p>
              Escrito por uma pessoa: experiência concreta, hesitações naturais e variação de ritmo entre frases.
            </p>
            <div className="class-signals">
              <span>voz pessoal</span>
              <span>exemplos concretos</span>
              <span>assimetria</span>
            </div>
          </Reveal>

          <Reveal className="class-card class-ai" delay={180}>
            <div className="class-card-top">
              <span className="class-dot" />
              <b>ai</b>
              <span className="class-pct">Texto gerado</span>
            </div>
            <p>
              Produzido por um modelo: estrutura regular, formulações genéricas e transições muito previsíveis.
            </p>
            <div className="class-signals">
              <span>formalidade</span>
              <span>paralelismo</span>
              <span>generalização</span>
            </div>
          </Reveal>
        </div>
      </div>

      <Reveal className="context-flow" delay={260}>
        <span className="flow-node">
          <Type /> texto
        </span>
        <ArrowRight className="flow-arrow" />
        <span className="flow-node">
          <Cpu /> modelo
        </span>
        <ArrowRight className="flow-arrow" />
        <span className="flow-out">
          <Badge variant="human">human</Badge>
          <span>ou</span>
          <Badge variant="ai">ai</Badge>
        </span>
        <span className="flow-note">classificação binária · inglês</span>
      </Reveal>
    </SlideFrame>
  )
}

/* -------------------------------------------------------------------------- */
/*  Slide 2 · Dados                                                           */
/* -------------------------------------------------------------------------- */

function SourceRow({
  icon,
  name,
  tag,
  count,
  note,
  tone,
}: {
  icon: ReactNode
  name: string
  tag: string
  count: number
  note: string
  tone: Tone
}) {
  return (
    <div className="source-row" data-tone={tone}>
      <span className="source-icon">{icon}</span>
      <span className="source-copy">
        <b>{name}</b>
        <em>{note}</em>
      </span>
      <span className="source-tag">{tag}</span>
      <span className="source-count">{formatNumber(count)}</span>
    </div>
  )
}

function DataSlide({ meta }: { meta: SlideMeta }) {
  return (
    <SlideFrame meta={meta}>
      <div className="data-layout">
        <Reveal className="data-panel" delay={60}>
          <MiniLabel>Corpus de treino · três fontes</MiniLabel>
          <div className="source-list">
            <SourceRow
              icon={<Database />}
              name="dataset1_professor"
              tag="docente"
              count={30}
              note="ponto de partida rotulado"
              tone="teal"
            />
            <SourceRow
              icon={<Globe2 />}
              name="dataset_externo"
              tag="geral"
              count={52492}
              note="textos de âmbito geral"
              tone="indigo"
            />
            <SourceRow
              icon={<FlaskConical />}
              name="dataset_cientifico"
              tag="científico"
              count={20000}
              note="artigos e resumos"
              tone="cyan"
            />
          </div>

          <div className="source-transform">
            <span />
            limpeza, deduplicação e equilíbrio
            <ArrowRight />
          </div>

          <div className="unified-panel">
            <div>
              <MiniLabel>dataset_unificado</MiniLabel>
              <b className="unified-count">
                <CountUp value={53152} />
              </b>
              <span>exemplos após tratamento</span>
            </div>
            <div className="balance-pills">
              <span className="balance-pill human">26 576 human</span>
              <span className="balance-pill ai">26 576 ai</span>
            </div>
          </div>
        </Reveal>

        <div className="data-side">
          <Reveal className="data-panel" delay={140}>
            <MiniLabel>Divisão interna · semente 42</MiniLabel>
            <div className="split-bar" aria-label="37 206 treino, 7 972 validação, 7 974 teste">
              <span className="split-train" style={{ width: `${(37206 / 53152) * 100}%` }} />
              <span className="split-val" style={{ width: `${(7972 / 53152) * 100}%` }} />
              <span className="split-test" style={{ width: `${(7974 / 53152) * 100}%` }} />
            </div>
            <div className="split-legend">
              <div>
                <i className="split-dot train" />
                <span>Treino</span>
                <b>37 206</b>
              </div>
              <div>
                <i className="split-dot val" />
                <span>Validação</span>
                <b>7 972</b>
              </div>
              <div>
                <i className="split-dot test" />
                <span>Teste</span>
                <b>7 974</b>
              </div>
            </div>

            <div className="balance-row">
              <div className="balance-donut" aria-hidden="true">
                <span>50 / 50</span>
              </div>
              <div className="balance-copy">
                <b>Classes equilibradas</b>
                <p>26 576 textos humanos e 26 576 textos de IA no corpus de treino.</p>
              </div>
            </div>
          </Reveal>

          <Reveal className="external-panel" delay={220}>
            <div className="external-head">
              <MiniLabel>Avaliação externa · reservada</MiniLabel>
              <Badge variant="amber">não entra no treino</Badge>
            </div>
            <div className="external-stats">
              <div>
                <b>
                  <CountUp value={93} />
                </b>
                <span>textos</span>
              </div>
              <div>
                <b>51</b>
                <span>human</span>
              </div>
              <div>
                <b>42</b>
                <span>ai</span>
              </div>
            </div>
            <p>O dataset2 do docente mede a generalização a uma origem diferente da usada no treino.</p>
          </Reveal>
        </div>
      </div>
    </SlideFrame>
  )
}

/* -------------------------------------------------------------------------- */
/*  Slide 3 · Pipeline                                                       */
/* -------------------------------------------------------------------------- */

function PipelineSlide({ meta }: { meta: SlideMeta }) {
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      setStep((current) => (current + 1) % PIPELINE.length)
    }, 1500)
    return () => window.clearInterval(timer)
  }, [playing])

  const active = PIPELINE[step]

  return (
    <SlideFrame meta={meta}>
      <div className="pipe-layout">
        <Reveal className="pipe-rail" delay={60}>
          {PIPELINE.map((item, index) => (
            <button
              key={item.title}
              type="button"
              className={cn('pipe-step', index === step && 'active', index < step && 'done')}
              onClick={() => {
                setStep(index)
                setPlaying(false)
              }}
              aria-pressed={index === step}
            >
              <span className="pipe-index">{String(index + 1).padStart(2, '0')}</span>
              <span className="pipe-step-copy">
                <b>{item.title}</b>
                <em>{item.short}</em>
              </span>
              {index === step ? <span className="pipe-live" /> : null}
            </button>
          ))}
          <div className="pipe-rail-line" aria-hidden="true">
            <span style={{ height: `${(step / (PIPELINE.length - 1)) * 100}%` }} />
          </div>
        </Reveal>

        <Reveal className="pipe-detail" delay={140}>
          <div className="pipe-detail-head">
            <MiniLabel>Passo {step + 1} de 5</MiniLabel>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPlaying((value) => !value)}>
              {playing ? <Pause /> : <Play />}
              {playing ? 'Pausar' : 'Percorrer'}
            </button>
          </div>
          <h3>{active.title}</h3>
          <p>{active.detail}</p>

          <div className="pipe-example">
            <span className="mini-label">exemplo</span>
            <code>{active.example}</code>
          </div>

          <div className="pipe-result">
            <span>resultado</span>
            {active.verdict ? (
              <Badge variant={active.verdict}>{active.result}</Badge>
            ) : (
              <b>{active.result}</b>
            )}
          </div>

          <div className="pipe-dots" aria-hidden="true">
            {PIPELINE.map((item, index) => (
              <i key={item.title} className={index === step ? 'active' : ''} />
            ))}
          </div>
        </Reveal>
      </div>
    </SlideFrame>
  )
}

/* -------------------------------------------------------------------------- */
/*  Slide 4 · NumPy                                                           */
/* -------------------------------------------------------------------------- */

function NetworkDiagram({ active }: { active: 'logistic' | 'dnn' }) {
  const inputs = [0.8, 0.25, 0.55, 0.12, 0.92]
  const hidden = [0.25, 0.72, 0.4, 0.88, 0.3, 0.62]

  return (
    <div className="nn-diagram">
      <div className="nn-col">
        <span className="nn-tag">TF-IDF</span>
        <div className="nn-stack">
          {inputs.map((value, index) => (
            <i key={`in-${index}`} style={{ opacity: 0.3 + value * 0.65 }} />
          ))}
        </div>
        <span className="nn-note">1–2 gramas</span>
      </div>

      <div className="nn-link" aria-hidden="true">
        <span />
      </div>

      <div className={cn('nn-col', active === 'logistic' && 'ghost')}>
        <span className="nn-tag">64 × ReLU</span>
        <div className="nn-stack">
          {hidden.map((value, index) => (
            <i key={`h-${index}`} style={{ opacity: 0.3 + value * 0.65 }} />
          ))}
        </div>
        <span className="nn-note">{active === 'dnn' ? '1 camada escondida' : 'não usada'}</span>
      </div>

      <div className="nn-link" aria-hidden="true">
        <span />
      </div>

      <div className="nn-col">
        <span className="nn-tag">σ</span>
        <div className="nn-stack single">
          <i className="nn-out" />
        </div>
        <span className="nn-note">p(ai)</span>
      </div>
    </div>
  )
}

function SigmoidPlayground() {
  const [z, setZ] = useState(0.8)
  const probability = 1 / (1 + Math.exp(-z))
  const width = 280
  const height = 96
  const pad = 8

  const points = useMemo(() => {
    return Array.from({ length: 73 }, (_, index) => {
      const x = -8 + (16 * index) / 72
      const y = 1 / (1 + Math.exp(-x))
      return `${pad + (index / 72) * width},${height - pad - y * (height - 2 * pad)}`
    }).join(' ')
  }, [])

  const dotX = pad + ((z + 8) / 16) * width
  const dotY = height - pad - probability * (height - 2 * pad)

  return (
    <div className="sigmoid">
      <div className="sigmoid-head">
        <div>
          <span className="mini-label">Função sigmóide</span>
          <code>σ(z) = 1 / (1 + e⁻ᶻ)</code>
        </div>
        <div className={cn('sigmoid-readout', probability >= 0.5 ? 'ai' : 'human')}>
          <b>{probability.toFixed(3)}</b>
          <span>{probability >= 0.5 ? 'AI' : 'HUMAN'}</span>
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="sigmoid-chart" role="img" aria-label="Curva sigmóide">
        <line x1={pad} y1={height / 2} x2={width - pad} y2={height / 2} className="sig-mid" />
        <line
          x1={pad + (8 / 16) * width}
          y1={pad}
          x2={pad + (8 / 16) * width}
          y2={height - pad}
          className="sig-zero"
        />
        <polyline points={points} className="sig-curve" />
        <circle cx={dotX} cy={dotY} r="4.5" className="sig-dot" />
      </svg>

      <div className="sigmoid-control">
        <input
          type="range"
          min={-8}
          max={8}
          step={0.1}
          value={z}
          onChange={(event) => setZ(Number(event.target.value))}
          aria-label="Valor de z"
        />
        <span className="mono">z = {z.toFixed(1)}</span>
      </div>
      <p>
        Acima de 0,5 o modelo prevê <b>ai</b>; abaixo, <b>human</b>.
      </p>
    </div>
  )
}

function NumpySlide({ meta, models }: { meta: SlideMeta; models: ModelSummary[] }) {
  const [tab, setTab] = useState<'logistic' | 'dnn'>('logistic')
  const logistic = models.find((model) => model.id === 'numpy_logistic')
  const dnn = models.find((model) => model.id === 'numpy_dnn')

  const selected = tab === 'logistic' ? logistic : dnn
  const code = tab === 'logistic' ? LOGISTIC_CODE : DNN_CODE
  const title = tab === 'logistic' ? 'RegressaoLogistica.fit' : 'RedeNeuralSimples · forward + backward'

  return (
    <SlideFrame meta={meta}>
      <div className="numpy-grid">
        <Reveal className="numpy-left" delay={60}>
          <div className="model-mini-grid">
            <button
              type="button"
              className={cn('model-mini', tab === 'logistic' && 'active')}
              onClick={() => setTab('logistic')}
              aria-pressed={tab === 'logistic'}
            >
              <span className="model-mini-top">
                <Badge variant="tone" tone="teal">
                  NumPy
                </Badge>
                <span>4 001 params</span>
              </span>
              <b>Regressão logística</b>
              <p>TF-IDF de 1–2 gramas, gradiente descendente e L2. A baseline transparente.</p>
              <span className="model-mini-metrics">
                <span>
                  F1 interno <b>{formatMetric(logistic?.metrics.test?.f1)}</b>
                </span>
                <span>
                  F1 externo <b>{formatMetric(logistic?.metrics.external?.f1)}</b>
                </span>
              </span>
            </button>

            <button
              type="button"
              className={cn('model-mini', tab === 'dnn' && 'active')}
              onClick={() => setTab('dnn')}
              aria-pressed={tab === 'dnn'}
            >
              <span className="model-mini-top">
                <Badge variant="tone" tone="cyan">
                  NumPy
                </Badge>
                <span>256 129 params</span>
              </span>
              <b>DNN NumPy</b>
              <p>Uma camada escondida ReLU, saída sigmoide, SGD, L2 e early stopping.</p>
              <span className="model-mini-metrics">
                <span>
                  F1 interno <b>{formatMetric(dnn?.metrics.test?.f1)}</b>
                </span>
                <span>
                  F1 externo <b>{formatMetric(dnn?.metrics.external?.f1)}</b>
                </span>
              </span>
            </button>
          </div>

          <div className="nn-panel">
            <div className="nn-panel-head">
              <MiniLabel>{tab === 'logistic' ? 'Regressão logística' : 'Rede densa · forward'}</MiniLabel>
              <span className="nn-params">{selected?.params ? formatNumber(selected.params) : '—'} pesos</span>
            </div>
            <NetworkDiagram active={tab} />
            <SigmoidPlayground />
          </div>
        </Reveal>

        <Reveal className="numpy-code" delay={140}>
          <div className="code-switch">
            <button
              type="button"
              className={tab === 'logistic' ? 'active' : ''}
              onClick={() => setTab('logistic')}
            >
              Logística
            </button>
            <button type="button" className={tab === 'dnn' ? 'active' : ''} onClick={() => setTab('dnn')}>
              DNN
            </button>
          </div>
          <CodeBlock code={code} title={title} compact />
          <div className="numpy-note">
            <Zap />
            <span>
              Sem scikit-learn nem PyTorch: apenas NumPy, com os gradientes calculados à mão.
            </span>
          </div>
        </Reveal>
      </div>
    </SlideFrame>
  )
}

/* -------------------------------------------------------------------------- */
/*  Slide 5 · PyTorch                                                         */
/* -------------------------------------------------------------------------- */

function PyTorchSlide({ meta, models }: { meta: SlideMeta; models: ModelSummary[] }) {
  const [arch, setArch] = useState<ArchKey>('bilstm')
  const [tab, setTab] = useState<'model' | 'training'>('model')
  const info = ARCH[arch]
  const model = models.find((item) => item.id === `torch_${arch}`)

  return (
    <SlideFrame meta={meta}>
      <div className="torch-grid">
        <Reveal className="torch-left" delay={60}>
          <div className="arch-tabs" role="tablist" aria-label="Arquiteturas PyTorch">
            {(Object.keys(ARCH) as ArchKey[]).map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={arch === key}
                className={cn('arch-tab', arch === key && 'active')}
                onClick={() => setArch(key)}
                data-tone={ARCH[key].tone}
              >
                <span className="arch-tab-dot" />
                <b>{ARCH[key].name}</b>
                <small>{ARCH[key].params}</small>
              </button>
            ))}
          </div>

          <div className="arch-card" data-tone={info.tone}>
            <div className="arch-card-head">
              <div>
                <MiniLabel>{info.family}</MiniLabel>
                <h3>{info.name}</h3>
              </div>
              <span className="arch-params">{info.params} params</span>
            </div>
            <p>{info.description}</p>

            <div className="arch-diagram">
              {info.parts.map((part, index) => (
                <span key={part} className="arch-part">
                  <span className="arch-node">{part}</span>
                  {index < info.parts.length - 1 ? <ArrowRight className="arch-arrow" /> : null}
                </span>
              ))}
            </div>

            <div className="arch-metrics">
              <div>
                <span>F1 interno</span>
                <b>{formatMetric(model?.metrics.test?.f1)}</b>
                <span className="arch-meter">
                  <i style={{ width: `${(model?.metrics.test?.f1 ?? 0) * 100}%` }} />
                </span>
              </div>
              <div>
                <span>F1 externo</span>
                <b>{formatMetric(model?.metrics.external?.f1)}</b>
                <span className="arch-meter">
                  <i style={{ width: `${(model?.metrics.external?.f1 ?? 0) * 100}%` }} />
                </span>
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal className="torch-code" delay={140}>
          <div className="code-switch">
            <button type="button" className={tab === 'model' ? 'active' : ''} onClick={() => setTab('model')}>
              <Code2 /> Arquitectura
            </button>
            <button
              type="button"
              className={tab === 'training' ? 'active' : ''}
              onClick={() => setTab('training')}
            >
              <Gauge /> Treino
            </button>
          </div>
          <CodeBlock
            code={tab === 'model' ? info.code : TRAINING_CODE}
            title={tab === 'model' ? `${info.name} · forward` : 'treinar_e_guardar · ciclo de treino'}
            compact
          />
          <div className="recipe">
            <span>
              <b>BCEWithLogitsLoss</b>
            </span>
            <span>
              <b>AdamW</b> lr 1e-3
            </span>
            <span>
              <b>clip</b> 1.0
            </span>
            <span>
              <b>early stop</b> 5
            </span>
            <span>
              <b>semente</b> 42
            </span>
          </div>
        </Reveal>
      </div>

      <Reveal className="torch-keyline" delay={220}>
        <Sparkles />
        A BiLSTM lidera no teste interno; no dataset2, o Transformer equilibra melhor precisão e recall.
      </Reveal>
    </SlideFrame>
  )
}

/* -------------------------------------------------------------------------- */
/*  Slide 6 · Resultados                                                      */
/* -------------------------------------------------------------------------- */

function ResultsSlide({ meta, models }: { meta: SlideMeta; models: ModelSummary[] }) {
  const internal = useMemo(
    () => [...models].sort((a, b) => (b.metrics.test?.f1 ?? 0) - (a.metrics.test?.f1 ?? 0)),
    [models],
  )
  const external = useMemo(
    () => [...models].sort((a, b) => (b.metrics.external?.f1 ?? 0) - (a.metrics.external?.f1 ?? 0)),
    [models],
  )

  const [source, setSource] = useState<'test' | 'external'>('test')
  const [metric, setMetric] = useState<'f1' | 'accuracy'>('f1')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const ranking = source === 'test' ? internal : external
  const selected = models.find((model) => model.id === selectedId) ?? ranking[0]
  const metrics = selected?.metrics[source]
  const valueFor = (model: ModelSummary) => model.metrics[source]?.[metric] ?? 0

  function switchSource(next: 'test' | 'external') {
    setSource(next)
    const nextRanking = next === 'test' ? internal : external
    if (nextRanking[0]) setSelectedId(nextRanking[0].id)
  }

  return (
    <SlideFrame meta={meta}>
      <div className="results-toolbar">
        <div className="segmented">
          <button
            type="button"
            className={source === 'test' ? 'active' : ''}
            onClick={() => switchSource('test')}
          >
            Teste interno <span>7 974</span>
          </button>
          <button
            type="button"
            className={source === 'external' ? 'active' : ''}
            onClick={() => switchSource('external')}
          >
            Externo <span>93</span>
          </button>
        </div>
        <div className="segmented segmented-sm">
          <button type="button" className={metric === 'f1' ? 'active' : ''} onClick={() => setMetric('f1')}>
            F1
          </button>
          <button
            type="button"
            className={metric === 'accuracy' ? 'active' : ''}
            onClick={() => setMetric('accuracy')}
          >
            Exatidão
          </button>
        </div>
        <span className="results-context">
          {source === 'test' ? 'Divisão estratificada · semente 42' : 'dataset2 do docente · não usado no treino'}
        </span>
      </div>

      <div className="results-grid">
        <Reveal className="rank-panel" delay={80}>
          <div className="rank-head">
            <MiniLabel>{source === 'test' ? 'Ranking no teste interno' : 'Ranking na avaliação externa'}</MiniLabel>
            <span className="rank-order">ordenado por F1</span>
          </div>

          <div className="rank-list">
            {ranking.map((model, index) => (
              <button
                key={model.id}
                type="button"
                className={cn('rank-row', selected?.id === model.id && 'selected')}
                onClick={() => setSelectedId(model.id)}
                data-tone={model.tone}
                aria-pressed={selected?.id === model.id}
              >
                <span className="rank-pos">{index + 1}</span>
                <span className="rank-name">
                  <b>{model.short}</b>
                  <em>{model.framework}</em>
                </span>
                <span className="rank-track">
                  <span className="rank-fill" style={{ width: `${Math.max(2, valueFor(model) * 100)}%` }} />
                </span>
                <span className="rank-value">{formatMetric(valueFor(model))}</span>
                {index === 0 ? <span className="rank-best">melhor</span> : null}
              </button>
            ))}
          </div>

          <p className="rank-note">
            {source === 'test' ? (
              <>
                A <b>BiLSTM</b> lidera com F1 = 0,946; o <b>Transformer</b> fica em segundo com 0,934.
              </>
            ) : (
              <>
                O <b>Transformer</b> lidera com F1 = 0,691. O <b>BoW</b> empata na exatidão (0,731), mas fica em
                segundo por F1 (0,675).
              </>
            )}
          </p>
        </Reveal>

        <Reveal className="result-side" delay={160}>
          <div className="confusion-head">
            <div>
              <MiniLabel>{source === 'test' ? 'Matriz de confusão · teste' : 'Matriz de confusão · externo'}</MiniLabel>
              <h3>{selected?.name}</h3>
            </div>
            <Badge variant="tone" tone={selected?.tone}>
              {selected?.framework}
            </Badge>
          </div>

          <ConfusionMatrix metrics={metrics} />

          <div className="metric-trio">
            <div>
              <span>Precisão</span>
              <b>{formatMetric(metrics?.precision)}</b>
            </div>
            <div>
              <span>Recall</span>
              <b>{formatMetric(metrics?.recall)}</b>
            </div>
            <div>
              <span>F1</span>
              <b>{formatMetric(metrics?.f1)}</b>
            </div>
          </div>

          <div className="fp-fn">
            <div className="fp">
              <b>{metrics ? formatNumber(metrics.fp) : '—'}</b>
              <span>falsos positivos</span>
              <em>humano classificado como IA</em>
            </div>
            <div className="fn">
              <b>{metrics ? formatNumber(metrics.fn) : '—'}</b>
              <span>falsos negativos</span>
              <em>IA classificada como humano</em>
            </div>
          </div>
        </Reveal>
      </div>

      <Reveal className="result-takeaway" delay={240}>
        “O Transformer teve o melhor F1 externo, mas a diferença para o BoW é pequena e o dataset2 contém apenas 93
        textos.”
      </Reveal>
    </SlideFrame>
  )
}

/* -------------------------------------------------------------------------- */
/*  Slide 7 · Conclusão                                                       */
/* -------------------------------------------------------------------------- */

function ConclusionSlide({ meta, models }: { meta: SlideMeta; models: ModelSummary[] }) {
  const bilstm = models.find((model) => model.id === 'torch_bilstm')
  const transformer = models.find((model) => model.id === 'torch_transformer')

  return (
    <SlideFrame meta={meta}>
      <div className="conclusion-grid">
        <Reveal className="conclusion-quote" delay={60}>
          <MiniLabel>Conclusão</MiniLabel>
          <p>O melhor modelo depende do contexto de avaliação.</p>
          <div className="conclusion-numbers">
            <div>
              <span>Interno · {bilstm?.short ?? 'BiLSTM'}</span>
              <b>{formatMetric(bilstm?.metrics.test?.f1)}</b>
            </div>
            <div>
              <span>Externo · {transformer?.short ?? 'Transformer'}</span>
              <b>{formatMetric(transformer?.metrics.external?.f1)}</b>
            </div>
          </div>
        </Reveal>

        <div className="limitation-list">
          <Reveal className="limitation" delay={120}>
            <span className="limitation-icon">
              <Globe2 />
            </span>
            <div>
              <b>Sensibilidade ao domínio</b>
              <p>
                Os resultados caem quando os textos vêm de outra origem. O estilo aprendido no corpus de treino não
                cobre todos os domínios.
              </p>
            </div>
          </Reveal>
          <Reveal className="limitation" delay={180}>
            <span className="limitation-icon">
              <Ruler />
            </span>
            <div>
              <b>Amostra externa pequena</b>
              <p>
                O dataset2 tem 93 exemplos. Diferenças curtas entre modelos podem variar com outra amostra ou outro
                domínio.
              </p>
            </div>
          </Reveal>
          <Reveal className="limitation" delay={240}>
            <span className="limitation-icon">
              <ShieldAlert />
            </span>
            <div>
              <b>Não é prova de autoria</b>
              <p>
                O classificador é apoio experimental: deve ser usado como sinal adicional, nunca como prova isolada.
              </p>
            </div>
          </Reveal>
        </div>
      </div>

      <Reveal className="conclusion-next" delay={300}>
        <MiniLabel>Próximos passos</MiniLabel>
        <div className="next-chips">
          <span>validar em mais domínios</span>
          <span>aumentar o conjunto externo</span>
          <span>calibrar o limiar</span>
          <span>combinar modelos</span>
        </div>
      </Reveal>
    </SlideFrame>
  )
}

/* -------------------------------------------------------------------------- */
/*  Slide 8 · Perguntas                                                       */
/* -------------------------------------------------------------------------- */

const PROJECT_LINKS = [
  { to: '/modelos', icon: Layers, title: 'Modelos', text: 'métricas e artefactos' },
  { to: '/comparar', icon: GitCompareArrows, title: 'Comparar', text: 'lado a lado' },
  { to: '/classificador', icon: FlaskConical, title: 'Classificador', text: 'experimentar em tempo real' },
  { to: '/notebooks', icon: BookOpen, title: 'Notebooks', text: 'percursos guiados' },
  { to: '/documentacao', icon: FileText, title: 'Documentação', text: 'relatório e guias' },
  { to: '/dados', icon: Database, title: 'Datasets', text: 'grelha interactiva' },
]

function QuestionsSlide({
  meta,
  team,
  onRestart,
}: {
  meta: SlideMeta
  team: string[]
  onRestart: () => void
}) {
  return (
    <SlideFrame meta={meta}>
      <div className="questions-grid">
        <Reveal className="thanks" delay={60}>
          <MiniLabel>Fim da apresentação</MiniLabel>
          <h2>Perguntas?</h2>
          <p>Obrigado pela atenção.</p>
          <div className="team-list">
            {team.map((name) => (
              <span key={name}>{name}</span>
            ))}
          </div>
          <button type="button" className="btn btn-outline" onClick={onRestart}>
            <RotateCcw /> Rever desde o início
          </button>
        </Reveal>

        <Reveal className="qa-links" delay={140}>
          <MiniLabel>Explorar o projecto</MiniLabel>
          <div className="qa-link-grid">
            {PROJECT_LINKS.map((item) => {
              const Icon = item.icon
              return (
                <Link key={item.to} to={item.to} className="qa-link">
                  <Icon />
                  <span>
                    <b>{item.title}</b>
                    <em>{item.text}</em>
                  </span>
                  <ArrowUpRight />
                </Link>
              )
            })}
          </div>
        </Reveal>
      </div>

      <Reveal className="glossary" delay={220}>
        <div>
          <b>F1</b>
          <span>média harmónica de precisão e recall</span>
        </div>
        <div>
          <b>Falso positivo</b>
          <span>texto humano classificado como IA</span>
        </div>
        <div>
          <b>Falso negativo</b>
          <span>texto de IA classificado como humano</span>
        </div>
      </Reveal>
    </SlideFrame>
  )
}

/* -------------------------------------------------------------------------- */
/*  Página                                                                    */
/* -------------------------------------------------------------------------- */

export function PresentationPage() {
  const deckRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const transitionRef = useRef<HTMLDivElement>(null)
  const indexRef = useRef(0)
  const { data, error, loading, reload } = useAsync(() => api.overview())
  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState<'forward' | 'backward'>('forward')
  const [transition, setTransition] = useState<SlideTransition>(() => {
    try {
      const saved = window.localStorage.getItem(TRANSITION_KEY)
      if (TRANSITIONS.some((item) => item.id === saved)) return saved as SlideTransition
    } catch {
      /* localStorage indisponível */
    }
    return 'transformer'
  })
  const [transitionOpen, setTransitionOpen] = useState(false)
  const [notesOpen, setNotesOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [running, setRunning] = useState(true)

  const meta = SLIDES[index]
  const models = data?.models ?? []
  const team = data?.project.team ?? []

  const go = useCallback((next: number) => {
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, next))
    setDirection(clamped >= indexRef.current ? 'forward' : 'backward')
    indexRef.current = clamped
    setIndex(clamped)
  }, [])

  useEffect(() => {
    indexRef.current = index
    stageRef.current?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [index])

  useEffect(() => {
    try {
      window.localStorage.setItem(TRANSITION_KEY, transition)
    } catch {
      /* localStorage indisponível */
    }
  }, [transition])

  useEffect(() => {
    if (!transitionOpen) return
    function onDown(event: MouseEvent) {
      if (!transitionRef.current?.contains(event.target as Node)) {
        setTransitionOpen(false)
      }
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [transitionOpen])

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else {
        await deckRef.current?.requestFullscreen()
      }
    } catch {
      /* O browser pode bloquear o pedido; ignorar. */
    }
  }, [])

  useEffect(() => {
    function onFullscreenChange() {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }
    document.addEventListener('fullscreenchange', onFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange)
  }, [])

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000)
    return () => window.clearInterval(timer)
  }, [running])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null
      const tag = target?.tagName
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return

      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowDown':
        case 'PageDown':
        case ' ':
          event.preventDefault()
          go(indexRef.current + 1)
          break
        case 'ArrowLeft':
        case 'ArrowUp':
        case 'PageUp':
          event.preventDefault()
          go(indexRef.current - 1)
          break
        case 'Home':
          event.preventDefault()
          go(0)
          break
        case 'End':
          event.preventDefault()
          go(SLIDES.length - 1)
          break
        case 'f':
        case 'F':
          event.preventDefault()
          void toggleFullscreen()
          break
        case 'n':
        case 'N':
          event.preventDefault()
          setNotesOpen((value) => !value)
          break
        case 't':
        case 'T': {
          event.preventDefault()
          const current = TRANSITIONS.findIndex((item) => item.id === transition)
          const next = TRANSITIONS[(current + 1) % TRANSITIONS.length]
          setTransition(next.id)
          break
        }
        case '?':
          event.preventDefault()
          setHelpOpen((value) => !value)
          break
        case 'Escape':
          setHelpOpen(false)
          setTransitionOpen(false)
          break
        default:
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggleFullscreen, go, transition])

  const elapsed = formatClock(seconds)
  const remaining = TOTAL_SECONDS - seconds
  const overTime = remaining < 0
  const progress = ((index + 1) / SLIDES.length) * 100

  function resetTimer() {
    setSeconds(0)
    setRunning(true)
  }

  function renderSlide() {
    switch (meta.id) {
      case 'capa':
        return <CoverSlide meta={meta} onStart={() => go(1)} />
      case 'contexto':
        return <ContextSlide meta={meta} />
      case 'dados':
        return <DataSlide meta={meta} />
      case 'pipeline':
        return <PipelineSlide meta={meta} />
      case 'numpy':
        return <NumpySlide meta={meta} models={models} />
      case 'pytorch':
        return <PyTorchSlide meta={meta} models={models} />
      case 'resultados':
        return <ResultsSlide meta={meta} models={models} />
      case 'conclusao':
        return <ConclusionSlide meta={meta} models={models} />
      case 'perguntas':
        return <QuestionsSlide meta={meta} team={team} onRestart={() => go(0)} />
      default:
        return null
    }
  }

  return (
    <div className="deck-page">
      <section className="deck" ref={deckRef} aria-label="Apresentação interactiva">
        <div className="deck-aurora" aria-hidden="true">
          <i />
          <i />
        </div>

        <header className="deck-bar">
          <div className="deck-brand">
            <span className="deck-brand-mark">
              <PresentationIcon />
            </span>
            <span className="deck-brand-copy">
              <b>DetectAI</b>
              <em>Apresentação interactiva</em>
            </span>
          </div>

          <div className="deck-bar-center">
            <span className="deck-current">
              <i />
              {meta.nav}
            </span>
          </div>

          <div className="deck-tools">
            <div className={cn('deck-timer', overTime && 'over')}>
              <Timer />
              <span className="deck-time mono">{elapsed}</span>
              <span className="deck-time-total">/ 15:00</span>
              <button
                type="button"
                className="deck-mini"
                onClick={() => setRunning((value) => !value)}
                aria-label={running ? 'Pausar contagem' : 'Retomar contagem'}
                title={running ? 'Pausar contagem' : 'Retomar contagem'}
              >
                {running ? <Pause /> : <Play />}
              </button>
              <button
                type="button"
                className="deck-mini"
                onClick={resetTimer}
                aria-label="Reiniciar contagem"
                title="Reiniciar contagem"
              >
                <RotateCcw />
              </button>
            </div>

            <div className="deck-transition" ref={transitionRef}>
              <button
                type="button"
                className={cn('deck-tool', transitionOpen && 'active')}
                onClick={() => setTransitionOpen((value) => !value)}
                aria-haspopup="menu"
                aria-expanded={transitionOpen}
                aria-label="Estilo de transição dos slides"
                title="Estilo de transição (T)"
              >
                <Wand2 />
                <span>Transição</span>
              </button>
              {transitionOpen ? (
                <div className="deck-transition-menu" role="menu" aria-label="Estilo de transição">
                  <span className="deck-transition-title">Transição dos slides</span>
                  {TRANSITIONS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={transition === item.id}
                      className={cn('deck-transition-option', transition === item.id && 'active')}
                      onClick={() => {
                        setTransition(item.id)
                        setTransitionOpen(false)
                      }}
                    >
                      <span className="deck-transition-swatch" data-variant={item.id} aria-hidden="true" />
                      <span className="deck-transition-copy">
                        <b>{item.label}</b>
                        <em>{item.hint}</em>
                      </span>
                      {transition === item.id ? <Check /> : null}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <button
              type="button"
              className={cn('deck-tool', notesOpen && 'active')}
              onClick={() => setNotesOpen((value) => !value)}
              aria-pressed={notesOpen}
              aria-label="Notas do orador"
              title="Notas do orador (N)"
            >
              <StickyNote />
              <span>Notas</span>
            </button>
            <button
              type="button"
              className="deck-tool"
              onClick={() => void toggleFullscreen()}
              aria-label={isFullscreen ? 'Sair do ecrã inteiro' : 'Ecrã inteiro'}
              title="Ecrã inteiro (F)"
            >
              {isFullscreen ? <Minimize2 /> : <Maximize2 />}
              <span>{isFullscreen ? 'Sair' : 'Ecrã inteiro'}</span>
            </button>
            <button
              type="button"
              className="deck-tool deck-tool-icon"
              onClick={() => setHelpOpen(true)}
              aria-label="Atalhos de teclado"
              title="Atalhos de teclado (?)"
            >
              <CircleHelp />
            </button>
          </div>
        </header>

        <div className="deck-progress" aria-hidden="true">
          <span style={{ width: `${progress}%` }} />
        </div>

        <div className="deck-stage" aria-live="polite" ref={stageRef}>
          {loading ? (
            <div className="deck-state">
              <LoadingBlock rows={5} />
            </div>
          ) : error ? (
            <div className="deck-state">
              <ErrorState message={error} onRetry={reload} />
            </div>
          ) : (
            <div
              key={`${meta.id}-${transition}`}
              className={cn(
                'deck-motion',
                `motion-${transition}`,
                direction === 'backward' && 'is-backward',
              )}
            >
              {renderSlide()}
            </div>
          )}
        </div>

        <footer className="deck-foot">
          <button
            type="button"
            className="deck-nav"
            onClick={() => go(index - 1)}
            disabled={index === 0}
            aria-label="Slide anterior"
          >
            <ChevronLeft />
          </button>

          <div className="deck-dots" role="tablist" aria-label="Slides da apresentação">
            {SLIDES.map((slide, slideIndex) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                className={cn('deck-dot', slideIndex === index && 'active')}
                onClick={() => go(slideIndex)}
                aria-selected={slideIndex === index}
                aria-label={`Ir para ${slide.nav}`}
                title={`${String(slideIndex + 1).padStart(2, '0')} · ${slide.nav}`}
              >
                <span className="deck-dot-num">{String(slideIndex + 1).padStart(2, '0')}</span>
                <span className="deck-dot-name">{slide.nav}</span>
              </button>
            ))}
          </div>

          <div className="deck-foot-meta">
            <span className="deck-count">
              {String(index + 1).padStart(2, '0')} <i>/</i> {String(SLIDES.length).padStart(2, '0')}
            </span>
            <span className={cn('deck-remaining', overTime && 'over')}>
              {overTime
                ? `+${formatClock(Math.abs(remaining))}`
                : `${formatClock(remaining)} restantes`}
            </span>
          </div>

          <button
            type="button"
            className="deck-nav"
            onClick={() => go(index + 1)}
            disabled={index === SLIDES.length - 1}
            aria-label="Slide seguinte"
          >
            <ChevronRight />
          </button>
        </footer>

        {notesOpen ? (
          <aside className="deck-notes" aria-label="Notas do orador">
            <div className="deck-notes-head">
              <span className="eyebrow accent">Notas do orador</span>
              <button type="button" className="icon-btn" onClick={() => setNotesOpen(false)} aria-label="Fechar notas">
                <X />
              </button>
            </div>
            <h3>{meta.title}</h3>
            <div className="notes-time">
              <Clock3 /> {meta.time} · slide {index + 1} de {SLIDES.length}
            </div>

            <div className="notes-block">
              <b>O que dizer</b>
              <ul>
                {meta.notes.say.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>

            {meta.notes.phrase ? (
              <blockquote className="notes-phrase">“{meta.notes.phrase.replace(/^“|”$/g, '')}”</blockquote>
            ) : null}

            {meta.notes.tip ? (
              <div className="notes-tip">
                <Sparkles />
                <span>{meta.notes.tip}</span>
              </div>
            ) : null}
          </aside>
        ) : null}

        {helpOpen ? (
          <div className="deck-help-layer" onMouseDown={() => setHelpOpen(false)}>
            <div className="deck-help" onMouseDown={(event) => event.stopPropagation()} role="dialog" aria-modal="true">
              <div className="deck-help-head">
                <span className="eyebrow accent">Atalhos</span>
                <button type="button" className="icon-btn" onClick={() => setHelpOpen(false)} aria-label="Fechar atalhos">
                  <X />
                </button>
              </div>
              <div className="help-grid">
                <span>
                  <kbd>←</kbd> <kbd>→</kbd> navegar
                </span>
                <span>
                  <kbd>espaço</kbd> avançar
                </span>
                <span>
                  <kbd>Home</kbd> <kbd>End</kbd> início / fim
                </span>
                <span>
                  <kbd>N</kbd> notas do orador
                </span>
                <span>
                  <kbd>T</kbd> transição dos slides
                </span>
                <span>
                  <kbd>F</kbd> ecrã inteiro
                </span>
                <span>
                  <kbd>?</kbd> esta ajuda
                </span>
              </div>
              <p>
                A apresentação segue o guia de 15 minutos: contexto, dados, pipeline, modelos NumPy e PyTorch,
                resultados, limitações e perguntas.
              </p>
              <div className="help-links">
                <Link to="/sobre" onClick={() => setHelpOpen(false)}>
                  <Expand /> Sobre o projecto
                </Link>
                <Link to="/documentacao" onClick={() => setHelpOpen(false)}>
                  <FileText /> Abrir documentação
                </Link>
              </div>
            </div>
          </div>
        ) : null}
      </section>

      <p className="deck-hint">
        <Keyboard /> Use as setas ou o espaço para navegar. <kbd>N</kbd> notas · <kbd>T</kbd> transição ·{' '}
        <kbd>F</kbd> ecrã inteiro · <kbd>?</kbd> atalhos.
      </p>
    </div>
  )
}
