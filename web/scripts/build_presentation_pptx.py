"""Gera a versão PowerPoint do deck interactivo /apresentacao.

Usa python-pptx (instalado globalmente) e escreve o ficheiro em
trabalho/apresentacao_detectai.pptx. O conteúdo espelha os nove slides
de Presentation.tsx, incluindo notas do orador e métricas reais.
"""

from __future__ import annotations

import math
import os
from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_CONNECTOR, MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt

# ---------------------------------------------------------------------------
# Configuração
# ---------------------------------------------------------------------------

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "apresentacao_detectai.pptx"

SW, SH = 13.333, 7.5
ML, MR = 0.62, 0.62
CONTENT_TOP = 1.95
FOOTER_Y = 7.04

# Paleta do tema nocturno da aplicação
BG = "12110F"
SURFACE = "1C1A16"
SURFACE2 = "24211C"
SURFACE3 = "2D2922"
INK = "F4EEE2"
MUTED = "9F9687"
FAINT = "756D61"
LINE = "302B24"
LINE_STRONG = "453E33"

TEAL = "6FCFC2"
TEAL_DARK = "D5F1EA"
TEAL_SOFT = "173A36"
ACCENT_CONTRAST = "082B28"
AMBER = "E0A458"
AMBER_SOFT = "3A2B16"
DANGER = "E58B7F"
DANGER_SOFT = "3A1F1B"
SUCCESS = "6CCB96"
INDIGO = "9AA9BD"
ROSE = "D99197"
CYAN = "79BCCC"
CYAN_SOFT = "18343B"

CODE_BG = "0F0E0C"
CODE_INK = "F4EEE2"
CODE_COMMENT = "EDBA77"
CODE_KEYWORD = "6FCFC2"

FONT_DISPLAY = "Georgia"
FONT_BODY = "Calibri"
FONT_MONO = "Consolas"

prs = Presentation()
prs.slide_width = Inches(SW)
prs.slide_height = Inches(SH)
blank = prs.slide_layouts[6]

prs.core_properties.title = "Humano ou IA? — Apresentação DetectAI"
prs.core_properties.subject = "Distinção entre textos humanos e gerados por IA — Grupo nº 4"
prs.core_properties.author = "Grupo nº 4 · Aprendizagem Profunda"
prs.core_properties.keywords = "Deep Learning, NLP, Transformer, BiLSTM, F1"


# ---------------------------------------------------------------------------
# Utilitários
# ---------------------------------------------------------------------------


def rgb(value: str) -> RGBColor:
    return RGBColor.from_string(value.lstrip("#"))


def nbsp_indent(line: str) -> str:
    count = len(line) - len(line.lstrip(" "))
    return "\u00a0" * count + line[count:] if count else line


def add_rect(slide, x, y, w, h, fill, line=None, rounded=True, line_w=0.8):
    kind = MSO_SHAPE.ROUNDED_RECTANGLE if rounded else MSO_SHAPE.RECTANGLE
    shape = slide.shapes.add_shape(kind, Inches(x), Inches(y), Inches(w), Inches(h))
    shape.fill.solid()
    shape.fill.fore_color.rgb = rgb(fill)
    if line:
        shape.line.color.rgb = rgb(line)
        shape.line.width = Pt(line_w)
    else:
        shape.line.fill.background()
    return shape


def add_oval(slide, x, y, w, h, fill, line=None, line_w=1.0):
    shape = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x), Inches(y), Inches(w), Inches(h))
    shape.fill.solid()
    shape.fill.fore_color.rgb = rgb(fill)
    if line:
        shape.line.color.rgb = rgb(line)
        shape.line.width = Pt(line_w)
    else:
        shape.line.fill.background()
    return shape


def add_text(
    slide,
    x,
    y,
    w,
    h,
    text,
    size=13,
    color=INK,
    bold=False,
    italic=False,
    font=FONT_BODY,
    align=PP_ALIGN.LEFT,
    anchor=MSO_ANCHOR.TOP,
    margin=0.02,
    line_spacing=1.05,
):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame
    tf.clear()
    tf.word_wrap = True
    tf.margin_left = Inches(margin)
    tf.margin_right = Inches(margin)
    tf.margin_top = Inches(margin)
    tf.margin_bottom = Inches(margin)
    tf.vertical_anchor = anchor
    p = tf.paragraphs[0]
    p.alignment = align
    p.line_spacing = line_spacing
    p.space_after = Pt(0)
    r = p.add_run()
    r.text = text
    r.font.name = font
    r.font.size = Pt(size)
    r.font.bold = bold
    r.font.italic = italic
    r.font.color.rgb = rgb(color)
    return box


def add_lines(slide, x, y, w, h, lines, size=12, color=INK, font=FONT_BODY,
              line_spacing=1.08, margin=0.02, align=PP_ALIGN.LEFT):
    """Cada item pode ser str ou tuplo (texto, cor, negrito)."""
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame
    tf.clear()
    tf.word_wrap = True
    tf.margin_left = Inches(margin)
    tf.margin_right = Inches(margin)
    tf.margin_top = Inches(margin)
    tf.margin_bottom = Inches(margin)
    for i, item in enumerate(lines):
        text, item_color, item_bold = (
            (item, color, False) if isinstance(item, str) else item
        )
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = line_spacing
        p.space_after = Pt(2)
        r = p.add_run()
        r.text = text
        r.font.name = font
        r.font.size = Pt(size)
        r.font.bold = item_bold
        r.font.color.rgb = rgb(item_color)
    return box


def add_badge(slide, x, y, w, h, text, fill=TEAL_SOFT, color=TEAL, size=9,
              font=FONT_BODY):
    add_rect(slide, x, y, w, h, fill, rounded=True)
    add_text(slide, x, y, w, h, text, size=size, color=color, bold=True,
             font=font, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE,
             margin=0, line_spacing=1.0)


def add_panel(slide, x, y, w, h, label=None, fill=SURFACE, accent=None):
    add_rect(slide, x, y, w, h, fill, line=LINE, rounded=True)
    if accent:
        add_rect(slide, x, y, 0.07, h, accent, rounded=False)
    if label:
        add_text(slide, x + 0.22, y + 0.14, w - 0.4, 0.28, label.upper(),
                 size=9.5, color=accent or MUTED, bold=True)
    return x + 0.22, y + (0.5 if label else 0.18), w - 0.44


def add_connector(slide, x1, y1, x2, y2, color=LINE_STRONG, width=1.2):
    line = slide.shapes.add_connector(
        MSO_CONNECTOR.STRAIGHT, Inches(x1), Inches(y1), Inches(x2), Inches(y2)
    )
    line.line.color.rgb = rgb(color)
    line.line.width = Pt(width)
    return line


def add_header(slide, index, section, kicker, title, lead):
    # barra de progresso
    add_rect(slide, 0, 0, SW, 0.09, SURFACE3, rounded=False)
    add_rect(slide, 0, 0, SW * index / 9, 0.09, TEAL, rounded=False)

    # marca e identificação
    add_rect(slide, ML, 0.25, 0.3, 0.3, TEAL, rounded=True)
    add_text(slide, ML, 0.25, 0.3, 0.3, "D", size=12, color=ACCENT_CONTRAST, bold=True,
             font=FONT_DISPLAY, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE,
             margin=0, line_spacing=1.0)
    add_text(slide, ML + 0.4, 0.25, 4.6, 0.3, "DetectAI · Apresentação interactiva",
             size=10, color=MUTED, bold=True, anchor=MSO_ANCHOR.MIDDLE, margin=0)
    add_text(slide, SW - MR - 3.2, 0.25, 3.2, 0.3, section.upper(),
             size=10, color=TEAL, bold=True, align=PP_ALIGN.RIGHT,
             anchor=MSO_ANCHOR.MIDDLE, margin=0)

    add_text(slide, ML, 0.68, 11.8, 0.25, kicker.upper(), size=9.5, color=TEAL,
             bold=True, margin=0)
    add_text(slide, ML, 0.94, 12.0, 0.55, title, size=27, color=INK, bold=True,
             font=FONT_DISPLAY, margin=0, line_spacing=1.0)
    add_text(slide, ML, 1.53, 12.0, 0.34, lead, size=12.5, color=MUTED, margin=0)


def add_footer(slide, index, section):
    add_connector(slide, ML, FOOTER_Y, SW - MR, FOOTER_Y, LINE, 0.8)
    add_text(slide, ML, FOOTER_Y + 0.08, 4.5, 0.24,
             "Grupo nº 4 · Aprendizagem Profunda", size=8.5, color=FAINT, margin=0)
    add_text(slide, SW / 2 - 1.0, FOOTER_Y + 0.08, 2.0, 0.24,
             f"{index:02d} / 09", size=8.5, color=FAINT, bold=True,
             align=PP_ALIGN.CENTER, margin=0)
    add_text(slide, SW - MR - 3.0, FOOTER_Y + 0.08, 3.0, 0.24,
             f"{section}", size=8.5, color=FAINT,
             align=PP_ALIGN.RIGHT, margin=0)


def set_notes(slide, bullets, phrase=None, tip=None):
    parts = ["O que dizer"]
    parts.extend(f"• {b}" for b in bullets)
    if phrase:
        parts.extend(["", "Frase", phrase])
    if tip:
        parts.extend(["", "Dica", tip])
    slide.notes_slide.notes_text_frame.text = "\n".join(parts)


def add_code_block(slide, x, y, w, h, title, lines, size=8.6):
    add_rect(slide, x, y, w, h, CODE_BG, line=LINE, rounded=True)
    add_text(slide, x + 0.16, y + 0.1, w - 0.32, 0.26, title, size=9.5,
             color=CODE_KEYWORD, bold=True, font=FONT_MONO, margin=0)
    top = y + 0.42
    box = slide.shapes.add_textbox(Inches(x + 0.16), Inches(top),
                                   Inches(w - 0.32), Inches(h - 0.54))
    tf = box.text_frame
    tf.clear()
    tf.word_wrap = False
    tf.margin_left = Inches(0)
    tf.margin_right = Inches(0)
    tf.margin_top = Inches(0)
    tf.margin_bottom = Inches(0)
    for i, raw in enumerate(lines):
        line = nbsp_indent(raw)
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.line_spacing = 1.02
        p.space_after = Pt(0.5)
        if "#" in line:
            code_part, comment = line.split("#", 1)
            r1 = p.add_run()
            r1.text = code_part
            r1.font.name = FONT_MONO
            r1.font.size = Pt(size)
            r1.font.color.rgb = rgb(CODE_INK)
            r2 = p.add_run()
            r2.text = "#" + comment
            r2.font.name = FONT_MONO
            r2.font.size = Pt(size)
            r2.font.italic = True
            r2.font.color.rgb = rgb(CODE_COMMENT)
        else:
            r = p.add_run()
            r.text = line
            r.font.name = FONT_MONO
            r.font.size = Pt(size)
            r.font.color.rgb = rgb(CODE_INK)
    return box


# ---------------------------------------------------------------------------
# Conteúdo dos slides
# ---------------------------------------------------------------------------

LOGISTIC_CODE = [
    "class RegressaoLogistica:",
    "    def fit(self, X, y):",
    "        self.w = rng.normal(0, 0.01, X.shape[1])",
    "        self.b = 0.0",
    "        for _ in range(self.epochs):",
    "            prob = sigmoid(X @ self.w + self.b)",
    "            erro = prob - y",
    "            # gradiente com regularização L2",
    "            self.w -= self.lr * ((X.T @ erro) / len(X) + self.l2 * self.w)",
    "            self.b -= self.lr * erro.mean()",
    "        return self",
]

DNN_CODE = [
    "def forward(self, X, treino=False):",
    "    self.z1 = self.camada1.forward(X)",
    "    self.a1 = np.maximum(0, self.z1)      # ReLU",
    "    self.z2 = self.camada2.forward(self.a1)",
    "    return sigmoid(self.z2).ravel()",
    "",
    "# backward de uma época",
    "grad = (prob - y).reshape(-1, 1)",
    "grad = self.camada2.backward(grad, self.lr, self.l2)",
    "grad *= (self.z1 > 0)                    # derivada da ReLU",
    "self.camada1.backward(grad, self.lr, self.l2)",
]

BILSTM_CODE = [
    "class ClassificadorBiLSTM(nn.Module):",
    "    def __init__(self, tamanho_vocab, dim_embedding=64,",
    "                 dim_escondida=64):",
    "        super().__init__()",
    "        self.embedding = nn.Embedding(tamanho_vocab, dim_embedding,",
    "                                      padding_idx=0)",
    "        self.lstm = nn.LSTM(dim_embedding, dim_escondida,",
    "                            num_layers=2, batch_first=True,",
    "                            bidirectional=True, dropout=0.2)",
    "        self.classificador = nn.Sequential(",
    "            nn.Dropout(0.3), nn.Linear(dim_escondida * 2, 1))",
]

TRAINING_CODE = [
    "otimizador = torch.optim.AdamW(modelo.parameters(), lr=1e-3,",
    "                               weight_decay=1e-4)",
    "perda_fn = nn.BCEWithLogitsLoss()",
    "",
    "for epoca in range(epocas):",
    "    modelo.train()",
    "    for textos, labels in loader_treino:",
    "        otimizador.zero_grad()",
    "        logits = modelo(textos.to(dispositivo))",
    "        perda = perda_fn(logits, labels.to(dispositivo))",
    "        perda.backward()",
    "        torch.nn.utils.clip_grad_norm_(modelo.parameters(), 1.0)",
    "        otimizador.step()",
    "    # validação: guarda os melhores pesos",
    "    # early stopping após 5 épocas sem melhoria",
]


# ---------------------------------------------------------------------------
# Slide 1 — Capa
# ---------------------------------------------------------------------------

slide = prs.slides.add_slide(blank)
add_rect(slide, 0, 0, SW, SH, BG, rounded=False)
add_rect(slide, 0, 0, SW, 0.09, TEAL, rounded=False)
add_text(slide, ML, 0.28, 5, 0.3, "DetectAI · Apresentação interactiva",
         size=10, color=TEAL, bold=True, margin=0)
add_text(slide, SW - MR - 4.6, 0.28, 4.6, 0.3,
         "UNIVERSIDADE KATYAVALA BWILA · GRUPO Nº 4", size=9.5, color=MUTED,
         bold=True, align=PP_ALIGN.RIGHT, margin=0)

add_text(slide, ML, 0.95, 11.8, 0.3, "APRENDIZAGEM PROFUNDA · GRUPO Nº 4",
         size=11, color=TEAL, bold=True, margin=0)
add_text(slide, ML, 1.28, 12.0, 1.0, "Humano ou IA?", size=48, color=INK,
         bold=True, font=FONT_DISPLAY, margin=0)
add_text(slide, ML, 2.28, 11.4, 0.4,
         "Classificação binária de textos em inglês com modelos NumPy e PyTorch.",
         size=14.5, color=MUTED, margin=0)

# cartões de exemplo
cw, ch = 5.78, 2.1
for x, tone, badge, name in ((ML, TEAL, "human", "Carta de motivação"),
                             (6.92, AMBER, "ai", "Relatório técnico")):
    add_rect(slide, x, 2.92, cw, ch, SURFACE, line=LINE, rounded=True)
    add_rect(slide, x, 2.92, 0.07, ch, tone, rounded=False)
    add_badge(slide, x + 0.22, 3.1, 0.82, 0.3, badge,
              fill=TEAL_SOFT if tone == TEAL else AMBER_SOFT,
              color=tone, size=9.5)
    add_text(slide, x + 1.15, 3.1, cw - 1.4, 0.3, name, size=11.5,
             color=INK, bold=True, anchor=MSO_ANCHOR.MIDDLE, margin=0)
    quote = (
        "“The experiment failed twice before we found the leak. In hindsight, "
        "the second attempt taught us more than the first.”"
        if tone == TEAL else
        "“The experiment encountered two initial setbacks before the leak was "
        "successfully identified. Ultimately, the second iteration provided "
        "valuable insights.”"
    )
    add_text(slide, x + 0.24, 3.5, cw - 0.48, 0.78, quote, size=11.2,
             color=INK, font=FONT_DISPLAY, italic=True, line_spacing=1.1)
    signals = ("experiência · voz pessoal · ritmo irregular"
               if tone == TEAL else "formal · estrutura paralela · generalização")
    add_text(slide, x + 0.24, 4.45, cw - 0.48, 0.35, signals, size=9.5,
             color=tone, bold=True, margin=0)

add_text(slide, 6.46, 3.82, 0.42, 0.3, "modelo →", size=8.5, color=FAINT,
         align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, margin=0)

tiles = [
    ("53 152", "exemplos de treino", TEAL),
    ("5", "modelos comparados", INDIGO),
    ("2", "avaliações independentes", AMBER),
    ("12 min", "de vídeo", ROSE),
]
tw = (SW - 2 * ML - 3 * 0.16) / 4
for i, (value, label, tone) in enumerate(tiles):
    x = ML + i * (tw + 0.16)
    add_rect(slide, x, 5.32, tw, 1.02, SURFACE2, line=LINE, rounded=True)
    add_text(slide, x + 0.1, 5.44, tw - 0.2, 0.38, value, size=23, color=tone,
             bold=True, font=FONT_DISPLAY, align=PP_ALIGN.CENTER, margin=0)
    add_text(slide, x + 0.08, 5.88, tw - 0.16, 0.3, label.upper(), size=8.5,
             color=MUTED, bold=True, align=PP_ALIGN.CENTER, margin=0)

add_badge(slide, ML, 6.12, 2.5, 0.38, "Começar apresentação →",
          TEAL, ACCENT_CONTRAST, 10)
add_text(slide, ML, 6.62, 8.0, 0.3,
         "← → ou espaço · F ecrã inteiro", size=9, color=FAINT, margin=0)
add_text(slide, SW - MR - 4.0, 6.62, 4.0, 0.3,
         "Universidade Katyavala Bwila · Grupo nº 4", size=9, color=FAINT,
         align=PP_ALIGN.RIGHT, margin=0)
set_notes(
    slide,
    [
        "Cumprimentar e apresentar o grupo.",
        "Enquadrar a sessão: 12 minutos, nove slides, do problema aos resultados.",
        "Esta é uma gravação: falar para a câmara, sem pausas para perguntas.",
    ],
    "A pergunta central: conseguimos distinguir texto humano de texto gerado por IA?",
    "Começar pelo problema, não pelos modelos.",
)


# ---------------------------------------------------------------------------
# Slide 2 — Contexto
# ---------------------------------------------------------------------------

slide = prs.slides.add_slide(blank)
add_rect(slide, 0, 0, SW, SH, BG, rounded=False)
add_header(slide, 2, "Contexto", "01 · Contexto e objetivo",
           "Duas classes, uma decisão binária",
           "Distinguir textos humanos (human) de textos gerados por IA (ai).")

x, y, w = add_panel(slide, ML, CONTENT_TOP, SW - ML - MR, 1.12,
                    "Objectivo em uma frase", SURFACE, TEAL)
add_text(slide, x + 0.25, y - 0.02, w - 0.9, 0.62,
         "“O objetivo é avaliar se modelos treinados com exemplos rotulados "
         "conseguem separar textos humanos de textos gerados por IA.”",
         size=15, color=INK, font=FONT_DISPLAY, italic=True, line_spacing=1.05)

classes = [
    (ML, TEAL, TEAL_SOFT, "human", "Texto humano",
     "Escrito por uma pessoa: experiência concreta, hesitações naturais e variação de ritmo entre frases.",
     "voz pessoal · exemplos concretos · assimetria"),
    (6.92, AMBER, AMBER_SOFT, "ai", "Texto gerado",
     "Produzido por um modelo: estrutura regular, formulações genéricas e transições muito previsíveis.",
     "formalidade · paralelismo · generalização"),
]
for x0, tone, soft, badge, name, desc, signals in classes:
    add_rect(slide, x0, 3.28, 5.78, 2.32, SURFACE, line=LINE, rounded=True)
    add_rect(slide, x0, 3.28, 5.78, 0.08, tone, rounded=False)
    add_badge(slide, x0 + 0.24, 3.5, 0.9, 0.32, badge, soft, tone, 10)
    add_text(slide, x0 + 1.28, 3.48, 4.2, 0.36, name, size=16, bold=True,
             font=FONT_DISPLAY, color=INK, margin=0)
    add_text(slide, x0 + 0.26, 3.98, 5.25, 0.84, desc, size=12, color=INK,
             line_spacing=1.12)
    add_text(slide, x0 + 0.26, 4.95, 5.25, 0.35, signals, size=9.5,
             color=tone, bold=True, margin=0)

add_rect(slide, ML, 5.78, SW - ML - MR, 0.86, SURFACE2, line=LINE, rounded=True)
add_text(slide, ML + 0.3, 5.92, 8.5, 0.3,
         "texto → modelo → human ou ai", size=15,
         color=INK, bold=True, font=FONT_DISPLAY, margin=0)
add_badge(slide, SW - MR - 2.6, 5.94, 2.3, 0.34,
          "classificação binária · inglês", SURFACE3, MUTED, 9)
add_footer(slide, 2, "Contexto")
set_notes(
    slide,
    [
        "O problema é uma classificação binária de textos em inglês.",
        "A classe human representa texto escrito por uma pessoa; a classe ai representa texto gerado por um modelo.",
        "O objetivo não é provar autoria, mas avaliar se os padrões aprendidos separam os dois estilos.",
    ],
    "O objetivo é avaliar se modelos treinados com exemplos rotulados conseguem separar textos humanos de textos gerados por IA.",
    "A explicação em uma frase deve caber em dez segundos.",
)


# ---------------------------------------------------------------------------
# Slide 3 — Dados
# ---------------------------------------------------------------------------

slide = prs.slides.add_slide(blank)
add_rect(slide, 0, 0, SW, SH, BG, rounded=False)
add_header(slide, 3, "Dados", "02 · Dados",
           "Três fontes, duas avaliações",
           "Combinámos fontes gerais e científicas, equilibrámos as classes e reservámos o dataset2.")

# coluna esquerda — fontes
x, y, w = add_panel(slide, ML, CONTENT_TOP, 3.52, 4.9,
                    "Corpus de treino · três fontes", SURFACE, TEAL)
sources = [
    ("dataset1_professor", "docente", "ponto de partida rotulado", "30", TEAL),
    ("dataset_externo", "geral", "textos de âmbito geral", "52 492", INDIGO),
    ("dataset_cientifico", "científico", "artigos e resumos", "20 000", AMBER),
]
for i, (name, tag, note, count, tone) in enumerate(sources):
    yy = y + 0.12 + i * 1.02
    add_rect(slide, x, yy, w, 0.88, SURFACE2, line=LINE, rounded=True)
    add_rect(slide, x, yy, 0.055, 0.88, tone, rounded=False)
    add_text(slide, x + 0.16, yy + 0.08, w - 1.15, 0.26, name, size=10.5,
             color=INK, bold=True, font=FONT_MONO, margin=0)
    add_badge(slide, x + w - 0.92, yy + 0.07, 0.78, 0.26, tag,
              TEAL_SOFT if tone == TEAL else (SURFACE3 if tone in (INDIGO, AMBER) else SURFACE3),
              tone, 8)
    add_text(slide, x + 0.16, yy + 0.4, w - 1.2, 0.24, note, size=9.5,
             color=MUTED, margin=0)
    add_text(slide, x + w - 1.25, yy + 0.45, 1.05, 0.3, count, size=15,
             color=tone, bold=True, font=FONT_DISPLAY, align=PP_ALIGN.RIGHT, margin=0)
add_text(slide, x, y + 3.35, w, 0.4, "limpeza, deduplicação e equilíbrio →",
         size=11, color=TEAL, bold=True, margin=0)

# coluna central — resultado
x2, y2, w2 = add_panel(slide, 4.32, CONTENT_TOP, 3.86, 4.9,
                       "dataset_unificado", SURFACE, TEAL)
add_text(slide, x2 + 0.1, y2 + 0.25, w2 - 0.2, 0.7, "53 152", size=40,
         color=TEAL, bold=True, font=FONT_DISPLAY, align=PP_ALIGN.CENTER, margin=0)
add_text(slide, x2 + 0.1, y2 + 0.98, w2 - 0.2, 0.3, "exemplos após tratamento",
         size=11, color=MUTED, align=PP_ALIGN.CENTER, margin=0)
add_badge(slide, x2 + 0.24, y2 + 1.48, 1.55, 0.4, "26 576 human",
          TEAL_SOFT, TEAL, 10)
add_badge(slide, x2 + w2 - 1.79, y2 + 1.48, 1.55, 0.4, "26 576 ai",
          AMBER_SOFT, AMBER, 10)
add_text(slide, x2 + 0.1, y2 + 1.98, w2 - 0.2, 0.32, "50 / 50", size=15,
         color=TEAL_DARK, bold=True, font=FONT_MONO, align=PP_ALIGN.CENTER,
         margin=0)
add_connector(slide, x2 + 0.2, y2 + 2.4, x2 + w2 - 0.2, y2 + 2.4, LINE, 1)
add_text(slide, x2 + 0.1, y2 + 2.55, w2 - 0.2, 0.3, "Classes equilibradas",
         size=12.5, color=INK, bold=True, align=PP_ALIGN.CENTER, margin=0)
add_text(slide, x2 + 0.18, y2 + 2.95, w2 - 0.36, 0.7,
         "26 576 textos humanos e 26 576 textos de IA no corpus de treino.",
         size=10.5, color=MUTED, align=PP_ALIGN.CENTER, line_spacing=1.1)

# coluna direita — divisão e externo
x3, y3, w3 = add_panel(slide, 8.36, CONTENT_TOP, 4.37, 2.28,
                       "Divisão interna · semente 42", SURFACE, INDIGO)
bar_y = y3 + 0.55
total = 53152
parts = [("Treino", 37206, TEAL), ("Validação", 7972, AMBER), ("Teste", 7974, INDIGO)]
cx = x3
for name, value, tone in parts:
    bw = w3 * value / total
    add_rect(slide, cx, bar_y, max(bw, 0.05), 0.34, tone, rounded=False)
    cx += bw
for i, (name, value, tone) in enumerate(parts):
    yy = y3 + 1.08 + i * 0.31
    add_oval(slide, x3 + 0.05, yy + 0.05, 0.12, 0.12, tone)
    add_text(slide, x3 + 0.28, yy, 1.7, 0.26, name, size=10, color=INK, margin=0)
    add_text(slide, x3 + w3 - 1.2, yy, 1.1, 0.26, f"{value:,}".replace(",", " "),
             size=10, color=tone, bold=True, align=PP_ALIGN.RIGHT, margin=0)

x4, y4, w4 = add_panel(slide, 8.36, 4.38, 4.37, 2.47,
                       "Avaliação externa · reservada", SURFACE, AMBER)
add_badge(slide, x4 + w4 - 1.85, y4 - 0.02, 1.72, 0.32,
          "não entra no treino", AMBER_SOFT, AMBER, 8.5)
add_text(slide, x4 + 0.05, y4 + 0.45, 1.9, 0.55, "93", size=34, color=AMBER,
         bold=True, font=FONT_DISPLAY, margin=0)
add_text(slide, x4 + 1.05, y4 + 0.62, 2.0, 0.3, "textos", size=11, color=MUTED,
         margin=0)
add_badge(slide, x4 + 2.35, y4 + 0.48, 0.78, 0.34, "51 human", TEAL_SOFT, TEAL, 8.5)
add_badge(slide, x4 + 3.2, y4 + 0.48, 0.78, 0.34, "42 ai", AMBER_SOFT, AMBER, 8.5)
add_text(slide, x4 + 0.05, y4 + 1.25, w4 - 0.15, 0.8,
         "O dataset2 do docente mede a generalização a uma origem diferente da usada no treino.",
         size=10.5, color=MUTED, line_spacing=1.1)
add_footer(slide, 3, "Dados")
set_notes(
    slide,
    [
        "O treino integrou três fontes rotuladas: dataset1 do professor (30 exemplos), dataset_externo (52 492 exemplos gerais) e dataset_cientifico (20 000 textos científicos).",
        "Após normalização, remoção de duplicados e balanceamento, o dataset_unificado ficou com 53 152 exemplos: 26 576 por classe.",
        "A divisão interna foi estratificada, com semente 42: 37 206 de treino, 7 972 de validação e 7 974 de teste.",
        "O dataset2 do professor ficou separado para avaliação externa: 93 exemplos, 51 human e 42 ai.",
    ],
    "Combinámos fontes gerais e científicas com os exemplos do professor, equilibrámos as classes e reservámos o dataset2 para avaliar o desempenho em dados externos.",
    "Não misturar o dataset2 com o treino: ele é a avaliação externa.",
)


# ---------------------------------------------------------------------------
# Slide 4 — Pipeline
# ---------------------------------------------------------------------------

slide = prs.slides.add_slide(blank)
add_rect(slide, 0, 0, SW, SH, BG, rounded=False)
add_header(slide, 4, "Pipeline", "03 · Pipeline",
           "Do texto à previsão",
           "Limpeza → representação numérica → modelo → human / ai.")

steps = [
    ("01", "Texto", "inglês em bruto",
     "Recebemos um texto sem tratamento: pontuação, maiúsculas, URLs e formatação variável.",
     '"The experiment suggests that the results are…"', "texto não estruturado", TEAL),
    ("02", "Limpeza", "normalização",
     "Minúsculas, remoção de HTML e URLs, colapso de espaços e normalização de caracteres.",
     '"the experiment suggests that the results are"', "texto normalizado", CYAN),
    ("03", "Representação", "números",
     "NumPy usa TF-IDF de 1–2 gramas; PyTorch usa um vocabulário de 5 000 tokens e sequências de 100 posições.",
     "TF-IDF [0.00, 0.31, 0.12, …, 0.08]\ntokens [12, 4, 88, 3, 0, …]", "vetor ou sequência", INDIGO),
    ("04", "Modelo", "padrões aprendidos",
     "Regressão logística, DNN, BoW, BiLSTM e Transformer produzem uma pontuação para a classe ai.",
     "logit = 1.42  ·  σ(1.42) = 0.806", "probabilidade p(ai)", AMBER),
    ("05", "Previsão", "limiar 0,5",
     "Se a probabilidade de ai for maior ou igual a 0,5, o texto é classificado como ai; caso contrário, human.",
     "p(ai) = 0.806 ≥ 0.5", "ai", TEAL),
]
card_w = (SW - 2 * ML - 4 * 0.12) / 5
for i, (num, name, short, detail, example, result, tone) in enumerate(steps):
    x0 = ML + i * (card_w + 0.12)
    add_rect(slide, x0, CONTENT_TOP, card_w, 2.42, SURFACE, line=LINE, rounded=True)
    add_rect(slide, x0, CONTENT_TOP, card_w, 0.07, tone, rounded=False)
    add_text(slide, x0 + 0.14, CONTENT_TOP + 0.16, 0.5, 0.3, num, size=17,
             color=tone, bold=True, font=FONT_DISPLAY, margin=0)
    add_text(slide, x0 + 0.62, CONTENT_TOP + 0.16, card_w - 0.76, 0.3, name,
             size=12, color=INK, bold=True, margin=0)
    add_text(slide, x0 + 0.14, CONTENT_TOP + 0.5, card_w - 0.28, 0.26, short.upper(),
             size=8, color=tone, bold=True, margin=0)
    add_text(slide, x0 + 0.14, CONTENT_TOP + 0.82, card_w - 0.28, 0.92, detail,
             size=9.2, color=MUTED, line_spacing=1.06)
    add_rect(slide, x0 + 0.12, CONTENT_TOP + 1.72, card_w - 0.24, 0.38, SURFACE2,
             line=LINE, rounded=True)
    add_text(slide, x0 + 0.18, CONTENT_TOP + 1.75, card_w - 0.36, 0.32, example,
             size=7.8, color=INK, font=FONT_MONO, margin=0, line_spacing=1.0)
    add_text(slide, x0 + 0.14, CONTENT_TOP + 2.14, card_w - 0.28, 0.24,
             "→ " + result, size=8.5, color=tone, bold=True, margin=0)

x, y, w = add_panel(slide, ML, 4.55, SW - ML - MR, 2.3,
                    "Passos 04–05 · decisão final", SURFACE, AMBER)
add_text(slide, x + w - 2.9, y - 0.02, 2.9, 0.26,
         "Passo 4 de 5 · Pausar · Percorrer", size=8, color=MUTED,
         align=PP_ALIGN.RIGHT, margin=0)
add_rect(slide, x + 0.05, y + 0.08, 5.55, 1.62, SURFACE2, line=LINE, rounded=True)
add_text(slide, x + 0.25, y + 0.22, 5.1, 0.3, "PASSO 04 · MODELO", size=9.5,
         color=AMBER, bold=True, margin=0)
add_text(slide, x + 0.25, y + 0.58, 5.1, 0.5,
         "Cada modelo produz uma pontuação para a classe ai.", size=12.5,
         color=INK, margin=0)
add_text(slide, x + 0.25, y + 1.18, 5.1, 0.3, "logit = 1.42   →   σ(1.42) = 0.806",
         size=12, color=INK, font=FONT_MONO, bold=True, margin=0)

add_rect(slide, x + 5.85, y + 0.08, w - 5.9, 1.62, TEAL_SOFT, line=LINE, rounded=True)
add_text(slide, x + 6.05, y + 0.22, w - 6.3, 0.3, "PASSO 05 · PREVISÃO", size=9.5,
         color=TEAL_DARK, bold=True, margin=0)
add_text(slide, x + 6.05, y + 0.58, w - 6.3, 0.5,
         "p(ai) ≥ 0,5 classifica como ai; caso contrário, human.", size=12.5,
         color=INK, margin=0)
add_badge(slide, x + 6.05, y + 1.18, 1.1, 0.36, "ai", TEAL, ACCENT_CONTRAST, 11)
add_footer(slide, 4, "Pipeline")
set_notes(
    slide,
    [
        "O texto passa por limpeza: minúsculas, remoção de HTML e URLs e normalização de espaços.",
        "Como os modelos recebem números, convertemos o texto em TF-IDF (NumPy) ou em sequências de tokens (PyTorch).",
        "Cada modelo produz uma probabilidade; o limiar de 0,5 decide entre human e ai.",
    ],
    "Como os modelos recebem números, primeiro limpamos e transformamos os textos; depois o modelo aprende padrões associados às duas classes.",
    "Percorrer os cinco passos na app durante a explicação.",
)


# ---------------------------------------------------------------------------
# Slide 5 — NumPy
# ---------------------------------------------------------------------------

slide = prs.slides.add_slide(blank)
add_rect(slide, 0, 0, SW, SH, BG, rounded=False)
add_header(slide, 5, "NumPy", "04 · Modelos NumPy",
           "A baseline e a primeira rede",
           "Duas implementações feitas de raiz, sem bibliotecas de treino de machine learning.")

# sigmóide
sx, sy, sw, sh = ML, CONTENT_TOP, 4.08, 4.9
x, y, w = add_panel(slide, sx, sy, sw, sh, "Função sigmóide", SURFACE, TEAL)
add_text(slide, x + 0.05, y - 0.02, w - 0.1, 0.3, "σ(z) = 1 / (1 + e⁻ᶻ)",
         size=13, color=INK, font=FONT_DISPLAY, align=PP_ALIGN.CENTER, margin=0)
chart_x, chart_y, chart_w, chart_h = x + 0.22, y + 0.48, w - 0.44, 2.45
add_rect(slide, chart_x, chart_y, chart_w, chart_h, SURFACE2, line=LINE, rounded=False)
add_connector(slide, chart_x, chart_y + chart_h / 2, chart_x + chart_w, chart_y + chart_h / 2, LINE_STRONG, 0.8)
add_connector(slide, chart_x + chart_w / 2, chart_y, chart_x + chart_w / 2, chart_y + chart_h, LINE_STRONG, 0.8)
pts = []
for i in range(61):
    z = -8 + 16 * i / 60
    p = 1 / (1 + math.exp(-z))
    px = chart_x + (z + 8) / 16 * chart_w
    py = chart_y + (1 - p) * chart_h
    pts.append((px, py))
for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
    add_connector(slide, x1, y1, x2, y2, TEAL, 1.7)
z0 = 0.8
p0 = 1 / (1 + math.exp(-z0))
mx = chart_x + (z0 + 8) / 16 * chart_w
my = chart_y + (1 - p0) * chart_h
add_oval(slide, mx - 0.075, my - 0.075, 0.15, 0.15, AMBER, SURFACE, 1.2)
add_text(slide, x + 0.05, y + 3.1, w - 0.1, 0.34, f"z = {z0:.1f}    σ = {p0:.3f}  →  AI",
         size=14, color=TEAL_DARK, bold=True, font=FONT_MONO, align=PP_ALIGN.CENTER, margin=0)
add_text(slide, x + 0.12, y + 3.52, w - 0.24, 0.5,
         "Acima de 0,5 o modelo prevê ai; abaixo, human.", size=10.5,
         color=MUTED, align=PP_ALIGN.CENTER, line_spacing=1.1)
add_rect(slide, x + 0.2, y + 4.14, w - 0.4, 0.34, SURFACE3, line=LINE, rounded=True)
add_text(slide, x + 0.28, y + 4.17, w - 0.56, 0.28,
         "TF-IDF · 1–2 gramas · 64 × ReLU · σ · p(ai)", size=9, color=INK,
         align=PP_ALIGN.CENTER, margin=0)

# cartões dos modelos
mx0 = 4.88
mw = (SW - MR - mx0 - 0.2) / 2
model_cards = [
    (mx0, TEAL, TEAL_SOFT, "NumPy", "4 001 params", "Regressão logística",
     "TF-IDF de 1–2 gramas, gradiente descendente e L2. A baseline transparente.", "0,750", "0,624"),
    (mx0 + mw + 0.2, CYAN, CYAN_SOFT, "NumPy", "256 129 params", "DNN NumPy",
     "Uma camada escondida ReLU, saída sigmoide, SGD, L2 e early stopping.", "0,669", "0,661"),
]
for xx, tone, soft, badge, params, name, desc, fi, fe in model_cards:
    add_rect(slide, xx, CONTENT_TOP, mw, 1.12, SURFACE, line=LINE, rounded=True)
    add_rect(slide, xx, CONTENT_TOP, 0.06, 1.12, tone, rounded=False)
    add_badge(slide, xx + 0.16, CONTENT_TOP + 0.11, 0.6, 0.26, badge, soft, tone, 8)
    add_text(slide, xx + 0.84, CONTENT_TOP + 0.12, mw - 1.0, 0.26, params,
             size=8.5, color=MUTED, align=PP_ALIGN.RIGHT, margin=0)
    add_text(slide, xx + 0.16, CONTENT_TOP + 0.37, mw - 0.32, 0.28, name,
             size=12, color=INK, bold=True, margin=0)
    add_text(slide, xx + 0.16, CONTENT_TOP + 0.65, mw - 0.32, 0.24, desc,
             size=8.2, color=MUTED, margin=0)
    add_badge(slide, xx + 0.16, CONTENT_TOP + 0.88, 1.15, 0.18,
              f"F1 interno {fi}", SURFACE2, tone, 7)
    add_badge(slide, xx + 1.4, CONTENT_TOP + 0.88, 1.2, 0.18,
              f"F1 externo {fe}", SURFACE2, tone, 7)

cy = CONTENT_TOP + 1.28
add_code_block(slide, mx0, cy, mw, 3.5, "RegressaoLogistica.fit", LOGISTIC_CODE, 8.4)
add_code_block(slide, mx0 + mw + 0.2, cy, mw, 3.5,
               "RedeNeuralSimples · forward + backward", DNN_CODE, 8.4)
add_text(slide, mx0, 6.82, 2 * mw + 0.2, 0.22,
         "Sem scikit-learn nem PyTorch: apenas NumPy, com os gradientes calculados à mão.",
         size=9, color=TEAL, bold=True, margin=0)
add_footer(slide, 5, "NumPy")
set_notes(
    slide,
    [
        "A regressão logística usa TF-IDF de unigramas e bigramas como baseline.",
        "A DNN tem uma camada escondida ReLU, saída sigmoide, SGD, regularização L2 e early stopping.",
        "As duas variantes foram implementadas apenas com NumPy: os gradientes são calculados à mão.",
    ],
    "Implementámos primeiro uma baseline linear e depois uma rede neural pequena para comparar o que uma camada escondida acrescenta.",
    "Mostrar a sigmóide como uma probabilidade, não como um rótulo.",
)


# ---------------------------------------------------------------------------
# Slide 6 — PyTorch
# ---------------------------------------------------------------------------

slide = prs.slides.add_slide(blank)
add_rect(slide, 0, 0, SW, SH, BG, rounded=False)
add_header(slide, 6, "PyTorch", "05 · Modelos PyTorch",
           "Três arquiteturas, um protocolo",
           "BoW, BiLSTM e Transformer treinados com o mesmo esquema de validação.")

archs = [
    ("BoW + MLP", "Embeddings", "324 225", INDIGO,
     "Média dos embeddings das palavras, ignorando padding, seguida de um MLP pequeno. É a arquitetura mais simples e rápida das três.",
     "tokens → Embedding → média → MLP 64→1", "0,920", "0,675"),
    ("BiLSTM", "Recorrente", "486 017", ROSE,
     "LSTM bidirecional com duas camadas. Concatena o último estado forward e backward para classificar a sequência completa.",
     "tokens → Embedding 64 → BiLSTM 2×64 → concat → Linear", "0,946", "0,580"),
    ("Transformer", "Atenção", "393 409", AMBER,
     "Codificador Transformer treinado de raiz, com embedding posicional e dois blocos de atenção com quatro cabeças.",
     "tokens + posição → 2 blocos → atenção 4× → média → Linear", "0,934", "0,691"),
]
aw = (SW - 2 * ML - 2 * 0.16) / 3
for i, (name, family, params, tone, desc, parts, fi, fe) in enumerate(archs):
    xx = ML + i * (aw + 0.16)
    add_rect(slide, xx, CONTENT_TOP, aw, 1.68, SURFACE, line=LINE, rounded=True)
    add_rect(slide, xx, CONTENT_TOP, 0.06, 1.68, tone, rounded=False)
    add_text(slide, xx + 0.18, CONTENT_TOP + 0.10, aw - 0.36, 0.26,
             family.upper(), size=8.5, color=tone, bold=True, margin=0)
    add_text(slide, xx + 0.18, CONTENT_TOP + 0.32, aw - 0.36, 0.3, name,
             size=15, color=INK, bold=True, font=FONT_DISPLAY, margin=0)
    add_text(slide, xx + 0.18, CONTENT_TOP + 0.66, aw - 0.36, 0.22,
             f"{params} params", size=9, color=MUTED, font=FONT_MONO, margin=0)
    add_text(slide, xx + 0.18, CONTENT_TOP + 0.88, aw - 0.36, 0.4, desc,
             size=7.8, color=MUTED, line_spacing=1.04, margin=0)
    add_text(slide, xx + 0.18, CONTENT_TOP + 1.30, aw - 0.36, 0.16, parts,
             size=6.8, color=tone, bold=True, margin=0)
    # medidores
    for j, (label, val, col) in enumerate((("F1 interno", fi, TEAL), ("F1 externo", fe, AMBER))):
        yy = CONTENT_TOP + 1.48 + j * 0.10
        add_rect(slide, xx + 0.18, yy, aw - 1.15, 0.04, SURFACE3, rounded=False)
        add_rect(slide, xx + 0.18, yy, (aw - 1.15) * float(val.replace(",", ".")), 0.04, col, rounded=False)
        add_text(slide, xx + aw - 0.9, yy - 0.07, 0.78, 0.16, f"{label} {val}",
                 size=6.2, color=MUTED, align=PP_ALIGN.RIGHT, margin=0)

code_y = 3.78
left_code_w = 6.08
add_code_block(slide, ML, code_y, left_code_w, 2.32,
               "BiLSTM · forward", BILSTM_CODE, 8.2)
add_code_block(slide, ML + left_code_w + 0.18, code_y,
               SW - 2 * ML - left_code_w - 0.18, 2.32,
               "treinar_e_guardar · ciclo de treino", TRAINING_CODE, 7.9)

chips = ["BCEWithLogitsLoss", "AdamW lr 1e-3", "clip 1.0", "early stop 5", "semente 42"]
cx = ML
for chip in chips:
    width = 0.28 + len(chip) * 0.075
    add_badge(slide, cx, 6.25, width, 0.3, chip, SURFACE3, MUTED, 8.5)
    cx += width + 0.14
add_text(slide, ML, 6.65, SW - 2 * ML, 0.32,
         "A BiLSTM lidera no teste interno; no dataset2, o Transformer equilibra melhor precisão e recall.",
         size=10, color=TEAL_DARK, bold=True, margin=0)
add_footer(slide, 6, "PyTorch")
set_notes(
    slide,
    [
        "Comparamos BoW (média de embeddings), BiLSTM bidirecional e Transformer.",
        "O treino usa BCEWithLogitsLoss, AdamW, clipping de gradiente e early stopping; os pesos são escolhidos pela validação.",
        "A BiLSTM lidera no teste interno, mas o Transformer obtém o melhor F1 no conjunto externo.",
    ],
    "A BiLSTM foi mais forte no teste interno; no dataset2, de outra origem, o Transformer equilibrou melhor precisão e recall.",
    "Cada arquitetura tem uma aba com o código real do projeto.",
)


# ---------------------------------------------------------------------------
# Slide 7 — Resultados
# ---------------------------------------------------------------------------

slide = prs.slides.add_slide(blank)
add_rect(slide, 0, 0, SW, SH, BG, rounded=False)
add_header(slide, 7, "Resultados", "06 · Resultados",
           "Interno vs externo",
           "O ranking muda quando mudamos o conjunto de avaliação.")

internal = [
    ("1", "BiLSTM", "PyTorch", "0,946", TEAL),
    ("2", "Transformer", "PyTorch", "0,934", AMBER),
    ("3", "BoW", "PyTorch", "0,920", INDIGO),
    ("4", "Logística", "NumPy", "0,750", CYAN),
    ("5", "DNN NumPy", "NumPy", "0,669", ROSE),
]
external = [
    ("1", "Transformer", "PyTorch", "0,691", AMBER),
    ("2", "BoW", "PyTorch", "0,675", INDIGO),
    ("3", "DNN NumPy", "NumPy", "0,661", ROSE),
    ("4", "Logística", "NumPy", "0,624", CYAN),
    ("5", "BiLSTM", "PyTorch", "0,580", TEAL),
]


def add_ranking(slide, x, y, w, h, label, subtitle, rows, note):
    xx, yy, ww = add_panel(slide, x, y, w, h, label, SURFACE, TEAL)
    add_text(slide, xx + ww - 3.4, yy - 0.38, 3.4, 0.26, subtitle, size=8.5,
             color=MUTED, align=PP_ALIGN.RIGHT, margin=0)
    row_h = (h - 0.62) / 5
    for i, (pos, name, framework, value, tone) in enumerate(rows):
        ry = yy + 0.12 + i * row_h
        add_text(slide, xx, ry + 0.02, 0.28, 0.22, pos, size=10, color=FAINT,
                 bold=True, margin=0)
        add_text(slide, xx + 0.3, ry, 1.6, 0.24, name, size=10.5, color=INK,
                 bold=i == 0, margin=0)
        add_text(slide, xx + 1.92, ry + 0.02, 0.9, 0.2, framework, size=7.5,
                 color=MUTED, margin=0)
        bar_x = xx + 2.85
        bar_w = ww - 3.75
        add_rect(slide, bar_x, ry + 0.04, bar_w, 0.16, SURFACE3, rounded=False)
        add_rect(slide, bar_x, ry + 0.04, max(0.05, bar_w * float(value.replace(",", "."))), 0.16,
                 tone, rounded=False)
        add_text(slide, bar_x + bar_w + 0.1, ry - 0.01, 0.7, 0.24, value,
                 size=10.5, color=tone, bold=True, font=FONT_MONO,
                 align=PP_ALIGN.RIGHT, margin=0)
        if i == 0:
            add_badge(slide, xx + ww - 0.62, ry + 0.3, 0.55, 0.17, "melhor",
                      TEAL_SOFT, TEAL_DARK, 6.5)
    add_text(slide, xx, y + h - 0.25, ww, 0.2, note, size=7.8,
             color=TEAL_DARK, bold=True, margin=0)


add_ranking(
    slide, ML, CONTENT_TOP, 7.05, 2.45,
    "Ranking no teste interno", "7 974 · ordenado por F1", internal,
    "A BiLSTM lidera com F1 = 0,946; o Transformer fica em segundo com 0,934.",
)
add_ranking(
    slide, ML, 4.48, 7.05, 2.45,
    "Ranking na avaliação externa", "dataset2 · 93 textos · ordenado por F1", external,
    "O Transformer lidera com F1 = 0,691. O BoW empata na acurácia (0,731), mas fica em segundo por F1 (0,675).",
)

# matriz de confusão
cx, cy, cw = add_panel(slide, 7.85, CONTENT_TOP, 4.86, 3.35,
                       "Matriz de confusão · externo", SURFACE, AMBER)
add_text(slide, cx + 0.05, cy - 0.02, cw - 0.1, 0.32, "Transformer · PyTorch",
         size=14, color=INK, bold=True, font=FONT_DISPLAY, margin=0)
mx, my = cx + 1.0, cy + 0.52
cell_w, cell_h = 1.65, 0.78
add_text(slide, mx, my, cell_w, 0.26, "Previsto IA", size=8.5, color=MUTED,
         bold=True, align=PP_ALIGN.CENTER, margin=0)
add_text(slide, mx + cell_w, my, cell_w, 0.26, "Previsto humano", size=8.5,
         color=MUTED, bold=True, align=PP_ALIGN.CENTER, margin=0)
add_text(slide, cx + 0.05, my + 0.45, 0.93, 0.5, "Real IA", size=8.5,
         color=MUTED, bold=True, anchor=MSO_ANCHOR.MIDDLE, margin=0)
add_text(slide, cx + 0.05, my + 1.3, 0.93, 0.5, "Real humano", size=8.5,
         color=MUTED, bold=True, anchor=MSO_ANCHOR.MIDDLE, margin=0)
cells = [
    (mx, my + 0.34, "28", "Verdadeiro positivo", TEAL_SOFT, TEAL),
    (mx + cell_w, my + 0.34, "11", "Falso positivo", AMBER_SOFT, AMBER),
    (mx, my + 1.19, "14", "Falso negativo", AMBER_SOFT, AMBER),
    (mx + cell_w, my + 1.19, "40", "Verdadeiro negativo", TEAL_SOFT, TEAL),
]
for x0, y0, val, cap, fill, tone in cells:
    add_rect(slide, x0, y0, cell_w - 0.06, cell_h - 0.06, fill, line=LINE, rounded=True)
    add_text(slide, x0, y0 + 0.05, cell_w - 0.06, 0.34, val, size=19,
             color=tone, bold=True, font=FONT_DISPLAY, align=PP_ALIGN.CENTER, margin=0)
    add_text(slide, x0, y0 + 0.43, cell_w - 0.06, 0.22, cap, size=7.2,
             color=tone, bold=True, align=PP_ALIGN.CENTER, margin=0)
add_text(slide, cx + 0.08, cy + 2.62, cw - 0.16, 0.3,
         "Precisão 0,718   ·   Recall 0,667   ·   F1 0,691",
         size=10.5, color=INK, bold=True, align=PP_ALIGN.CENTER, margin=0)

# FP/FN e nota
add_rect(slide, 7.85, 5.45, 2.35, 1.03, AMBER_SOFT, line=LINE, rounded=True)
add_text(slide, 7.99, 5.56, 2.05, 0.34, "11", size=21, color=AMBER,
         bold=True, font=FONT_DISPLAY, margin=0)
add_text(slide, 7.99, 5.92, 2.05, 0.44, "falsos positivos\nhumano classificado como IA",
         size=8, color=MUTED, line_spacing=1.05, margin=0)
add_rect(slide, 10.36, 5.45, 2.35, 1.03, AMBER_SOFT, line=LINE, rounded=True)
add_text(slide, 10.5, 5.56, 2.05, 0.34, "14", size=21, color=AMBER,
         bold=True, font=FONT_DISPLAY, margin=0)
add_text(slide, 10.5, 5.92, 2.05, 0.44, "falsos negativos\nIA classificada como humano",
         size=8, color=MUTED, line_spacing=1.05, margin=0)
add_text(slide, 7.85, 6.6, 4.86, 0.36,
         "O Transformer teve o melhor F1 externo, mas a diferença para o BoW é pequena e o dataset2 contém apenas 93 textos.",
         size=8.5, color=TEAL_DARK, bold=True, line_spacing=1.02, margin=0)
add_footer(slide, 7, "Resultados")
set_notes(
    slide,
    [
        "No teste interno, a BiLSTM lidera com F1 = 0,946 e acurácia = 0,947; o Transformer fica com F1 = 0,934.",
        "Na avaliação externa, o Transformer é o melhor por F1 (0,691) e tem acurácia = 0,731.",
        "O BoW empata na acurácia, mas fica em segundo por F1 (0,675).",
        "Ranking externo por F1: Transformer 0,691; BoW 0,675; DNN NumPy 0,661; Logística 0,624; BiLSTM 0,580.",
        "Matriz externa do Transformer: 28 VP, 14 FN, 11 FP, 40 VN. Na app, a matriz interna da BiLSTM é 3 738 VP, 249 FN, 174 FP, 3 813 VN.",
    ],
    "O Transformer teve o melhor F1 externo, mas a diferença para o BoW é pequena e o dataset2 contém apenas 93 textos.",
    "Dizer sempre o contexto antes do número: ‘no teste interno…’ ou ‘no dataset2…’.",
)


# ---------------------------------------------------------------------------
# Slide 8 — Conclusão
# ---------------------------------------------------------------------------

slide = prs.slides.add_slide(blank)
add_rect(slide, 0, 0, SW, SH, BG, rounded=False)
add_header(slide, 8, "Conclusão", "07 · Limitações e conclusão",
           "Uma pista, não uma prova",
           "O melhor F1 externo deve ser lido como evidência limitada.")

add_text(slide, ML, CONTENT_TOP - 0.03, 6.0, 0.3, "CONCLUSÃO", size=9.5,
         color=TEAL, bold=True, margin=0)
add_text(slide, ML, CONTENT_TOP + 0.28, 11.8, 0.4,
         "O melhor modelo depende do contexto de avaliação.", size=19,
         color=INK, bold=True, font=FONT_DISPLAY, margin=0)

for xx, label, model, value, tone in (
    (ML, "Interno", "BiLSTM", "0,946", TEAL),
    (6.92, "Externo", "Transformer", "0,691", AMBER),
):
    add_rect(slide, xx, 2.82, 5.78, 0.95, SURFACE, line=LINE, rounded=True)
    add_rect(slide, xx, 2.82, 0.07, 0.95, tone, rounded=False)
    add_text(slide, xx + 0.22, 2.94, 3.0, 0.26, f"{label} · {model}",
             size=9.5, color=MUTED, bold=True, margin=0)
    add_text(slide, xx + 0.22, 3.2, 2.0, 0.42, "F1", size=12, color=MUTED,
             margin=0)
    add_text(slide, xx + 2.4, 3.12, 3.0, 0.5, value, size=27, color=tone,
             bold=True, font=FONT_DISPLAY, align=PP_ALIGN.RIGHT, margin=0)

limits = [
    (ML, "Sensibilidade ao domínio",
     "Os resultados caem quando os textos vêm de outra origem. O estilo aprendido no corpus de treino não cobre todos os domínios.",
     TEAL, "◈"),
    (4.72, "Amostra externa pequena",
     "O dataset2 tem 93 exemplos. Diferenças curtas entre modelos podem variar com outra amostra ou outro domínio.",
     AMBER, "◇"),
    (8.82, "Não é prova de autoria",
     "O classificador é apoio experimental: deve ser usado como sinal adicional, nunca como prova isolada.",
     DANGER, "△"),
]
for xx, title, desc, tone, glyph in limits:
    add_rect(slide, xx, 4.02, 3.89, 1.92, SURFACE, line=LINE, rounded=True)
    add_oval(slide, xx + 0.2, 4.22, 0.44, 0.44,
             TEAL_SOFT if tone == TEAL else (AMBER_SOFT if tone == AMBER else DANGER_SOFT))
    add_text(slide, xx + 0.2, 4.22, 0.44, 0.44, glyph, size=15, color=tone,
             bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, margin=0)
    add_text(slide, xx + 0.78, 4.22, 2.9, 0.36, title, size=12.5, color=INK,
             bold=True, margin=0)
    add_text(slide, xx + 0.22, 4.76, 3.45, 0.98, desc, size=10.3, color=MUTED,
             line_spacing=1.1)

add_rect(slide, ML, 6.1, SW - ML - MR, 0.72, SURFACE2, line=LINE, rounded=True)
add_text(slide, ML + 0.2, 6.2, 1.6, 0.26, "PRÓXIMOS PASSOS", size=8.5,
         color=TEAL, bold=True, margin=0)
chips = ["validar em mais domínios", "aumentar o conjunto externo",
         "calibrar o limiar", "combinar modelos"]
cx = ML + 1.95
for chip in chips:
    width = 0.28 + len(chip) * 0.072
    add_badge(slide, cx, 6.24, width, 0.34, chip, SURFACE3, MUTED, 8.5)
    cx += width + 0.15
add_footer(slide, 8, "Conclusão")
set_notes(
    slide,
    [
        "Os resultados mudam entre o teste interno e o conjunto externo, o que evidencia sensibilidade à origem e ao domínio dos textos.",
        "A avaliação externa é pequena (93 exemplos); diferenças curtas entre modelos podem variar com outra amostra.",
        "O classificador é apoio experimental e não deve ser tratado como prova isolada de autoria.",
    ],
    "O Transformer foi o melhor pelo F1 externo nesta amostra, mas é preciso validar em mais textos e domínios antes de generalizar a conclusão.",
    "Fechar com as três limitações, sem relativizar os resultados obtidos.",
)


# ---------------------------------------------------------------------------
# Slide 9 — Encerramento
# ---------------------------------------------------------------------------

slide = prs.slides.add_slide(blank)
add_rect(slide, 0, 0, SW, SH, BG, rounded=False)
add_header(slide, 9, "Encerramento", "08 · Encerramento",
           "Encerramento",
           "Ligações para o projecto, os notebooks, o relatório e a aplicação.")

add_rect(slide, ML, CONTENT_TOP, 5.0, 3.85, SURFACE, line=LINE, rounded=True)
add_rect(slide, ML, CONTENT_TOP, 0.07, 3.85, TEAL, rounded=False)
add_text(slide, ML + 0.28, CONTENT_TOP + 0.22, 4.4, 0.28,
         "Fim da apresentação", size=9, color=TEAL, bold=True, margin=0)
add_text(slide, ML + 0.28, CONTENT_TOP + 0.66, 4.4, 0.7, "Obrigado",
         size=34, color=INK, bold=True, font=FONT_DISPLAY, margin=0)
add_text(slide, ML + 0.28, CONTENT_TOP + 1.42, 4.4, 0.32,
         "Ficam disponíveis para exploração.", size=13, color=MUTED, margin=0)
team = ["Domingos Hengombe", "Hélder Muiengueno",
        "Janyra Dambi", "Malaquias Mussungo"]
for i, name in enumerate(team):
    xx = ML + 0.28 + (i % 2) * 2.25
    yy = CONTENT_TOP + 1.94 + (i // 2) * 0.44
    add_badge(slide, xx, yy, 2.08, 0.34, name, SURFACE2, INK, 8.5)
add_text(slide, ML + 0.28, CONTENT_TOP + 3.22, 4.4, 0.3,
         "Rever desde o início", size=10, color=TEAL, bold=True, margin=0)

add_rect(slide, 5.85, CONTENT_TOP, 6.86, 3.85, SURFACE, line=LINE, rounded=True)
add_rect(slide, 5.85, CONTENT_TOP, 0.07, 3.85, AMBER, rounded=False)
add_text(slide, 6.12, CONTENT_TOP + 0.22, 6.2, 0.28,
         "EXPLORAR O PROJECTO", size=9, color=AMBER, bold=True, margin=0)
links = [
    ("Modelos", "métricas e artefactos"),
    ("Comparar", "lado a lado"),
    ("Classificador", "experimentar em tempo real"),
    ("Notebooks", "percursos guiados"),
    ("Documentação", "relatório e guias"),
    ("Datasets", "grelha interactiva"),
]
for i, (title, desc) in enumerate(links):
    col, row = i % 2, i // 2
    xx = 6.12 + col * 3.2
    yy = CONTENT_TOP + 0.68 + row * 1.0
    add_rect(slide, xx, yy, 3.0, 0.8, SURFACE2, line=LINE, rounded=True)
    add_text(slide, xx + 0.16, yy + 0.12, 2.6, 0.28, title, size=11.5,
             color=INK, bold=True, margin=0)
    add_text(slide, xx + 0.16, yy + 0.44, 2.6, 0.24, desc, size=8.5,
             color=MUTED, margin=0)
    add_text(slide, xx + 2.62, yy + 0.14, 0.25, 0.24, "↗", size=10,
             color=TEAL, align=PP_ALIGN.RIGHT, margin=0)

# glossário
add_rect(slide, ML, 6.0, SW - ML - MR, 0.86, TEAL_SOFT, line=LINE, rounded=True)
glossary = [
    ("F1", "média harmónica de precisão e recall"),
    ("Falso positivo", "texto humano classificado como IA"),
    ("Falso negativo", "texto de IA classificado como humano"),
]
gw = (SW - 2 * ML - 0.6) / 3
for i, (term, definition) in enumerate(glossary):
    xx = ML + 0.25 + i * (gw + 0.05)
    add_text(slide, xx, 6.13, gw - 0.2, 0.24, term, size=10.5, color=TEAL_DARK,
             bold=True, margin=0)
    add_text(slide, xx, 6.4, gw - 0.2, 0.32, definition, size=8.8,
             color=MUTED, margin=0)
add_footer(slide, 9, "Encerramento")
set_notes(
    slide,
    [
        "Agradecer a atenção e apontar os links disponíveis.",
        "Fechar sem perguntas: é um vídeo gravado, não uma sessão ao vivo.",
        "Manter o slide 2 segundos em silêncio antes de terminar a gravação.",
    ],
    None,
    "F1, falsos positivos e falsos negativos estão no glossário deste slide.",
)


# ---------------------------------------------------------------------------
# Guardar
# ---------------------------------------------------------------------------

OUTPUT.parent.mkdir(parents=True, exist_ok=True)
prs.save(OUTPUT)
print(f"PowerPoint criado: {OUTPUT}")
print(f"Slides: {len(prs.slides)}")
