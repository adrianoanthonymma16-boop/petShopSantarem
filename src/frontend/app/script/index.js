const modal = document.getElementById('modal-contato');
const linkContato = document.getElementById('link-contato');
const btnFechar = document.querySelector('.fechar-modal');
const title = document.querySelector('.root-title');
let cep = document.getElementById('searchCep');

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

// Abrir o modal ao clicar em "Contato"
linkContato.addEventListener('click', (e) => {
    e.preventDefault(); // Impede o link de tentar navegar
    modal.classList.remove('modal-escondido');
});

// Fechar o modal ao clicar no "X"
btnFechar.addEventListener('click', () => {
    modal.classList.add('modal-escondido');
});

// Fechar o modal ao clicar fora do quadradinho (no fundo escuro)
window.addEventListener('click', (e) => {
    if (e.target === modal) {
        modal.classList.add('modal-escondido');
    }
});

// Função para copiar o texto
// A função agora recebe o botão (elemento) como segundo parâmetro
async function copiarTexto(texto, botao) {
    try {
        await navigator.clipboard.writeText(texto);
        
        // 1. Guarda o texto original ("Copiar")
        const textoOriginal = botao.innerText;
        
        // 2. Transforma em check e adiciona a classe de estilo
        botao.innerText = '✓';
        botao.classList.add('copiado');
        
        // 3. Desativa o botão temporariamente para não spammar clique
        botao.disabled = true;

        // 4. Depois de 2 segundos, volta ao normal
        setTimeout(() => {
            botao.innerText = textoOriginal;
            botao.classList.remove('copiado');
            botao.disabled = false;
        }, 2000);
        
    } catch (err) {
        console.error('Erro ao copiar', err);
    }
}

// recarrega a pagina ao clicar no título
title.addEventListener('click', () => {
    location.reload();
});