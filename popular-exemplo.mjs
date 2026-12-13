// TaskRep 2.5 — dados inteiramente fictícios, para demonstração acadêmica.
// Execute na raiz do projeto, com o servidor parado e sem banco taskrep.db existente.
import { mkdirSync, mkdtempSync, existsSync, copyFileSync, constants, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TaskRep } from './backend/servico.js';
import { agoraLocal, segunda, somarDias } from './backend/dominio.js';
import { Auth } from './backend/auth.js';

const root = fileURLToPath(new URL('.', import.meta.url));
const dir = join(root, 'data');
const destino = join(dir, 'taskrep.db');
if ([destino, destino+'-wal', destino+'-shm', destino+'-journal'].some(existsSync)) {
  console.error('Banco existente. Pare o servidor e guarde a pasta data em backup antes de executar. Nenhum dado foi alterado.');
  process.exit(1);
}
mkdirSync(dir, {recursive:true});
const tmp = mkdtempSync(join(dir, '.exemplo-'));
const arquivo = join(tmp, 'taskrep.db');
const agora = agoraLocal();
const semanaAtual = segunda(agora.slice(0,10));
const inicio = somarDias(semanaAtual, -21);
let relogio = inicio+'T00:00:00';
let s;
const hora = (n) => String(n).padStart(2,'0');
// Mistura estável por etapa: distribuição variada, sem depender de Math.random.
const sorte = (n) => { let x = Math.imul(n+313, 0x9e3779b1); x ^= x>>>16; x=Math.imul(x,0x85ebca6b); return (x>>>0)%100; };
try {
  s = new TaskRep(arquivo, {relogio:()=>relogio});
  new Auth(s);
  for(let w=0;w<=3;w++) {
    const seg = somarDias(inicio,w*7), dom = somarDias(seg,6);
    const escala = s.one('SELECT id FROM escala_semanal WHERE data_inicio=?',seg).id;
    const etapas = s.rows('SELECT * FROM etapa_tarefa WHERE escala_id=? ORDER BY id',escala);
    const eventos=[];
    // Conclusões normais, em atraso e não realizadas. Uma etapa flexível é cumprida em um único dia.
    for(const e of etapas){
      const r=sorte(e.id), aberto=e.data_abertura.slice(0,10), prazo=e.data_limite.slice(0,10);
      if(r>=94) continue;
      let dia=aberto;
      if(r>=82 && prazo<dom) dia=somarDias(prazo,1+(r%2 && somarDias(prazo,2)<=dom?1:0));
      else if(e.tipo_etapa==='Manutenção flexível') dia=somarDias(aberto,sorte(e.id+997)%3);
      // Espalha os horários entre manhã e noite.
      const h=8+sorte(e.id+37)%13, m=sorte(e.id+1009)%60;
      const quando=`${dia}T${hora(h)}:${hora(m)}:00`;
      if(quando<=agora) eventos.push({quando,e});
    }
    // Faz a passagem dos dias e a publicação real do domingo usando as regras do serviço.
    for(let d=0;d<=6;d++) {
      const dia=somarDias(seg,d);
      eventos.push({quando:dia+'T00:00:00'});
    }
    eventos.push({quando:dom+'T18:00:00',gerar:true});
    eventos.sort((a,b)=>a.quando.localeCompare(b.quando));
    for(const ev of eventos){
      if(ev.quando>agora) break;
      relogio=ev.quando;
      s.atrasos();
      if(ev.gerar) s.gerarAutomatico();
      if(ev.e) s.concluir(ev.e.responsavel_id,ev.e.id);
    }
  }
  relogio=agora; s.atrasos(); s.gerarAutomatico();
  const resumo=s.rows(`SELECT s.data_inicio, COUNT(*) total,
     SUM(e.status='Concluída' AND e.data_conclusao<=e.data_limite) no_prazo,
     SUM(e.status='Concluída' AND e.data_conclusao>e.data_limite) feitas_em_atraso,
     SUM(e.status='Atrasada') atrasadas, SUM(e.status='Pendente') pendentes
     FROM escala_semanal s JOIN etapa_tarefa e ON e.escala_id=s.id GROUP BY s.id ORDER BY s.data_inicio`);
  const eventos=s.one('SELECT COUNT(*) n FROM ocorrencia_historico').n;
  if(s.rows('PRAGMA foreign_key_check').length || s.one('PRAGMA integrity_check').integrity_check!=='ok') throw Error('Falha de integridade');
  s.close(); s=null;
  copyFileSync(arquivo,destino,constants.COPYFILE_EXCL);
  writeFileSync(join(dir,'EXEMPLO-FICTICIO.txt'),`Dados sintéticos para demonstração acadêmica do TaskRep. Não representam utilização real, validação pelo cliente ou resultados de testes de aceitação.\nGerados em ${agora} (São Paulo).\n`,'utf8');
  console.log('Banco de EXEMPLO FICTÍCIO criado:',destino);
  console.table(resumo); console.log('Ocorrências fictícias:',eventos);
} finally {
  if(s) s.close();
  rmSync(tmp,{recursive:true,force:true});
}
