export const MODEL_NAMES: Record<string, string> = {
  torch_bilstm: 'BiLSTM',
  torch_transformer: 'Transformer',
  torch_bow: 'BoW + MLP',
  numpy_logistic: 'Regressão Logística',
  numpy_dnn: 'DNN NumPy',
}

export const MODEL_SHORT: Record<string, string> = {
  torch_bilstm: 'BiLSTM',
  torch_transformer: 'Transformer',
  torch_bow: 'BoW',
  numpy_logistic: 'Logística',
  numpy_dnn: 'DNN NumPy',
}

export const NOTEBOOK_NAMES: Record<string, string> = {
  '00_preparar_dataset_interactivo': 'Preparar dataset',
  '01_primeira_submissao': '1.ª submissão',
  '02_segunda_submissao': '2.ª submissão',
  '03_validacao_todos_modelos': 'Validação de modelos',
  '04_analise_e_treino_numpy': 'Análise e treino NumPy',
  '05_treino_pytorch_e_submissao': 'Treino PyTorch',
  '06_tarefa4_avaliacao': 'Tarefa 4 · avaliação',
  '07_executar_tudo': 'Pipeline completo',
  '08_llm_abordagens_avancadas': 'LLM · abordagens avançadas',
}

export const DOC_NAMES: Record<string, string> = {
  relatorio: 'Relatório final',
  arquitectura: 'Arquitectura',
  guia_passo_a_passo: 'Guia passo a passo',
  guia_pratico_detalhado: 'Guia prático',
  guia_de_conceitos: 'Conceitos',
  guia_apresentacao: 'Apresentação',
}

export const SORT_OPTIONS = [
  { value: 'index', label: 'Ordem original' },
  { value: 'id', label: 'Identificador' },
  { value: 'length', label: 'Comprimento' },
  { value: 'words', label: 'Palavras' },
  { value: 'label', label: 'Rótulo' },
]
