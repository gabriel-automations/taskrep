import { DatabaseSync } from 'node:sqlite';
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
export function abrirBanco(caminho) { if (caminho !== ':memory:')
    mkdirSync(dirname(caminho), { recursive: true }); const db = new DatabaseSync(caminho); db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA recursive_triggers=ON;'); db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')); transacao(db, () => {
        const adicionar = (t,c,def) => {if (!db.prepare(`PRAGMA table_info(${t})`).all().some(x=>x.name===c)) db.exec(`ALTER TABLE ${t} ADD COLUMN ${c} ${def}`);};
        adicionar('tarefa','comodo',"TEXT NOT NULL DEFAULT ''");
        adicionar('etapa_tarefa','comodo',"TEXT NOT NULL DEFAULT ''");
        adicionar('etapa_tarefa','data_postergada','TEXT');
        adicionar('ocorrencia_historico','comodo','TEXT');
        adicionar('ocorrencia_historico','autor_id','INTEGER REFERENCES morador(id)');
        adicionar('ocorrencia_historico','autor_nome','TEXT');
        db.exec("UPDATE morador SET cargo='Conselheiro' WHERE cargo='Sênior'");
        db.exec("UPDATE tarefa SET comodo=CASE WHEN titulo IN ('Louça','Geladeira','Fogão / Micro-ondas') THEN 'Cozinha' WHEN titulo='Lixo' THEN 'Áreas comuns' ELSE titulo END WHERE comodo=''");
    }); return db; }
export function transacao(db, fn) { db.exec('BEGIN IMMEDIATE'); try {
    const r = fn();
    db.exec('COMMIT');
    return r;
}
catch (e) {
    db.exec('ROLLBACK');
    throw e;
} }
