// Núcleo do domínio, independente de HTTP e SQLite. Datas locais ISO (São Paulo).
export class ErroNegocio extends Error {
    constructor(message, status = 400) { super(message); this.status = status; }
}
export function exigir(cond, msg, status = 400) { if (!cond)
    throw new ErroNegocio(msg, status); }
export function dataValida(d) { return typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d + 'T12:00:00Z')) && new Date(d + 'T12:00:00Z').toISOString().slice(0, 10) === d; }
export function somarDias(d, n) { exigir(dataValida(d), 'Data inválida.'); const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
export function segunda(d) { exigir(dataValida(d), 'Data inválida.'); return somarDias(d, -((new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7)); }
export function agoraLocal() { const parts = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(new Date()); return parts.replace(' ', 'T'); }
export const cargos = ['Morador', 'Conselheiro', 'Vice-decano', 'Decano'];
export class Morador {
    constructor(r) { Object.assign(this, r); }
    get administrador() { return ['Decano', 'Vice-decano'].includes(this.cargo); }
}
export class UnidadeEscala {
    constructor(r) { Object.assign(this, r); }
    validar(tarefas) { const t = tarefas.filter(x => x.ativa); exigir(t.length >= 1 && t.length <= 2 && t.every(x => ['Leve', 'Pesada'].includes(x.peso)) && !(t.length === 2 && t.some(x => x.peso === 'Pesada')), 'Cada unidade deve conter uma tarefa pesada ou uma a duas leves.'); }
}
export class Tarefa {
    constructor(r) { Object.assign(this, r); }
    janelas(s) { const janela = (tipo, a, b = a) => ({ tipo_etapa: tipo, data_abertura: somarDias(s, a) + 'T00:00:00', data_limite: somarDias(s, b) + 'T23:59:59' }); switch (this.regime) {
        case 'Padrão': return [janela('Limpeza principal', 0), janela('Manutenção flexível', 1, 3), janela('Limpeza principal', 4)];
        case 'Diário': return Array.from({ length: 7 }, (_, i) => janela('Rotina diária', i));
        case 'Dias específicos': {
            const dias = String(this.dias_especificos ?? '').split(',').map(x => x.trim());
            exigir(dias.every(x => /^[1-7]$/.test(x)), 'Informe dias de 1 a 7 separados por vírgula.');
            return [...new Set(dias.map(Number))].sort((a, b) => a - b).map(d => janela('Dia específico', d - 1));
        }
        default: throw new ErroNegocio('Regime inválido.');
    } }
}
export class EtapaTarefa {
    constructor(r) { Object.assign(this, r); }
    verificarResponsavelEPendencia(m) { exigir(m.ativo && (m.id === this.responsavel_id || m.administrador), 'Somente o responsável ativo ou a gestão pode concluir a etapa.', 403); exigir(['Pendente','Atrasada'].includes(this.status), 'Etapa já encerrada.', 409); }
    marcarConcluida(agora) { this.status = 'Concluída'; this.data_conclusao = agora; }
    atrasada(agora) { return this.status === 'Pendente' && agora > this.data_limite; }
}
export class OcorrenciaHistorico {
    constructor(tipo, agora, observacao) { this.tipo_ocorrencia = tipo; this.data_hora_registro = agora; this.observacao = observacao; Object.freeze(this); }
}
export class EscalaSemanal {
    constructor(r) { Object.assign(this, r); }
    registrarConclusao(e, m, agora) { e.verificarResponsavelEPendencia(m); const dia = agora.slice(0, 10); exigir(dia >= this.data_inicio && dia <= this.data_fim && agora >= e.data_abertura, 'Etapa fora da janela de execução.'); const tarde = e.status === 'Atrasada' || agora > e.data_limite; e.marcarConcluida(agora); return new OcorrenciaHistorico(tarde ? 'Conclusão em atraso' : 'Conclusão', agora, tarde ? 'Conclusão após o prazo original.' : 'Conclusão dentro do prazo.'); }
}
export function rodizio(moradores, unidades, ancora, semana) { const ms = moradores.filter(m => m.ativo).sort((a, b) => a.data_ingresso.localeCompare(b.data_ingresso) || a.id - b.id); const us = unidades.filter(u => u.ativa).sort((a, b) => a.ordem_ciclo - b.ordem_ciclo); exigir(ms.length === 8 && us.length === 8, 'O rodízio requer 8 moradores ativos e 8 unidades ativas.'); const semanas = Math.round((Date.parse(semana) - Date.parse(ancora)) / 604800000), giro = ((semanas % 8) + 8) % 8; return new Map(ms.map((m, i) => [us[(i + giro) % 8].id, m])); }
