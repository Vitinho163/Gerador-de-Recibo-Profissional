let datePickerInst, alertaTimer;

const camposConfig = {
    'PIX': { painel: 'campoPix', req: ['inputChavePix', 'inputNomePix'] },
    'Cartão': { painel: 'campoCartao', req: ['inputBandeira'] },
    'Boleto': { painel: 'campoBoleto', req: ['inputBancoBoleto', 'inputNumBoleto'] },
    'Transferência': { painel: 'campoTransferencia', req: ['inputBancoTransf'] },
    'Cheque': { painel: 'campoCheque', req: ['inputBancoCheque', 'inputNumCheque'] },
    'Depósito': { painel: 'campoDeposito', req: ['inputBancoDep', 'inputAgenciaDep', 'inputContaDep'] },
    'Outros': { painel: 'campoOutros', req: ['inputDescOutros'] },
    'Dinheiro': { painel: null, req: [] }
};

window.onload = () => {
    document.getElementById('inputCidade').value = "Francisco Morato";
    datePickerInst = flatpickr("#inputData", {
        locale: "pt", dateFormat: "Y-m-d", altInput: true, altFormat: "d/m/Y", defaultDate: "today",
        onChange: atualizarRecibo
    });

    const inputVias = document.getElementById('inputVias');
    const toggleVias = document.getElementById('toggleVias');
    const toggleCircle = document.getElementById('toggleCircle');
    inputVias.addEventListener('change', () => {
        if (inputVias.checked) {
            toggleVias.classList.remove('bg-slate-300');
            toggleVias.classList.add('bg-blue-500');
            toggleCircle.classList.add('translate-x-6');
        } else {
            toggleVias.classList.remove('bg-blue-500');
            toggleVias.classList.add('bg-slate-300');
            toggleCircle.classList.remove('translate-x-6');
        }
    });

    atualizarRecibo();
};

const mostrarAlerta = (msg) => {
    const toast = document.getElementById('toast-alert');
    document.getElementById('toast-msg').innerHTML = msg;
    toast.classList.remove('translate-x-full', 'opacity-0');
    clearTimeout(alertaTimer);
    alertaTimer = setTimeout(fecharAlerta, 5000);
};

const fecharAlerta = () => document.getElementById('toast-alert').classList.add('translate-x-full', 'opacity-0');

const getVal = (id) => document.getElementById(id).value;
const setTxt = (id, txt, padrao = "_______________________") => document.getElementById(id).innerText = txt || padrao;

const formatarData = (dataIso) => {
    if(!dataIso) return "___/___/_____";
    const partes = dataIso.split('-');
    return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : "___/___/_____";
};

const aplicarMascara = (input) => {
    let v = input.value.replace(/\D/g, ""); 
    if (v.length <= 11) v = v.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
    else v = v.replace(/^(\d{2})(\d)/, "$1.$2").replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d)/, ".$1/$2").replace(/(\d{4})(\d{1,2})$/, "$1-$2");
    input.value = v.substring(0, 18); 
    atualizarRecibo();
};

const validarCpfCnpj = (val) => {
    val = val.replace(/\D/g, '');
    if (val.length === 11) {
        if (/^(\d)\1{10}$/.test(val)) return false;
        let soma = 0, resto;
        for (let i = 1; i <= 9; i++) soma += parseInt(val.substring(i-1, i)) * (11 - i);
        resto = (soma * 10) % 11;
        if (resto == 10 || resto == 11) resto = 0;
        if (resto != parseInt(val.substring(9, 10))) return false;
        soma = 0;
        for (let i = 1; i <= 10; i++) soma += parseInt(val.substring(i-1, i)) * (12 - i);
        resto = (soma * 10) % 11;
        if (resto == 10 || resto == 11) resto = 0;
        return resto == parseInt(val.substring(10, 11));
    }
    if (val.length === 14) {
        if (/^(\d)\1{13}$/.test(val)) return false;
        let tamanho = val.length - 2, numeros = val.substring(0, tamanho), digitos = val.substring(tamanho), soma = 0, pos = tamanho - 7;
        for (let i = tamanho; i >= 1; i--) { soma += numeros.charAt(tamanho - i) * pos--; if (pos < 2) pos = 9; }
        let resultado = soma % 11 < 2 ? 0 : 11 - soma % 11;
        if (resultado != digitos.charAt(0)) return false;
        tamanho += 1; numeros = val.substring(0, tamanho); soma = 0; pos = tamanho - 7;
        for (let i = tamanho; i >= 1; i--) { soma += numeros.charAt(tamanho - i) * pos--; if (pos < 2) pos = 9; }
        resultado = soma % 11 < 2 ? 0 : 11 - soma % 11;
        return resultado == digitos.charAt(1);
    }
    return false;
};

const verificarPagamento = () => {
    const pagamento = document.querySelector('input[name="formaPagto"]:checked').value;
    document.querySelectorAll('.campos-dinamicos').forEach(el => el.classList.add('hidden'));
    
    const painel = camposConfig[pagamento].painel;
    if(painel) document.getElementById(painel).classList.remove('hidden');
    
    atualizarRecibo();
};

const limparTudo = () => {
    document.querySelectorAll('input[type="text"], textarea').forEach(el => {
        if(el.id !== 'inputData' && !el.classList.contains('form-control')) el.value = '';
        el.classList.remove('border-red-500', 'bg-red-50'); 
    });
    document.getElementById('inputBandeira').value = '';
    document.getElementById('pgDinheiro').checked = true;
    verificarPagamento();
    document.getElementById('inputCidade').value = "Francisco Morato";
    datePickerInst.setDate(new Date());
    fecharAlerta();
    atualizarRecibo();
};

const validarCampos = () => {
    let formValido = true, mensagensErro = [], temVazio = false;
    const pagamento = document.querySelector('input[name="formaPagto"]:checked').value;
    const obrigatorios = ['inputValor', 'inputServico', 'inputPagador', 'inputCpfPagador', 'inputRecebedor', 'inputCpfRecebedor', 'inputCidade', 'inputData', ...camposConfig[pagamento].req];

    document.querySelectorAll('input, select').forEach(el => {
        const alvo = el.id === 'inputData' ? el.nextElementSibling : el;
        alvo?.classList.remove('border-red-500', 'bg-red-50', 'ring-red-200');
    });

    obrigatorios.forEach(id => {
        const el = document.getElementById(id);
        if (!el || el.value.trim() === '') {
            formValido = false; temVazio = true;
            const alvo = id === 'inputData' ? el.nextElementSibling : el;
            alvo?.classList.add('border-red-500', 'bg-red-50', 'ring-1', 'ring-red-200'); 
        }
    });

    if (temVazio) mensagensErro.push("• Preencha os campos em vermelho.");

    const validaDoc = (id, tipo) => {
        const el = document.getElementById(id);
        if (el.value.trim() !== '' && !validarCpfCnpj(el.value)) {
            formValido = false;
            el.classList.add('border-red-500', 'bg-red-50', 'ring-1', 'ring-red-200');
            mensagensErro.push(`• CPF/CNPJ do <b>${tipo}</b> inválido.`);
        }
    };
    validaDoc('inputCpfPagador', 'Pagador');
    validaDoc('inputCpfRecebedor', 'Recebedor');

    if (!formValido) {
        mostrarAlerta(mensagensErro.join("<br>"));
        return false;
    }
    
    fecharAlerta();
    return true;
};

const acaoImprimir = () => {
    if (!validarCampos()) return;
    const gerarDuas = document.getElementById('inputVias').checked;
    const segunda = document.getElementById('segunda-via-impressao');
    const labelPrimeira = document.getElementById('label-primeira-via');

    if (gerarDuas) {
        segunda.classList.remove('hidden');
        if (labelPrimeira) labelPrimeira.classList.remove('hidden');
    }
    window.print();
    if (gerarDuas) {
        segunda.classList.add('hidden');
        if (labelPrimeira) labelPrimeira.classList.add('hidden');
    }
};

const acaoGerarPDF = async () => {
    if (!validarCampos()) return;

    const gerarDuas = document.getElementById('inputVias').checked;
    const nomeRecebedor = getVal('inputRecebedor').replace(/[^a-zA-Z0-9]/g, '_') || 'Prestador';
    const original = document.querySelector('.print-area');

    const opt = {
        margin: 8,
        filename: `Recibo_${nomeRecebedor}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: {
            scale: 2,
            useCORS: true,
            allowTaint: true,
            scrollY: 0,
            scrollX: 0,
            backgroundColor: '#ffffff',
            logging: false
        },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    if (!gerarDuas) {
        html2pdf().set(opt).from(original).save();
        return;
    }

    try {
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });

        const MARGIN = 8;
        const A4_W = 210;
        const contentW = A4_W - MARGIN * 2; // 194mm

        // Converte mm para px (96dpi: 1mm = 3.7795px)
        const MM_TO_PX = 3.7795;
        const targetPxW = Math.round(contentW * MM_TO_PX); // ~733px

        // Cria clone isolado com largura fixa para captura perfeita
        const criarClone = () => {
            const clone = original.cloneNode(true);
            clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
            clone.style.cssText = [
                'position:fixed',
                'left:0',
                'top:0',
                `width:${targetPxW}px`,
                'background:white',
                'box-shadow:none',
                'border:1px solid #e5e7eb',
                'border-radius:12px',
                'padding:40px 48px',
                'box-sizing:border-box',
                'z-index:99999',
                'margin:0'
            ].join('!important;') + '!important';
            document.body.appendChild(clone);
            return clone;
        };

        const capturar = async (el) => {
            await new Promise(r => requestAnimationFrame(r));
            await new Promise(r => requestAnimationFrame(r));
            const canvas = await html2canvas(el, {
                scale: 2,
                useCORS: true,
                allowTaint: true,
                scrollY: 0,
                scrollX: 0,
                backgroundColor: '#ffffff',
                width: el.offsetWidth,
                height: el.offsetHeight,
                logging: false
            });
            return canvas;
        };

        const addLabel = (doc, label) => {
            doc.setFontSize(7);
            doc.setTextColor(148, 163, 184);
            doc.text(label, A4_W - MARGIN, MARGIN - 2, { align: 'right' });
        };

        const addReciboNaPagina = async (doc, label, isFirstPage) => {
            const clone = criarClone();
            const canvas = await capturar(clone);
            document.body.removeChild(clone);

            const imgData = canvas.toDataURL('image/jpeg', 0.98);
            const ratio = canvas.height / canvas.width;
            const imgH = contentW * ratio;

            if (!isFirstPage) doc.addPage();
            addLabel(doc, label);
            doc.addImage(imgData, 'JPEG', MARGIN, MARGIN, contentW, imgH);
        };

        await addReciboNaPagina(pdf, '1\u00aa VIA \u2014 CLIENTE', true);
        await addReciboNaPagina(pdf, '2\u00aa VIA \u2014 PRESTADOR', false);

        pdf.save(`Recibo_${nomeRecebedor}.pdf`);
    } catch(e) {
        console.error('Erro ao gerar PDF:', e);
    }
};


const atualizarRecibo = () => {
    const pagamento = document.querySelector('input[name="formaPagto"]:checked').value;
    let comp = "";

    switch(pagamento) {
        case 'PIX': comp = getVal('inputChavePix') || getVal('inputNomePix') ? `(Chave PIX: ${getVal('inputChavePix') || '___'} - Titular: ${getVal('inputNomePix') || '___'})` : ""; break;
        case 'Cartão': comp = getVal('inputBandeira') ? `(Bandeira: ${getVal('inputBandeira')} - ${getVal('inputParcelas')})` : ""; break;
        case 'Boleto': comp = getVal('inputBancoBoleto') || getVal('inputNumBoleto') ? `(Banco: ${getVal('inputBancoBoleto') || '___'}, Cód: ${getVal('inputNumBoleto') || '___'})` : ""; break;
        case 'Transferência': comp = getVal('inputBancoTransf') ? `(${getVal('inputTipoTransf')} - Banco: ${getVal('inputBancoTransf')})` : ""; break;
        case 'Cheque': comp = getVal('inputBancoCheque') || getVal('inputNumCheque') ? `(Banco: ${getVal('inputBancoCheque') || '___'}, Nº: ${getVal('inputNumCheque') || '___'})` : ""; break;
        case 'Depósito': comp = getVal('inputBancoDep') || getVal('inputAgenciaDep') || getVal('inputContaDep') ? `(Banco: ${getVal('inputBancoDep') || '___'}, Ag: ${getVal('inputAgenciaDep') || '___'}, Conta: ${getVal('inputContaDep') || '___'} - ${getVal('inputTipoContaDep')})` : ""; break;
        case 'Outros': comp = getVal('inputDescOutros') ? `(${getVal('inputDescOutros')})` : ""; break;
    }

    setTxt('outValor', getVal('inputValor'), "0,00");
    setTxt('outValorTexto', getVal('inputValor'), "0,00");
    setTxt('outPagador', getVal('inputPagador'));
    setTxt('outCpfPagador', getVal('inputCpfPagador'), "___.___.___-__");
    setTxt('outRecebedor', getVal('inputRecebedor'));
    setTxt('outCpfRecebedor', getVal('inputCpfRecebedor'), "___.___.___-__");
    setTxt('outServico', getVal('inputServico'));
    setTxt('outPagamento', pagamento, "Dinheiro");
    setTxt('outComplementoPagto', comp, "");
    setTxt('outCidade', getVal('inputCidade'), "Francisco Morato");
    setTxt('outData', formatarData(getVal('inputData')), "___/___/_____");

    const obs = getVal('inputObs');
    const blocoObs = document.getElementById('blocoObs');
    obs.trim() ? (blocoObs.classList.remove('hidden'), setTxt('outObs', obs, "")) : blocoObs.classList.add('hidden');

    const setTxt2 = (id, txt, padrao = "_______________________") => {
        const el = document.getElementById(id);
        if (el) el.innerText = txt || padrao;
    };
    setTxt2('out2Valor', getVal('inputValor'), "0,00");
    setTxt2('out2ValorTexto', getVal('inputValor'), "0,00");
    setTxt2('out2Pagador', getVal('inputPagador'));
    setTxt2('out2CpfPagador', getVal('inputCpfPagador'), "___.___.___-__");
    setTxt2('out2Recebedor', getVal('inputRecebedor'));
    setTxt2('out2CpfRecebedor', getVal('inputCpfRecebedor'), "___.___.___-__");
    setTxt2('out2Servico', getVal('inputServico'));
    setTxt2('out2Pagamento', pagamento, "Dinheiro");
    setTxt2('out2ComplementoPagto', comp, "");
    setTxt2('out2Cidade', getVal('inputCidade'), "Francisco Morato");
    setTxt2('out2Data', formatarData(getVal('inputData')), "___/___/_____");
    const bloco2Obs = document.getElementById('bloco2Obs');
    if (bloco2Obs) {
        obs.trim() ? (bloco2Obs.classList.remove('hidden'), setTxt2('out2Obs', obs, "")) : bloco2Obs.classList.add('hidden');
    }
};