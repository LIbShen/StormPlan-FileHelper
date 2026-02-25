class Modal {
  constructor() {
    this.modal = document.getElementById('modal');
    this.title = document.getElementById('modal-title');
    this.body = document.getElementById('modal-body');
    this.footer = document.getElementById('modal-footer');
    this.closeBtn = document.getElementById('modal-close');
    
    this.init();
  }

  init() {
    this.closeBtn.addEventListener('click', () => this.hide());
    this.modal.addEventListener('click', (e) => {
      if (e.target === this.modal) this.hide();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.hide();
    });
  }

  show(options = {}) {
    this.title.textContent = options.title || '';
    this.body.innerHTML = options.body || '';
    
    this.footer.innerHTML = '';
    if (options.buttons) {
      options.buttons.forEach(btn => {
        const button = document.createElement('button');
        button.className = `btn ${btn.class || 'btn-secondary'}`;
        button.textContent = btn.text;
        button.addEventListener('click', () => {
          if (btn.onClick) btn.onClick();
          if (btn.closeOnClick !== false) this.hide();
        });
        this.footer.appendChild(button);
      });
    }
    
    this.modal.classList.add('show');
  }

  hide() {
    this.modal.classList.remove('show');
  }

  confirm(title, message, onConfirm, onCancel) {
    this.show({
      title: title,
      body: `<p>${message}</p>`,
      buttons: [
        { text: i18n.t('common.cancel'), class: 'btn-secondary', onClick: onCancel },
        { text: i18n.t('common.confirm'), class: 'btn-primary', onClick: onConfirm }
      ]
    });
  }

  alert(title, message, onClose) {
    this.show({
      title: title,
      body: `<p>${message}</p>`,
      buttons: [
        { text: i18n.t('common.close'), class: 'btn-primary', onClick: onClose }
      ]
    });
  }
}

window.modal = new Modal();
