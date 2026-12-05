const modal = document.getElementById('modal-contato');
const linkContato = document.getElementById('link-contato');
const btnFechar = document.querySelector('.fechar-modal');
const title = document.querySelector('.root-title');
let cep = document.getElementById('searchCep');
const statusCopia = document.querySelector('.status-copia');

// Troque aqui a porta se mudar o PORT_SERVER no .env
const API_URL = 'http://localhost:1234';

// validação primaria se foi digitada apenas numeros no input e colocando - apos os 5 primeiros digitos sem deixar passar de 9 digitos
let debounceTimer;

cep.addEventListener('input', () => {
    // 1. Remove tudo que não for número e limita a 8 dígitos
    const digitos = cep.value.replace(/[^0-9]/g, '').slice(0, 8);

    // 2. Devolve o valor formatado para o input (hífen após o 5º dígito)
    cep.value = digitos.length > 5
        ? `${digitos.slice(0, 5)}-${digitos.slice(5)}`
        : digitos;

    // 3. Só busca quando o CEP estiver completo (evita request a cada tecla)
    clearTimeout(debounceTimer);
    if (digitos.length !== 8) return;

    debounceTimer = setTimeout(() => buscarCep(digitos), 400);
});

async function buscarCep(digitos) {
    try {
        const response = await fetch(`${API_URL}/cep/${digitos}`);
        const data = await response.json();

        if (!response.ok) {
            console.warn('CEP não encontrado:', data.error);
            return;
        }

        console.log(data);
    } catch (error) {
        console.error('Error:', error);
    }
}

/* --- Dialog de contatos --- */
let ultimoFoco = null;

function focaveisNoModal() {
    return [...modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
        .filter((el) => !el.disabled && el.getClientRects().length > 0);
}

function abrirModal() {
    ultimoFoco = document.activeElement;
    modal.classList.remove('modal-escondido');

    // Trava a rolagem do fundo e compensa a barra que desaparece (evita o "pulo" da página)
    const larguraBarra = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (larguraBarra > 0) document.body.style.paddingRight = `${larguraBarra}px`;

    modal.focus(); // tabindex="-1": o leitor de tela anuncia título e descrição
}

function fecharModal() {
    modal.classList.add('modal-escondido');
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';

    if (ultimoFoco) ultimoFoco.focus(); // devolve o foco a quem abriu
    ultimoFoco = null;
}

// Esc fecha; Tab não escapa do diálogo
document.addEventListener('keydown', (e) => {
    if (modal.classList.contains('modal-escondido')) return;

    if (e.key === 'Escape') {
        e.preventDefault();
        fecharModal();
        return;
    }

    if (e.key !== 'Tab') return;

    const focaveis = focaveisNoModal();
    if (focaveis.length === 0) return;

    const primeiro = focaveis[0];
    const ultimo = focaveis[focaveis.length - 1];

    if (e.shiftKey && (document.activeElement === primeiro || document.activeElement === modal)) {
        e.preventDefault();
        ultimo.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primeiro.focus();
    }
});

if (linkContato) {
    linkContato.addEventListener('click', (e) => {
        e.preventDefault();
        abrirModal();
    });
}

if (btnFechar) btnFechar.addEventListener('click', fecharModal);

// Clique no véu (fora do painel) fecha
modal.addEventListener('click', (e) => {
    if (e.target === modal) fecharModal();
});

/* --- Copiar contato --- */
async function copiarTexto(texto, botao) {
    if (botao.dataset.copiando === '1') return; // clique repetido não empilha timeouts
    botao.dataset.copiando = '1';

    try {
        await copiarParaAreaDeTransferencia(texto);

        const rotuloOriginal = botao.textContent;
        const nomeAcessivel = botao.getAttribute('aria-label');
        const canal = botao.dataset.rotulo || 'contato';

        botao.textContent = 'Copiado';
        botao.setAttribute('aria-label', `Copiado: ${canal}`);
        botao.classList.add('copiado');
        if (statusCopia) statusCopia.textContent = `${canal} copiado para a área de transferência.`;

        setTimeout(() => {
            botao.textContent = rotuloOriginal;
            botao.setAttribute('aria-label', nomeAcessivel);
            botao.classList.remove('copiado');
            botao.dataset.copiando = '0';
        }, 2000);
    } catch (erro) {
        botao.dataset.copiando = '0';
        console.error('Não foi possível copiar:', erro);
        if (statusCopia) statusCopia.textContent = 'Não foi possível copiar. Selecione o contato e copie manualmente.';
    }
}

// navigator.clipboard só existe em contexto seguro (https ou localhost);
// abrir o arquivo direto do disco cai no fallback.
async function copiarParaAreaDeTransferencia(texto) {
    if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(texto);
        return;
    }

    const campo = document.createElement('textarea');
    campo.value = texto;
    campo.setAttribute('readonly', '');
    campo.style.position = 'fixed';
    campo.style.top = '0';
    campo.style.opacity = '0';
    document.body.appendChild(campo);
    campo.select();

    const copiou = document.execCommand('copy');
    campo.remove();

    if (!copiou) throw new Error('execCommand("copy") falhou');
}

// recarrega a pagina ao clicar no título
if (title) {
    title.addEventListener('click', () => {
        location.reload();
    });
}