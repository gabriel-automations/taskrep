// Correção restrita às contas fictícias iniciais das versões 2.0/2.1.
// Mantém os registros originais de auditoria intactos; os aliases corrigem
// somente a apresentação dos nomes antigos, inclusive nas escalas anteriores.
const nomes = [
    [2, 'Bianca Prado', 'Bruno Prado'],
    [4, 'Diana Campos', 'Daniel Campos'],
    [6, 'Flora Martins', 'Felipe Martins'],
    [8, 'Iris Duarte', 'Igor Duarte'],
];
export function corrigirNomesFicticios(s) {
    s.tx(() => {
        s.db.exec(`CREATE TABLE IF NOT EXISTS alias_ficticio (
            morador_id INTEGER NOT NULL REFERENCES morador(id),
            nome_original TEXT NOT NULL, nome_exibicao TEXT NOT NULL,
            PRIMARY KEY(morador_id,nome_original))`);
        for (const [id, anterior, novo] of nomes) {
            const m = s.rows('SELECT * FROM morador WHERE id=? AND email=?',id,`morador${id}@example.test`)[0];
            if (!m) continue;
            const temNomeAntigo = m.nome === anterior || s.rows('SELECT id FROM etapa_tarefa WHERE responsavel_id=? AND responsavel_nome=? LIMIT 1',id,anterior).length || s.rows('SELECT id FROM ocorrencia_historico WHERE morador_id=? AND morador_nome=? LIMIT 1',id,anterior).length;
            if (!temNomeAntigo) continue;
            s.run('INSERT OR IGNORE INTO alias_ficticio VALUES(?,?,?)',id,anterior,novo);
            s.run('UPDATE morador SET nome=? WHERE id=? AND nome=?',novo,id,anterior);
        }
    });
}
export function nomesParaExibicao(s, etapas, historico) {
    const aliases = new Map(s.rows('SELECT * FROM alias_ficticio').map(a=>[`${a.morador_id}:${a.nome_original}`, a.nome_exibicao]));
    const nome = (id,original)=> aliases.get(`${id}:${original}`) ?? original;
    return {
        etapas: etapas.map(e=>({...e,responsavel_nome:nome(e.responsavel_id,e.responsavel_nome)})),
        historico: historico.map(h=>({...h,morador_nome:nome(h.morador_id,h.morador_nome), ...(h.autor_id?{autor_nome:nome(h.autor_id,h.autor_nome)}:{}), ...(h.novo_id?{novo_nome:nome(h.novo_id,h.novo_nome)}:{})}))
    };
}
