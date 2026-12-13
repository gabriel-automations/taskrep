import {randomBytes,scryptSync,timingSafeEqual,createHash} from 'node:crypto';
import {exigir} from './dominio.js';
const digest=t=>createHash('sha256').update(t).digest('hex');
const inicial=id=>`TaskRep-${String(id).padStart(2,'0')}!`;
export class Auth {
 constructor(service){this.service=service;this.sessions=new Map();service.db.exec('CREATE TABLE IF NOT EXISTS credencial (morador_id INTEGER PRIMARY KEY REFERENCES morador(id), salt TEXT NOT NULL, hash TEXT NOT NULL)');this.provisionar();}
 provisionar(){for(const m of this.service.rows('SELECT id FROM morador WHERE id NOT IN (SELECT morador_id FROM credencial)')){const salt=randomBytes(16).toString('hex');this.service.run('INSERT INTO credencial VALUES(?,?,?)',m.id,salt,scryptSync(inicial(m.id),salt,64).toString('hex'));}}
 entrar(email,senha){exigir(typeof email==='string'&&typeof senha==='string'&&email.length<=180&&senha.length<=128,'Credenciais inválidas.',401);this.provisionar();const m=this.service.rows('SELECT m.id,m.ativo,c.salt,c.hash FROM morador m JOIN credencial c ON c.morador_id=m.id WHERE m.email=?',email.trim().toLowerCase())[0];const calc=scryptSync(senha,m?.salt??'salt-invalido',64);exigir(m?.ativo&&timingSafeEqual(calc,Buffer.from(m.hash,'hex')),'E-mail ou senha inválidos.',401);const token=randomBytes(32).toString('hex');for(const [k,v] of this.sessions)if(v.ate<=Date.now())this.sessions.delete(k);this.sessions.set(digest(token),{id:m.id,ate:Date.now()+8*3600000});return token;}
 sair(token){if(token)this.sessions.delete(digest(token));}
 ator(token){const sess=typeof token==='string'&&this.sessions.get(digest(token));exigir(sess&&sess.ate>Date.now(),'Entre para continuar.',401);try{return this.service.ator(sess.id).id;}catch{this.sair(token);exigir(false,'Sessão inválida.',401);}}
}
