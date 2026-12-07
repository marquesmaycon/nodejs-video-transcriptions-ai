/**
 * Agenda o processamento em background de um vídeo recém-cadastrado (transcrição e capítulos).
 * Fire and forget: quem chama não espera nem o agendamento; a implementação trata (e loga) as próprias falhas.
 */
export type VideoProcessingScheduler = (videoId: string) => void
