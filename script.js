document.addEventListener('DOMContentLoaded', () => {
    const leadForm = document.getElementById('leadForm');
    const nomeInput = document.getElementById('nome');
    const nomeLimite = document.getElementById('nome-limite');
    const emailInput = document.getElementById('email');
    const emailAviso = document.getElementById('email-aviso');
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const dddInput = document.getElementById('ddd');
    const dddAviso = document.getElementById('ddd-aviso');
    const telefoneInput = document.getElementById('telefone');
    const telefoneAviso = document.getElementById('telefone-aviso');
    // Códigos nacionais atribuídos às áreas de numeração brasileiras.
    const dddRegex = /^(?:1[1-9]|2[12478]|3[1-578]|4[1-9]|5[1345]|6[1-9]|7[134579]|8[1-9]|9[1-9])$/;
    const telefoneRegex = /^\d{5}-\d{4}$/;

    nomeInput.addEventListener('input', () => {
        nomeLimite.textContent = nomeInput.value.length >= nomeInput.maxLength
            ? 'Limite de 40 caracteres atingido.'
            : '';
    });

    emailInput.addEventListener('input', updateEmailWarning);

    function updateEmailWarning() {
        const email = emailInput.value.trim();
        const invalid = email !== '' && !emailRegex.test(email);
        emailAviso.textContent = invalid ? 'Por favor, insira um endereço de e-mail válido.' : '';
        emailInput.setAttribute('aria-invalid', String(invalid));
    }

    function updateDddWarning(required = false) {
        const invalid = (required || dddInput.value !== '') && !dddRegex.test(dddInput.value);
        dddAviso.textContent = invalid ? 'Informe um DDD brasileiro válido com 2 dígitos.' : '';
        dddInput.setAttribute('aria-invalid', String(invalid));
    }

    function updateTelefoneWarning(required = false) {
        const invalid = (required || telefoneInput.value !== '') && !telefoneRegex.test(telefoneInput.value);
        telefoneAviso.textContent = invalid ? 'Informe um telefone com 9 dígitos.' : '';
        telefoneInput.setAttribute('aria-invalid', String(invalid));
    }

    dddInput.addEventListener('input', () => {
        dddInput.value = dddInput.value.replace(/\D/g, '').slice(0, 2);
        updateDddWarning();
    });
    dddInput.addEventListener('invalid', () => updateDddWarning(true));

    telefoneInput.addEventListener('beforeinput', (event) => {
        const start = telefoneInput.selectionStart;
        if (start !== telefoneInput.selectionEnd || telefoneInput.value[5] !== '-') {
            return;
        }
        if (event.inputType === 'deleteContentBackward' && start === 6) {
            telefoneInput.setSelectionRange(4, 5);
        } else if (event.inputType === 'deleteContentForward' && start === 5) {
            telefoneInput.setSelectionRange(6, 7);
        }
    });
    telefoneInput.addEventListener('input', () => {
        const cursor = telefoneInput.selectionStart;
        const digitsBeforeCursor = telefoneInput.value.slice(0, cursor).replace(/\D/g, '').length;
        const digits = telefoneInput.value.replace(/\D/g, '').slice(0, 9);
        telefoneInput.value = digits.length > 5
            ? `${digits.slice(0, 5)}-${digits.slice(5)}`
            : digits;
        const newCursor = Math.min(digitsBeforeCursor, digits.length);
        const position = newCursor > 5 ? newCursor + 1 : newCursor;
        telefoneInput.setSelectionRange(position, position);
        updateTelefoneWarning();
    });
    telefoneInput.addEventListener('invalid', () => updateTelefoneWarning(true));

    leadForm.addEventListener('submit', async function(event) {
        event.preventDefault(); // Impede o recarregamento da página

        // Elementos do formulário e mensagem
        const submitButton = document.querySelector('.submit-btn');
        
        // Resetando a mensagem
        showMessage('', 'none');

        // 1. Coleta e validação dos dados
        const nome = nomeInput.value.trim();
        const email = emailInput.value.trim(); // Captura o valor do email
        const ddd = dddInput.value.trim();
        const telefone = telefoneInput.value.trim();

        if (nome.length < 2) {
            showMessage('O nome completo deve ter pelo menos 2 caracteres.', 'error');
            return;
        }

        if (nomeInput.value.length > nomeInput.maxLength) {
            showMessage('O nome completo deve ter no máximo 40 caracteres.', 'error');
            return;
        }

        // Validação do e-mail com Expressão Regular
        if (!emailRegex.test(email)) {
            showMessage('Por favor, insira um endereço de e-mail válido.', 'error');
            return;
        }

        if (!dddRegex.test(ddd)) {
            updateDddWarning(true);
            showMessage('Informe um DDD brasileiro válido com 2 dígitos.', 'error');
            return;
        }
        
        if (!telefoneRegex.test(telefone)) {
            updateTelefoneWarning(true);
            showMessage('Informe um telefone com 9 dígitos (ex: 99999-9999).', 'error');
            return;
        }

        // 2. Preparação dos dados para a API (com o email)
        const telefoneCompleto = `(${ddd}) ${telefone}`;
        const leadData = {
            nome: nome,
            email: email, // Adiciona o email ao objeto
            telefone: telefoneCompleto
        };

        // 3. Configurações da API do Supabase
        const config = window.SUPABASE_CONFIG;
        if (!config || !config.url || !config.anonKey) {
            showMessage('Configuração do Supabase ausente. Verifique a configuração local ou a implantação do site.', 'error');
            return;
        }
        const supabaseUrl = `${config.url}/rest/v1/Leads`;
        const supabaseApiKey = config.anonKey;

        // Desabilita o botão para evitar múltiplos envios
        submitButton.disabled = true;
        submitButton.textContent = 'ENVIANDO...';

        try {
            // 4. Envio dos dados para o Supabase via API REST
            const response = await fetch(supabaseUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'apikey': supabaseApiKey,
                    'Authorization': `Bearer ${supabaseApiKey}`,
                    'Prefer': 'return=minimal'
                },
                body: JSON.stringify(leadData)
            });

            // 5. Tratamento da resposta
            if (response.ok) {
                showMessage('Cadastro realizado com sucesso!', 'success');
                leadForm.reset(); // Limpa o formulário
                nomeLimite.textContent = '';
                updateEmailWarning();
                updateDddWarning();
                updateTelefoneWarning();
            } else {
                const errorData = await response.json();
                const errorMessage = errorData.message || `Erro ${response.status}: Não foi possível realizar o cadastro.`;
                showMessage(errorMessage, 'error');
            }

        } catch (error) {
            console.error('Erro na requisição:', error);
            showMessage('Erro de conexão. Por favor, tente novamente.', 'error');
        } finally {
            // Reabilita o botão após a conclusão
            submitButton.disabled = false;
            submitButton.textContent = 'CADASTRAR';
        }
    });

    // Função auxiliar para exibir mensagens
    function showMessage(text, type) {
        const messageDiv = document.getElementById('message');
        messageDiv.textContent = text;
        
        messageDiv.className = 'message';
        if (type === 'success' || type === 'error') {
            messageDiv.classList.add(type);
            messageDiv.style.display = 'block';
        } else {
            messageDiv.style.display = 'none';
        }
    }
});