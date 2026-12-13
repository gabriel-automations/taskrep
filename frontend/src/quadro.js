// A manutenção é uma única etapa. O quadro exibe a data efetiva da conclusão
// ou, enquanto em aberto, o dia do prazo original. Não altera a escala.
export function diaDaMarcacao(etapa, semana) {
    const prazo = etapa.data_limite.slice(0, 10);
    if (semana.vigente && etapa.status === "Atrasada" && etapa.data_postergada && etapa.data_postergada >= semana.data_inicio && etapa.data_postergada <= semana.data_fim) return etapa.data_postergada;
    if (etapa.tipo_etapa !== 'Manutenção flexível') return etapa.data_abertura.slice(0, 10);
    const dia = etapa.data_conclusao?.slice(0, 10);
    return etapa.status === 'Concluída' && dia && dia >= semana.data_inicio && dia <= semana.data_fim ? dia : prazo;
}
export function etapasDaCelula(etapas, semana, dia) {
    return etapas.filter(e => diaDaMarcacao(e, semana) === dia)
        .sort((a,b) => a.data_limite.localeCompare(b.data_limite) || a.id-b.id);
}
