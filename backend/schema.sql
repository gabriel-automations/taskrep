PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS morador(id INTEGER PRIMARY KEY,nome TEXT NOT NULL,email TEXT NOT NULL UNIQUE COLLATE NOCASE,data_ingresso TEXT NOT NULL,cargo TEXT NOT NULL,ativo INTEGER NOT NULL CHECK(ativo IN(0,1)));
CREATE TABLE IF NOT EXISTS unidade_escala(id INTEGER PRIMARY KEY,nome TEXT NOT NULL,ordem_ciclo INTEGER NOT NULL UNIQUE,ativa INTEGER NOT NULL CHECK(ativa IN(0,1)));
CREATE TABLE IF NOT EXISTS tarefa(id INTEGER PRIMARY KEY,titulo TEXT NOT NULL,descricao TEXT NOT NULL,regime TEXT NOT NULL,dias_especificos TEXT NOT NULL,peso TEXT NOT NULL CHECK(peso IN('Leve','Pesada')),unidade_id INTEGER NOT NULL REFERENCES unidade_escala(id),ativa INTEGER NOT NULL CHECK(ativa IN(0,1)));
CREATE TABLE IF NOT EXISTS escala_semanal(id INTEGER PRIMARY KEY,data_inicio TEXT NOT NULL UNIQUE,data_fim TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS etapa_tarefa(id INTEGER PRIMARY KEY,escala_id INTEGER NOT NULL REFERENCES escala_semanal(id),tarefa_id INTEGER NOT NULL REFERENCES tarefa(id),responsavel_id INTEGER NOT NULL REFERENCES morador(id),responsavel_nome TEXT NOT NULL,unidade_id INTEGER NOT NULL REFERENCES unidade_escala(id),unidade_nome TEXT NOT NULL,titulo_tarefa TEXT NOT NULL,tipo_etapa TEXT NOT NULL,data_abertura TEXT NOT NULL,data_limite TEXT NOT NULL,status TEXT NOT NULL CHECK(status IN('Pendente','Concluída','Atrasada')),data_conclusao TEXT);
CREATE TABLE IF NOT EXISTS ocorrencia_historico(id INTEGER PRIMARY KEY,etapa_id INTEGER NOT NULL REFERENCES etapa_tarefa(id),morador_id INTEGER NOT NULL REFERENCES morador(id),morador_nome TEXT NOT NULL,titulo_tarefa TEXT NOT NULL,tipo_etapa TEXT NOT NULL,tipo_ocorrencia TEXT NOT NULL,data_hora_registro TEXT NOT NULL,observacao TEXT NOT NULL,UNIQUE(etapa_id,tipo_ocorrencia));
CREATE TRIGGER IF NOT EXISTS historico_sem_update BEFORE UPDATE ON ocorrencia_historico BEGIN SELECT RAISE(ABORT,'Histórico imutável'); END;
CREATE TRIGGER IF NOT EXISTS historico_sem_delete BEFORE DELETE ON ocorrencia_historico BEGIN SELECT RAISE(ABORT,'Histórico imutável'); END;
CREATE TRIGGER IF NOT EXISTS historico_sem_replace BEFORE INSERT ON ocorrencia_historico WHEN EXISTS(SELECT 1 FROM ocorrencia_historico WHERE id=NEW.id OR (etapa_id=NEW.etapa_id AND tipo_ocorrencia=NEW.tipo_ocorrencia)) BEGIN SELECT RAISE(ABORT,'Ocorrência já registrada'); END;
CREATE INDEX IF NOT EXISTS idx_etapas_prazo ON etapa_tarefa(status,data_limite);

CREATE TABLE IF NOT EXISTS transferencia_decano(id INTEGER PRIMARY KEY,ator_id INTEGER NOT NULL REFERENCES morador(id),ator_nome TEXT NOT NULL,anterior_id INTEGER REFERENCES morador(id),anterior_nome TEXT,sucessor_id INTEGER NOT NULL REFERENCES morador(id),sucessor_nome TEXT NOT NULL,cargo_anterior_sucessor TEXT NOT NULL,data_hora TEXT NOT NULL);
CREATE TRIGGER IF NOT EXISTS transferencia_sem_update BEFORE UPDATE ON transferencia_decano BEGIN SELECT RAISE(ABORT,'Histórico imutável'); END;
CREATE TRIGGER IF NOT EXISTS transferencia_sem_delete BEFORE DELETE ON transferencia_decano BEGIN SELECT RAISE(ABORT,'Histórico imutável'); END;
CREATE TRIGGER IF NOT EXISTS transferencia_sem_replace BEFORE INSERT ON transferencia_decano WHEN EXISTS(SELECT 1 FROM transferencia_decano WHERE id=NEW.id) BEGIN SELECT RAISE(ABORT,'Transferência já registrada'); END;

CREATE TABLE IF NOT EXISTS configuracao(id INTEGER PRIMARY KEY CHECK(id=1), horario_domingo TEXT NOT NULL);
INSERT OR IGNORE INTO configuracao VALUES(1,'18:00');
CREATE TABLE IF NOT EXISTS reatribuicao(id INTEGER PRIMARY KEY,etapa_id INTEGER NOT NULL REFERENCES etapa_tarefa(id),morador_id INTEGER NOT NULL REFERENCES morador(id),morador_nome TEXT NOT NULL,novo_id INTEGER NOT NULL REFERENCES morador(id),novo_nome TEXT NOT NULL,autor_id INTEGER NOT NULL REFERENCES morador(id),autor_nome TEXT NOT NULL,titulo_tarefa TEXT NOT NULL,tipo_etapa TEXT NOT NULL,comodo TEXT,data_hora_registro TEXT NOT NULL,observacao TEXT NOT NULL);
CREATE TRIGGER IF NOT EXISTS reatribuicao_sem_update BEFORE UPDATE ON reatribuicao BEGIN SELECT RAISE(ABORT,'Histórico imutável'); END;
CREATE TRIGGER IF NOT EXISTS reatribuicao_sem_delete BEFORE DELETE ON reatribuicao BEGIN SELECT RAISE(ABORT,'Histórico imutável'); END;
CREATE TRIGGER IF NOT EXISTS reatribuicao_sem_replace BEFORE INSERT ON reatribuicao WHEN EXISTS(SELECT 1 FROM reatribuicao WHERE id=NEW.id) BEGIN SELECT RAISE(ABORT,'Ocorrência já registrada'); END;
