const modal = document.getElementById('modal-contato');
const linkContato = document.getElementById('link-contato');
const btnFechar = modal ? modal.querySelector('.fechar-modal') : null;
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

/* --- Galeria "Nossos clientes": modal com carrossel arrastável --- */
const modalGaleria = document.getElementById('modal-galeria');

if (modalGaleria) {
    const abrirGaleria = document.getElementById('abrirGaleria');
    const fecharGaleria = document.getElementById('fecharGaleria');
    const trilha = document.getElementById('galeriaTrilha');
    const setaAnterior = document.getElementById('galeriaAnterior');
    const setaProxima = document.getElementById('galeriaProxima');
    const pontos = document.getElementById('galeriaPontos');
    const contador = document.getElementById('galeriaContador');
    const slides = trilha ? [...trilha.querySelectorAll('.galeria-slide')] : [];

    let ultimoFocoGaleria = null;
    let indiceGaleria = 0;
    let quadro = 0;
    let arrastando = false;
    let inicioX = 0;
    let scrollInicial = 0;

    const semMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Distância de rolagem que centraliza o slide na área visível do carrossel
    function posicaoDoSlide(indice) {
        const slide = slides[indice];
        if (!slide) return 0;

        const caixaTrilha = trilha.getBoundingClientRect();
        const caixaSlide = slide.getBoundingClientRect();

        return trilha.scrollLeft
            + (caixaSlide.left - caixaTrilha.left)
            - (trilha.clientWidth - caixaSlide.width) / 2;
    }

    function indiceMaisProximo() {
        if (slides.length === 0) return 0;

        // Nos extremos, o slide não consegue ficar centralizado: encosta e conta como primeiro/último
        const maximo = trilha.scrollWidth - trilha.clientWidth;
        if (trilha.scrollLeft <= 2) return 0;
        if (maximo > 0 && trilha.scrollLeft >= maximo - 2) return slides.length - 1;

        const caixaTrilha = trilha.getBoundingClientRect();
        const centroTrilha = caixaTrilha.left + caixaTrilha.width / 2;
        let melhor = 0;
        let menorDistancia = Infinity;

        slides.forEach((slide, indice) => {
            const caixa = slide.getBoundingClientRect();
            const distancia = Math.abs(caixa.left + caixa.width / 2 - centroTrilha);
            if (distancia < menorDistancia) {
                menorDistancia = distancia;
                melhor = indice;
            }
        });

        return melhor;
    }

    function atualizarGaleria(indice) {
        if (slides.length === 0) return;

        indiceGaleria = Math.max(0, Math.min(slides.length - 1, indice));

        if (contador) contador.textContent = `${indiceGaleria + 1} / ${slides.length}`;
        if (setaAnterior) setaAnterior.disabled = indiceGaleria === 0;
        if (setaProxima) setaProxima.disabled = indiceGaleria === slides.length - 1;

        const botoes = pontos ? [...pontos.children] : [];
        botoes.forEach((ponto, i) => {
            if (i === indiceGaleria) ponto.setAttribute('aria-current', 'true');
            else ponto.removeAttribute('aria-current');
        });
    }

    function irPara(indice, suave = true) {
        if (slides.length === 0) return;

        const alvo = Math.max(0, Math.min(slides.length - 1, indice));
        trilha.scrollTo({
            left: posicaoDoSlide(alvo),
            behavior: suave && !semMovimento() ? 'smooth' : 'auto',
        });

        atualizarGaleria(alvo);
    }

    // Dots gerados a partir dos slides: o HTML não repete a contagem
    if (pontos) {
        slides.forEach((_, indice) => {
            const ponto = document.createElement('button');
            ponto.type = 'button';
            ponto.className = 'galeria-ponto';
            ponto.setAttribute('aria-label', `Ir para a foto ${indice + 1} de ${slides.length}`);
            ponto.addEventListener('click', () => irPara(indice));
            pontos.appendChild(ponto);
        });
    }

    if (setaAnterior) setaAnterior.addEventListener('click', () => irPara(indiceGaleria - 1));
    if (setaProxima) setaProxima.addEventListener('click', () => irPara(indiceGaleria + 1));

    if (trilha) {
        // Atualiza contador, setas e dots enquanto o usuário rola/arrasta
        trilha.addEventListener('scroll', () => {
            if (quadro) return;
            quadro = requestAnimationFrame(() => {
                quadro = 0;
                atualizarGaleria(indiceMaisProximo());
            });
        }, { passive: true });

        // Arraste com mouse/caneta. No toque, a rolagem nativa com snap assume.
        trilha.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'touch' || e.button !== 0) return;

            arrastando = true;
            inicioX = e.clientX;
            scrollInicial = trilha.scrollLeft;
            trilha.setPointerCapture(e.pointerId);
            trilha.classList.add('arrastando');
        });

        trilha.addEventListener('pointermove', (e) => {
            if (!arrastando) return;

            e.preventDefault();
            trilha.scrollLeft = scrollInicial - (e.clientX - inicioX);
        });

        function encerrarArraste(e) {
            if (!arrastando) return;

            arrastando = false;
            trilha.classList.remove('arrastando');
            if (trilha.hasPointerCapture(e.pointerId)) trilha.releasePointerCapture(e.pointerId);

            // Encaixa no slide mais próximo ao soltar
            irPara(indiceMaisProximo());
        }

        trilha.addEventListener('pointerup', encerrarArraste);
        trilha.addEventListener('pointercancel', encerrarArraste);
        trilha.addEventListener('dragstart', (e) => e.preventDefault());

        // Teclado: setas, Home e End navegam o carrossel focado
        trilha.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight') {
                e.preventDefault();
                irPara(indiceGaleria + 1);
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                irPara(indiceGaleria - 1);
            } else if (e.key === 'Home') {
                e.preventDefault();
                irPara(0);
            } else if (e.key === 'End') {
                e.preventDefault();
                irPara(slides.length - 1);
            }
        });
    }

    function focaveisNaGaleria() {
        return [...modalGaleria.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
            .filter((el) => !el.disabled && el.getClientRects().length > 0);
    }

    function abrirModalGaleria() {
        ultimoFocoGaleria = document.activeElement;
        modalGaleria.classList.remove('modal-escondido');

        // Trava a rolagem do fundo e compensa a barra que desaparece
        const larguraBarra = window.innerWidth - document.documentElement.clientWidth;
        document.body.style.overflow = 'hidden';
        if (larguraBarra > 0) document.body.style.paddingRight = `${larguraBarra}px`;

        // Com o painel visível, mede os slides e começa do primeiro
        irPara(0, false);
        modalGaleria.focus();
    }

    function fecharModalGaleria() {
        modalGaleria.classList.add('modal-escondido');
        document.body.style.overflow = '';
        document.body.style.paddingRight = '';

        if (ultimoFocoGaleria) ultimoFocoGaleria.focus();
        ultimoFocoGaleria = null;
    }

    if (abrirGaleria) abrirGaleria.addEventListener('click', abrirModalGaleria);
    if (fecharGaleria) fecharGaleria.addEventListener('click', fecharModalGaleria);

    // Clique no véu (fora do painel) fecha
    modalGaleria.addEventListener('click', (e) => {
        if (e.target === modalGaleria) fecharModalGaleria();
    });

    // Esc fecha; Tab não escapa do diálogo
    document.addEventListener('keydown', (e) => {
        if (modalGaleria.classList.contains('modal-escondido')) return;

        if (e.key === 'Escape') {
            e.preventDefault();
            fecharModalGaleria();
            return;
        }

        if (e.key !== 'Tab') return;

        const focaveis = focaveisNaGaleria();
        if (focaveis.length === 0) return;

        const primeiro = focaveis[0];
        const ultimo = focaveis[focaveis.length - 1];

        if (e.shiftKey && (document.activeElement === primeiro || document.activeElement === modalGaleria)) {
            e.preventDefault();
            ultimo.focus();
        } else if (!e.shiftKey && document.activeElement === ultimo) {
            e.preventDefault();
            primeiro.focus();
        }
    });

    // Girar o celular ou redimensionar: mantém o slide atual centralizado
    window.addEventListener('resize', () => {
        if (modalGaleria.classList.contains('modal-escondido')) return;
        irPara(indiceGaleria, false);
    });

    atualizarGaleria(0);
}