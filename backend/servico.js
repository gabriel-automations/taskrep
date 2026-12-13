import { corrigirNomesFicticios, nomesParaExibicao } from './nomes-ficticios.js';
import { abrirBanco, transacao } from './banco.js';
import { Morador, Tarefa, UnidadeEscala, EscalaSemanal, EtapaTarefa, OcorrenciaHistorico, rodizio, segunda, somarDias, dataValida, agoraLocal, exigir, cargos } from './dominio.js';
const texto = (p, k, max, obrig = true) => { const v = String(p[k] ?? '').trim(); exigir((!obrig || v.length > 0) && v.length <= max, `Campo inválido: ${k}.`); return v; };
const idVal = (v) => { const n = Number(v); exigir(Number.isSafeInteger(n) && n > 0, 'Identificador inválido.'); return n; };
const flag = (v) => { exigir(v === true || v === false || v === 0 || v === 1 || v === undefined, 'Situação inválida.'); return v === false || v === 0 ? 0 : 1; };
export class TaskRep {
    constructor(caminho, { relogio = agoraLocal } = {}) { this.db = abrirBanco(caminho); this.relogio = relogio; this.inicializar(); corrigirNomesFicticios(this); this.tx(()=>this.run("UPDATE etapa_tarefa SET comodo=(SELECT t.comodo FROM tarefa t WHERE t.id=etapa_tarefa.tarefa_id AND t.titulo=etapa_tarefa.titulo_tarefa) WHERE comodo='' AND escala_id IN(SELECT id FROM escala_semanal WHERE data_fim>=?) AND EXISTS(SELECT 1 FROM tarefa t WHERE t.id=etapa_tarefa.tarefa_id AND t.titulo=etapa_tarefa.titulo_tarefa)",this.agora().slice(0,10))); }
    agora() { return this.relogio(); }
    rows(sql, ...a) { return this.db.prepare(sql).all(...a); }
    one(sql, ...a) { const r = this.db.prepare(sql).get(...a); exigir(r, 'Registro não encontrado.', 404); return r; }
    run(sql, ...a) { return this.db.prepare(sql).run(...a); }
    tx(fn) { return transacao(this.db, fn); }
    close() { this.db.close(); }
    ator(id) { const m = new Morador(this.one('SELECT * FROM morador WHERE id=?', idVal(id))); exigir(m.ativo, 'Morador inativo.', 403); return m; }
    admin(id) { const m = this.ator(id); exigir(m.administrador, 'Acesso restrito ao Decano ou Vice-decano.', 403); return m; }
    inicializar() { this.tx(() => { if (this.one('SELECT COUNT(*) n FROM morador').n)
        return; const nomes = ['Alex Ribeiro', 'Bruno Prado', 'Caio Nunes', 'Daniel Campos', 'Enzo Torres', 'Felipe Martins', 'Hugo Vale', 'Igor Duarte']; nomes.forEach((nome, i) => this.run('INSERT INTO morador(nome,email,data_ingresso,cargo,ativo) VALUES(?,?,?,?,1)', nome, `morador${i + 1}@example.test`, `${2022 + Math.floor(i / 2)}-02-0${i + 1}`, i === 0 ? 'Decano' : i === 1 ? 'Vice-decano' : i === 2 ? 'Conselheiro' : 'Morador')); for (let i = 1; i <= 8; i++)
        this.run('INSERT INTO unidade_escala VALUES(?,?,?,1)', i, `Unidade ${String(i).padStart(2, '0')}`, i); const ts = [['Sala', 'Padrão', '', 'Pesada', 1], ['Copa', 'Padrão', '', 'Pesada', 2], ['Lavanderia', 'Padrão', '', 'Pesada', 3], ['Cozinha', 'Padrão', '', 'Pesada', 4], ['Fogão / Micro-ondas', 'Padrão', '', 'Pesada', 5], ['Louça', 'Diário', '', 'Leve', 6], ['Geladeira', 'Padrão', '', 'Leve', 6], ['Lixo', 'Padrão', '', 'Pesada', 7], ['Despensa', 'Padrão', '', 'Pesada', 8]]; for (const [titulo, regime, dias, peso, u] of ts)
        this.run('INSERT INTO tarefa(titulo,descricao,regime,dias_especificos,peso,unidade_id,ativa,comodo) VALUES(?,?,?,?,?,?,1,?)', titulo, ' ', regime, dias, peso, u, ['Louça','Geladeira','Fogão / Micro-ondas'].includes(titulo)?'Cozinha':titulo==='Lixo'?'Áreas comuns':titulo); this.gerarInterno(segunda(this.agora().slice(0, 10))); }); }
    usuarios() { return this.rows('SELECT id,nome,cargo FROM morador WHERE ativo=1 ORDER BY data_ingresso,id'); }
    estado(actor) { const m = this.ator(actor), agora = this.agora(), dia = agora.slice(0, 10); return { agora, horario_domingo: this.one('SELECT horario_domingo FROM configuracao WHERE id=1').horario_domingo, ator: { id: m.id, nome: m.nome, cargo: m.cargo }, moradores: m.administrador ? this.rows('SELECT * FROM morador ORDER BY data_ingresso,id') : this.usuarios(), transferencias_decano: m.administrador ? this.rows('SELECT * FROM transferencia_decano ORDER BY id DESC') : [], unidades: this.rows('SELECT * FROM unidade_escala ORDER BY ordem_ciclo'), tarefas: this.rows('SELECT * FROM tarefa ORDER BY unidade_id,id'), escalas: this.rows('SELECT *, (data_inicio<=? AND data_fim>=?) AS vigente FROM escala_semanal ORDER BY data_inicio DESC', dia, dia), ...nomesParaExibicao(this, this.rows('SELECT * FROM etapa_tarefa ORDER BY data_limite,id'), [...this.rows('SELECT * FROM ocorrencia_historico'), ...this.rows("SELECT -id AS id, etapa_id,morador_id,morador_nome,titulo_tarefa,tipo_etapa,'Reatribuição' AS tipo_ocorrencia,data_hora_registro,observacao,comodo,autor_id,autor_nome,novo_id,novo_nome FROM reatribuicao")].sort((a,b)=>b.data_hora_registro.localeCompare(a.data_hora_registro)||b.id-a.id)) }; }
    salvarMorador(actor, p) { return this.tx(() => {
        const m = this.admin(actor), id = p.id ? idVal(p.id) : null, nome = texto(p, 'nome', 120), email = texto(p, 'email', 180).toLowerCase(), ingresso = texto(p, 'data_ingresso', 10), cargo = texto(p, 'cargo', 30), ativo = flag(p.ativo);
        exigir(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'E-mail inválido.'); exigir(dataValida(ingresso) && ingresso <= this.agora().slice(0, 10), 'Data de ingresso inválida.'); exigir(cargos.includes(cargo), 'Cargo inválido.'); exigir(!this.rows('SELECT id FROM morador WHERE email=? AND id<>?', email, id ?? 0).length, 'E-mail já cadastrado.', 409);
        const anterior = id ? this.one('SELECT * FROM morador WHERE id=?', id) : null;
        const titulares = this.rows("SELECT * FROM morador WHERE cargo='Decano' AND ativo=1");
        exigir(titulares.length <= 1, 'Há mais de um Decano legado. Corrija o cadastro com o responsável técnico.', 409);
        const eraDecano = anterior?.ativo === 1 && anterior.cargo === 'Decano', seraDecano = ativo === 1 && cargo === 'Decano';
        exigir(cargo !== 'Decano' || ativo === 1, 'O Decano deve estar ativo. Escolha outro cargo ao inativar.', 409);
        let sucessor = null;
        const recuperacao = !eraDecano && seraDecano;
        if (eraDecano && !seraDecano) {
            exigir(m.id === anterior.id, 'Somente o Decano atual pode transferir o próprio cargo.', 403);
            exigir(p.sucessor_id, 'Escolha um novo Decano antes de salvar.', 409);
            sucessor = this.one('SELECT * FROM morador WHERE id=?', idVal(p.sucessor_id));
            exigir(sucessor.id !== id, 'Escolha outro morador.', 409);
            exigir(sucessor.ativo === 1, 'O sucessor deve ser um morador ativo.', 409);
        } else {
            exigir(!p.sucessor_id, 'Sucessor só pode ser indicado ao transferir o cargo.', 409);
            if (recuperacao) {
                exigir(!titulares.length && m.cargo === 'Vice-decano', 'Já existe Decano ativo. A transferência deve ser feita pelo titular.', 409);
                exigir(anterior?.ativo === 1, 'Escolha um morador já cadastrado e ativo para restaurar o cargo.', 409);
            }
        }
        if (!id) return Number(this.run('INSERT INTO morador(nome,email,data_ingresso,cargo,ativo) VALUES(?,?,?,?,?)', nome, email, ingresso, cargo, ativo).lastInsertRowid);
        if (!sucessor && (!ativo || !['Decano','Vice-decano'].includes(cargo))) exigir(this.rows("SELECT id FROM morador WHERE ativo=1 AND cargo IN('Decano','Vice-decano') AND id<>?",id).length, 'Mantenha pelo menos um administrador ativo.');
        this.run('UPDATE morador SET nome=?,email=?,data_ingresso=?,cargo=?,ativo=? WHERE id=?', nome, email, ingresso, cargo, ativo, id);
        if (sucessor) {
            this.run("UPDATE morador SET cargo='Decano' WHERE id=?", sucessor.id);
            this.registrarTransferencia(m, anterior, sucessor);
        } else if (recuperacao) this.registrarTransferencia(m, null, {...anterior,nome});
        return id;
    }); }
    registrarTransferencia(m, anterior, sucessor) {
        this.run('INSERT INTO transferencia_decano(ator_id,ator_nome,anterior_id,anterior_nome,sucessor_id,sucessor_nome,cargo_anterior_sucessor,data_hora) VALUES(?,?,?,?,?,?,?,?)',m.id,m.nome,anterior?.id??null,anterior?.nome??null,sucessor.id,sucessor.nome,sucessor.cargo,this.agora());
    }
    salvarTarefa(actor, p) { return this.tx(() => { this.admin(actor); const id = p.id ? idVal(p.id) : null, titulo = texto(p, 'titulo', 120), comodo = texto(p, 'comodo', 120), descricao = texto(p, 'descricao', 1000, false), regime = texto(p, 'regime', 30), dias = regime === 'Dias específicos' ? texto(p, 'dias_especificos', 30) : '', peso = texto(p, 'peso', 12), unidade_id = idVal(p.unidade_id), ativa = flag(p.ativa); exigir(['Leve', 'Pesada'].includes(peso), 'Classificação inválida.'); const u = new UnidadeEscala(this.one('SELECT * FROM unidade_escala WHERE id=? AND ativa=1', unidade_id)); const t = new Tarefa({ titulo, descricao, regime, dias_especificos: dias, peso, unidade_id, ativa }); t.janelas(segunda(this.agora().slice(0, 10))); const grupo = this.rows('SELECT * FROM tarefa WHERE unidade_id=? AND id<>? AND ativa=1', unidade_id, id ?? 0); if (ativa)
        grupo.push(t); if (grupo.length)
        u.validar(grupo); if (id) {
        this.one('SELECT id FROM tarefa WHERE id=?', id);
        this.run('UPDATE tarefa SET titulo=?,descricao=?,regime=?,dias_especificos=?,peso=?,unidade_id=?,ativa=?,comodo=? WHERE id=?', titulo, descricao, regime, dias, peso, unidade_id, ativa, comodo, id);
        return id;
    } return Number(this.run('INSERT INTO tarefa(titulo,descricao,regime,dias_especificos,peso,unidade_id,ativa,comodo) VALUES(?,?,?,?,?,?,?,?)', titulo, descricao, regime, dias, peso, unidade_id, ativa, comodo).lastInsertRowid); }); }
    gerar(actor, semana) { return this.tx(() => { this.admin(actor); exigir(dataValida(semana) && segunda(semana) === semana && semana >= segunda(this.agora().slice(0, 10)), 'Selecione uma segunda-feira da semana atual ou futura.'); return this.gerarInterno(semana); }); }
    gerarInterno(semana) { exigir(!this.rows('SELECT id FROM escala_semanal WHERE data_inicio=?', semana).length, 'Já existe escala publicada para essa semana.', 409); const ms = this.rows('SELECT * FROM morador'), us = this.rows('SELECT * FROM unidade_escala WHERE ativa=1 ORDER BY ordem_ciclo').map(r => new UnidadeEscala(r)); const ancora = this.rows('SELECT data_inicio FROM escala_semanal ORDER BY data_inicio LIMIT 1')[0]?.data_inicio ?? semana; const mapa = rodizio(ms, us, ancora, semana), grupos = us.map(u => { const ts = this.rows('SELECT * FROM tarefa WHERE unidade_id=? AND ativa=1', u.id).map(t => new Tarefa(t)); u.validar(ts); return [u, ts]; }); const escala = Number(this.run('INSERT INTO escala_semanal(data_inicio,data_fim) VALUES(?,?)', semana, somarDias(semana, 6)).lastInsertRowid); for (const [u, ts] of grupos) {
        const m = mapa.get(u.id);
        for (const t of ts)
            for (const j of t.janelas(semana))
                this.run("INSERT INTO etapa_tarefa(escala_id,tarefa_id,responsavel_id,responsavel_nome,unidade_id,unidade_nome,titulo_tarefa,tipo_etapa,data_abertura,data_limite,status,comodo) VALUES(?,?,?,?,?,?,?,?,?,?,'Pendente',?)", escala, t.id, m.id, m.nome, u.id, u.nome, t.titulo, j.tipo_etapa, j.data_abertura, j.data_limite, t.comodo);
    } return escala; }
    configurarHorario(actor, horario) { return this.tx(()=>{this.admin(actor); exigir(typeof horario==='string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(horario),'Horário inválido.');this.run('UPDATE configuracao SET horario_domingo=? WHERE id=1',horario);return horario;}); }
    gerarAutomatico() { return this.tx(()=>{ const agora=this.agora(), dia=agora.slice(0,10), atual=segunda(dia), domingo=somarDias(atual,6), horario=this.one('SELECT horario_domingo FROM configuracao WHERE id=1').horario_domingo; const alvos=[atual]; if(dia===domingo && agora.slice(11,16)>=horario) alvos.push(somarDias(atual,7)); let n=0; for(const semana of alvos){if(!this.rows('SELECT id FROM escala_semanal WHERE data_inicio=?',semana).length){this.gerarInterno(semana);n++;}} return n; }); }
    reatribuir(actor, unidade, novo, justificativa) { return this.tx(()=>{
        const m=this.admin(actor), u=idVal(unidade), destinatario=this.ator(novo), motivo=texto({justificativa},'justificativa',1000), agora=this.agora(), semana=segunda(agora.slice(0,10));
        const etapas=this.rows("SELECT e.* FROM etapa_tarefa e JOIN escala_semanal s ON s.id=e.escala_id WHERE s.data_inicio=? AND e.unidade_id=? AND e.status<>'Concluída'",semana,u).filter(e=>e.responsavel_id!==destinatario.id);
        exigir(etapas.length,'Não há etapas em aberto para reatribuir a esse morador.',409);
        for(const e of etapas){this.run('INSERT INTO reatribuicao(etapa_id,morador_id,morador_nome,novo_id,novo_nome,autor_id,autor_nome,titulo_tarefa,tipo_etapa,comodo,data_hora_registro,observacao) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',e.id,e.responsavel_id,e.responsavel_nome,destinatario.id,destinatario.nome,m.id,m.nome,e.titulo_tarefa,e.tipo_etapa,e.comodo||null,agora,`De ${e.responsavel_nome} para ${destinatario.nome}. Justificativa: ${motivo}`);this.run('UPDATE etapa_tarefa SET responsavel_id=?,responsavel_nome=? WHERE id=?',destinatario.id,destinatario.nome,e.id);}return etapas.length;
    }); }
    ocorrencia(e,h,autor=null) { this.run('INSERT INTO ocorrencia_historico(etapa_id,morador_id,morador_nome,titulo_tarefa,tipo_etapa,tipo_ocorrencia,data_hora_registro,observacao,comodo,autor_id,autor_nome) VALUES(?,?,?,?,?,?,?,?,?,?,?)',e.id,e.responsavel_id,e.responsavel_nome,e.titulo_tarefa,e.tipo_etapa,h.tipo_ocorrencia,h.data_hora_registro,h.observacao,e.comodo||null,autor?.id??null,autor?.nome??'Sistema'); }
    registrarAtraso(e,agora,fim) { const prox=somarDias(e.data_limite.slice(0,10),1), post=prox<=fim?prox:null; this.run("UPDATE etapa_tarefa SET status='Atrasada',data_postergada=? WHERE id=?",post,e.id); if(!this.rows("SELECT id FROM ocorrencia_historico WHERE etapa_id=? AND tipo_ocorrencia='Atraso'",e.id).length) this.ocorrencia(e,new OcorrenciaHistorico('Atraso',agora,post?`Prazo original vencido; obrigação postergada para ${post}. Em aberto até o fim da semana.`:'Prazo vencido no último dia da semana; obrigação encerrada sem transferência.')); }
    concluir(actor,id) { return this.tx(()=>{const m=this.ator(actor),r=this.one('SELECT e.*,s.data_inicio,s.data_fim FROM etapa_tarefa e JOIN escala_semanal s ON s.id=e.escala_id WHERE e.id=?',idVal(id)),e=new EtapaTarefa(r),agora=this.agora(),h=new EscalaSemanal(r).registrarConclusao(e,m,agora);if(h.tipo_ocorrencia==='Conclusão em atraso'&&!this.rows("SELECT id FROM ocorrencia_historico WHERE etapa_id=? AND tipo_ocorrencia='Atraso'",e.id).length)this.registrarAtraso(e,agora,r.data_fim);this.run('UPDATE etapa_tarefa SET status=?,data_conclusao=? WHERE id=?',e.status,e.data_conclusao,e.id);this.ocorrencia(e,h,m);return h;}); }
    atrasos() { return this.tx(()=>{const agora=this.agora();let n=0;for(const r of this.rows("SELECT e.*,s.data_fim FROM etapa_tarefa e JOIN escala_semanal s ON s.id=e.escala_id WHERE e.status='Pendente' AND e.data_limite<?",agora)){this.registrarAtraso(r,agora,r.data_fim);n++;} // preenche a data de postergação nas etapas legadas, sem editar eventos históricos
        for(const e of this.rows("SELECT e.*,s.data_fim FROM etapa_tarefa e JOIN escala_semanal s ON s.id=e.escala_id WHERE e.status='Atrasada' AND e.data_postergada IS NULL AND substr(e.data_limite,1,10)<s.data_fim")){this.run('UPDATE etapa_tarefa SET data_postergada=? WHERE id=?',somarDias(e.data_limite.slice(0,10),1),e.id);}return n;}); }
}
