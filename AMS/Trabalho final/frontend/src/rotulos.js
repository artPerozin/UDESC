// Textos em português para os valores de enum do contrato.

export const PAPEL_USUARIO = {
  AO: 'Aluno Ouvinte',
  PS: 'Pessoa Surda',
  PROF: 'Professor',
  ADMIN: 'Administrador',
}

export const TIPO_SINAL = {
  SUBSTANTIVO: 'Substantivo',
  VERBO: 'Verbo',
  ADJETIVO: 'Adjetivo',
  ADVERBIO: 'Advérbio',
  EXPRESSAO: 'Expressão',
  OUTRO: 'Outro',
}

export const STATUS_SINAL = {
  EM_VALIDACAO: 'Em validação',
  APROVADO: 'Aprovado',
  REJEITADO: 'Rejeitado',
  REMOVIDO: 'Removido',
}

export const STATUS_REQUISICAO = {
  ABERTA: 'Aberta',
  CONCLUIDA: 'Concluída',
  REJEITADA: 'Rejeitada',
}

export const STATUS_VERIFICACAO = {
  NAO_APLICAVEL: 'Não se aplica',
  PENDENTE: 'Em análise',
  APROVADO: 'Aprovado',
  REJEITADO: 'Rejeitado',
}

export const TIPO_COMPROVANTE = {
  LAUDO_MEDICO: 'Laudo médico',
  DIPLOMA_OU_CERTIFICADO: 'Diploma ou certificado',
}

export const PAPEL_MIDIA = {
  SINAL: 'Sinal',
  DESCRICAO: 'Descrição',
  EXEMPLO: 'Exemplo',
  OBJETO: 'Objeto',
  CONFIGURACAO_MAO: 'Configuração de mão',
  LOCALIZACAO_CORPORAL: 'Localização corporal',
  ESCRITA_SINAIS: 'Escrita de sinais',
}

export const TIPO_NOTIFICACAO = {
  SINAL_CRIADO: 'Sinal criado',
  SINAL_ATUALIZADO: 'Sinal atualizado',
  SINAL_EXCLUIDO: 'Sinal excluído',
  SINAL_REPROVADO: 'Sinal reprovado',
  REQUISICAO_CONCLUIDA: 'Requisição concluída',
  REQUISICAO_REJEITADA: 'Requisição rejeitada',
  CADASTRO_APROVADO: 'Cadastro aprovado',
  CADASTRO_REJEITADO: 'Cadastro rejeitado',
}

/** Tom visual do selo de status: ok | aviso | erro | neutro. */
export const TOM_STATUS = {
  APROVADO: 'ok',
  CONCLUIDA: 'ok',
  EM_VALIDACAO: 'aviso',
  PENDENTE: 'aviso',
  ABERTA: 'aviso',
  REJEITADO: 'erro',
  REJEITADA: 'erro',
  REMOVIDO: 'neutro',
  NAO_APLICAVEL: 'neutro',
}

const fmtData = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' })
const fmtDataHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

// 'AAAA-MM-DD' sem hora é lido como data local, para não voltar um dia por fuso.
export const formatarData = (iso) =>
  iso ? fmtData.format(new Date(iso.length === 10 ? iso + 'T00:00' : iso)) : '—'
export const formatarDataHora = (iso) => (iso ? fmtDataHora.format(new Date(iso)) : '—')

export function formatarTamanho(bytes) {
  if (bytes == null) return ''
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`
}
