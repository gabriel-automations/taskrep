import express from 'express';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Auth } from './auth.js';
import { TaskRep } from './servico.js';
import { dataValida, exigir } from './dominio.js';
const root = fileURLToPath(new URL('../', import.meta.url));
const demo = process.env.TASKREP_DEMO_AGORA;
if (demo)
    exigir(/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(demo) && dataValida(demo.slice(0, 10)), 'Relógio de demonstração inválido.');
const caminho = resolve(root, 'data', demo ? 'demo.db' : 'taskrep.db');
const service = new TaskRep(caminho, demo ? { relogio: () => demo } : {});
service.atrasos();
try { service.gerarAutomatico(); } catch(e) { console.error('Geração automática pendente:',e.message); }
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));
const auth = new Auth(service);
const cookie = req => (req.headers.cookie || '').split(';').map(x=>x.trim()).find(x=>x.startsWith('taskrep_session='))?.slice('taskrep_session='.length);
const cookieOpts = {httpOnly:true,sameSite:'strict',path:'/',secure:process.env.TASKREP_HTTPS==='1'};
const attempts = new Map();
app.post('/api/login',(req,res)=>{const key=req.ip;const now=Date.now();for(const [k,v] of attempts)if(v.until<=now)attempts.delete(k);const a=attempts.get(key)||{n:0,until:now+60000};exigir(a.n<12,'Muitas tentativas. Tente novamente em um minuto.',429);a.n++;attempts.set(key,a);const token=auth.entrar(req.body?.email,req.body?.senha);auth.sair(cookie(req));attempts.delete(key);res.cookie('taskrep_session',token,{...cookieOpts,maxAge:8*3600000}).json({ok:true});});
app.post('/api/logout',(req,res)=>{auth.sair(cookie(req));res.clearCookie('taskrep_session',cookieOpts).json({ok:true});});
const actor = req => auth.ator(cookie(req));
app.use('/api',(req,res,next)=>{res.set('Cache-Control','no-store');next();});
app.get('/api/estado', (req, res) => res.json(service.estado(actor(req))));
app.post('/api/moradores', (req, res) => res.json({ id: service.salvarMorador(actor(req), req.body ?? {}) }));
app.post('/api/tarefas', (req, res) => res.json({ id: service.salvarTarefa(actor(req), req.body ?? {}) }));
app.post('/api/configuracao', (req,res)=>res.json({horario:service.configurarHorario(actor(req),req.body?.horario)}));
app.post('/api/reatribuicoes', (req,res)=>res.json({total:service.reatribuir(actor(req),req.body?.unidade_id,req.body?.novo_id,req.body?.justificativa)}));
app.post('/api/escalas', (req, res) => res.json({ id: service.gerar(actor(req), req.body?.semana) }));
app.post('/api/etapas/:id/concluir', (req, res) => res.json(service.concluir(actor(req), req.params.id)));
app.use('/api', (req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }));
app.use(express.static(resolve(root, 'dist')));
app.use((err, req, res, next) => { if (err.status && err.status < 500)
    return res.status(err.status).json({ erro: err.message }); console.error(err); res.status(500).json({ erro: 'Erro interno. Consulte o terminal.' }); });
const timer = setInterval(() => { try {
    service.atrasos();
    service.gerarAutomatico();
}
catch (e) {
    console.error('Erro ao verificar atrasos:', e.message);
} }, 5000);
const server = app.listen(8080, process.env.TASKREP_HOST || '127.0.0.1', () => console.log(`TaskRep: http://127.0.0.1:8080\nBanco: ${caminho}${demo ? '\nRelógio fictício: ' + demo : ''}`));
server.on('error', e => { clearInterval(timer); service.close(); console.error(e.message); process.exitCode = 1; });
for (const signal of ['SIGINT', 'SIGTERM'])
    process.on(signal, () => { clearInterval(timer); server.close(() => { service.close(); process.exit(0); }); });
