// UI helpers: modal, toast, simple validations
(function () {
  const body = document.body;

  function createModalContainer() {
    let container = document.getElementById('ui-modal-container');
    if (container) return container;
    container = document.createElement('div');
    container.id = 'ui-modal-container';
    container.className = 'ui-modal-container';
    body.appendChild(container);
    return container;
  }

  function openModal({ title = '', content = '', onSubmit = null, submitText = 'Guardar', size = 'm' } = {}) {
    const container = createModalContainer();
    container.innerHTML = `
      <div class="ui-modal-overlay" tabindex="-1">
        <div class="ui-modal ui-modal-${size}" role="dialog" aria-modal="true">
          <header class="ui-modal-header">
            <h3>${title}</h3>
            <button class="ui-modal-close" aria-label="Cerrar">&times;</button>
          </header>
          <div class="ui-modal-body">${content}</div>
          <footer class="ui-modal-footer">
            <button class="btn secondary ui-modal-cancel">Cancelar</button>
            <button class="btn ui-modal-submit">${submitText}</button>
          </footer>
        </div>
      </div>
    `;

    container.querySelector('.ui-modal-close').addEventListener('click', closeModal);
    container.querySelector('.ui-modal-cancel').addEventListener('click', closeModal);

    const submitBtn = container.querySelector('.ui-modal-submit');
    if (onSubmit && typeof onSubmit === 'function') {
      submitBtn.addEventListener('click', async (e) => {
        // pass the container and a helper to close
        try {
          await onSubmit(container, closeModal);
        } catch (err) {
          console.error('Error en submit modal', err);
          toast('Error en la operación', 'error');
        }
      });
    } else {
      submitBtn.style.display = 'none';
    }

    // focus
    container.querySelector('.ui-modal').focus();
  }

  function closeModal() {
    const container = document.getElementById('ui-modal-container');
    if (container) container.innerHTML = '';
  }

  // simple toast
  function toast(message, type = 'info', timeout = 3000) {
    let area = document.getElementById('ui-toast-area');
    if (!area) {
      area = document.createElement('div');
      area.id = 'ui-toast-area';
      area.className = 'ui-toast-area';
      body.appendChild(area);
    }
    const el = document.createElement('div');
    el.className = `ui-toast ui-toast-${type}`;
    el.textContent = message;
    area.appendChild(el);
    setTimeout(() => { el.classList.add('show'); }, 50);
    setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, timeout);
  }

  // basic validation helper
  function validateForm(container) {
    const form = container.querySelector('form');
    if (!form) return true;
    const elems = Array.from(form.elements).filter(e => e.tagName === 'INPUT' || e.tagName === 'SELECT' || e.tagName === 'TEXTAREA');
    for (const el of elems) {
      if (el.hasAttribute('required') && !el.value) {
        el.focus();
        toast('Por favor completá los campos requeridos', 'error');
        return false;
      }
    }
    return true;
  }

  window.UI = { openModal, closeModal, toast, validateForm };
})();
