// TaskRep — Incremento 1 (MVP)
// Fluxo Normal do Caso de Uso Principal: UC06 — Registrar Conclusão de Etapa
// Classes alinhadas ao Diagrama de Classes de Domínio e Sequência (CSI485)

class Morador {
    constructor(id, nome, cargo) {
        this.id = id;
        this.nome = nome;
        this.cargo = cargo;
        this.ativo = true;
    }
}

class EtapaTarefa {
    constructor(id, unidade, tituloTarefa, tipoEtapa, dataLimite, responsavel) {
        this.id = id;
        this.unidade = unidade;
        this.tituloTarefa = tituloTarefa;
        this.tipoEtapa = tipoEtapa;
        this.dataLimite = dataLimite;
        this.responsavel = responsavel;
        this.status = "Pendente";
        this.dataConclusao = null;
    }

    verificarResponsavelEPendencia(moradorAutenticado) {
        return this.responsavel.id === moradorAutenticado.id && this.status === "Pendente";
    }

    marcarConcluida(dataHoraAtual) {
        this.status = "Concluída";
        this.dataConclusao = dataHoraAtual;
    }
}

class OcorrenciaHistorico {
    constructor(tipoOcorrencia, dataHoraRegistro, etapa, morador, observacao) {
        this.tipoOcorrencia = tipoOcorrencia;
        this.dataHoraRegistro = dataHoraRegistro;
        this.etapa = etapa;
        this.morador = morador;
        this.observacao = observacao;
    }
}

class EscalaSemanal {
    constructor(dataInicio, dataFim) {
        this.dataInicio = dataInicio;
        this.dataFim = dataFim;
        this.vigente = true;
        this.etapas = [];
        this.historico = [];
    }

    registrarConclusao(etapaId, moradorAutenticado) {
        const etapa = this.etapas.find((e) => e.id === etapaId);
        if (!etapa || !etapa.verificarResponsavelEPendencia(moradorAutenticado)) {
            return null;
        }

        const agora = new Date().toLocaleString("pt-BR");
        etapa.marcarConcluida(agora);

        // UC08 incluído obrigatoriamente no UC06
        const registro = new OcorrenciaHistorico(
            "Conclusão",
            agora,
            etapa,
            moradorAutenticado,
            `Etapa "${etapa.tipoEtapa}" concluída dentro do prazo.`
        );
        this.historico.unshift(registro);
        return registro;
    }
}

// --- Dados fictícios da República Alambique (8 moradores / escala vigente) ---
const moradores = [
    new Morador(1, "Guilherme Augusto", "Decano"),
    new Morador(2, "Gabriel Santos", "Sênior"),
    new Morador(3, "João Vitor", "Sênior"),
    new Morador(4, "Vinícius Cardoso", "Morador"),
    new Morador(5, "Lucas Almeida", "Morador"),
    new Morador(6, "Pedro Henrique", "Morador"),
    new Morador(7, "Matheus Costa", "Morador"),
    new Morador(8, "Rafael Lima", "Morador")
];

const escalaAtual = new EscalaSemanal("30/11/2026", "06/12/2026");
escalaAtual.etapas = [
    new EtapaTarefa(101, "Unidade 01", "Cozinha e Fogão", "Limpeza Principal (Seg)", "30/11/2026 23:59", moradores[1]),
    new EtapaTarefa(102, "Unidade 01", "Cozinha e Fogão", "Manutenção Flexível (Ter–Qui)", "03/12/2026 23:59", moradores[1]),
    new EtapaTarefa(103, "Unidade 02", "Banheiro Social", "Limpeza Principal (Seg)", "30/11/2026 23:59", moradores[0]),
    new EtapaTarefa(104, "Unidade 03", "Sala e Varanda", "Limpeza Principal (Seg)", "30/11/2026 23:59", moradores[2]),
    new EtapaTarefa(105, "Unidade 04", "Área de Serviço e Lixo", "Dias Específicos (Ter/Sex)", "01/12/2026 23:59", moradores[3]),
    new EtapaTarefa(106, "Unidade 05", "Corredor + Lavabo (Agrupadas)", "Limpeza Principal (Seg)", "30/11/2026 23:59", moradores[4]),
    new EtapaTarefa(107, "Unidade 06", "Varrição Áreas Comuns", "Regime Diário", "30/11/2026 23:59", moradores[5]),
    new EtapaTarefa(108, "Unidade 07", "Churrasqueira e Quintal", "Limpeza Principal (Sex)", "04/12/2026 23:59", moradores[6]),
    new EtapaTarefa(109, "Unidade 08", "Geladeira + Despensa (Agrupadas)", "Limpeza Principal (Sex)", "04/12/2026 23:59", moradores[7])
];

// Registro inicial fictício para demonstrar o histórico ativo
escalaAtual.historico.push(
    new OcorrenciaHistorico(
        "Conclusão",
        "30/11/2026 14:20:00",
        escalaAtual.etapas[2],
        moradores[0],
        "Registro inicial de exemplo da escala semanal."
    )
);

let moradorAtual = moradores[1]; // Inicia autenticado como Gabriel Santos

const moradorSelect = document.getElementById("moradorSelect");
const minhasEtapasBody = document.getElementById("minhasEtapasBody");
const historicoBody = document.getElementById("historicoBody");
const feedbackBanner = document.getElementById("feedbackBanner");

function inicializarSeletor() {
    moradores.forEach((m) => {
        const opt = document.createElement("option");
        opt.value = m.id;
        opt.textContent = `${m.nome} (${m.cargo})`;
        if (m.id === moradorAtual.id) opt.selected = true;
        moradorSelect.appendChild(opt);
    });

    moradorSelect.addEventListener("change", (e) => {
        const idSelecionado = Number(e.target.value);
        moradorAtual = moradores.find((m) => m.id === idSelecionado);
        feedbackBanner.classList.add("hidden");
        renderizarTudo();
    });
}

function executarUC06(etapaId) {
    const registro = escalaAtual.registrarConclusao(etapaId, moradorAtual);
    if (registro) {
        feedbackBanner.textContent = `Conclusão registrada! "${registro.etapa.tituloTarefa} — ${registro.etapa.tipoEtapa}" marcada como Concluída e gravada no Histórico Imutável às ${registro.dataHoraRegistro}.`;
        feedbackBanner.classList.remove("hidden");
        renderizarTudo();
    }
}

function renderizarTudo() {
    const etapasDoMorador = escalaAtual.etapas.filter(
        (e) => e.responsavel.id === moradorAtual.id
    );

    minhasEtapasBody.innerHTML = etapasDoMorador
        .map((e) => {
            const concluida = e.status === "Concluída";
            return `
        <tr>
          <td>${e.unidade}</td>
          <td><strong>${e.tituloTarefa}</strong></td>
          <td>${e.tipoEtapa}</td>
          <td>${e.dataLimite}</td>
          <td><span class="status ${concluida ? "status-concluida" : "status-pendente"}">${e.status}</span></td>
          <td>
            ${concluida
                    ? `<button class="btn-done" disabled>Concluída em ${e.dataConclusao}</button>`
                    : `<button class="btn-concluir" onclick="executarUC06(${e.id})">Concluir Etapa</button>`
                }
          </td>
        </tr>
      `;
        })
        .join("");

    historicoBody.innerHTML = escalaAtual.historico
        .map(
            (h) => `
      <tr>
        <td>${h.dataHoraRegistro}</td>
        <td><strong>${h.tipoOcorrencia}</strong></td>
        <td>${h.morador.nome}</td>
        <td>${h.etapa.tituloTarefa} (${h.etapa.tipoEtapa})</td>
        <td>${h.observacao}</td>
      </tr>
    `
        )
        .join("");
}

inicializarSeletor();
renderizarTudo();