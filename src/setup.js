const $ = (sel) => document.querySelector(sel);

const panel = $('#setup-panel');
const copyDesktop = $('#setup-copy-desktop');
const defaultPlayer = $('#setup-default-player');
const btnSkip = $('#setup-skip');
const btnConfirm = $('#setup-confirm');
const btnSetup = $('#btn-setup');

function showSetupPanel() {
  panel.classList.remove('hidden');
}

function hideSetupPanel() {
  panel.classList.add('hidden');
}

async function applySetup() {
  btnConfirm.disabled = true;
  btnConfirm.textContent = 'Aplicando...';

  try {
    const results = await window.midiaPlayer.applySetup({
      copyToDesktop: copyDesktop.checked,
      setAsDefault: defaultPlayer.checked,
    });

    let message = 'Configuração aplicada!';
    if (results.copyToDesktop?.success) {
      message += `\nAtalho criado em: ${results.copyToDesktop.path}`;
    } else if (results.copyToDesktop && !results.copyToDesktop.success) {
      message += `\nErro ao copiar: ${results.copyToDesktop.message}`;
    }
    if (results.setAsDefault?.success) {
      message += `\n${results.setAsDefault.message}`;
    }

    alert(message);
    hideSetupPanel();
  } catch (err) {
    alert(`Erro na configuração: ${err.message}`);
  } finally {
    btnConfirm.disabled = false;
    btnConfirm.textContent = 'Confirmar';
  }
}

export function initSetup() {
  btnSetup?.addEventListener('click', showSetupPanel);
  btnSkip?.addEventListener('click', async () => {
    await window.midiaPlayer.applySetup({ copyToDesktop: false, setAsDefault: false });
    hideSetupPanel();
  });
  btnConfirm?.addEventListener('click', applySetup);

  if (window.midiaPlayer?.onSetupShow) {
    window.midiaPlayer.onSetupShow(showSetupPanel);
  }
}
