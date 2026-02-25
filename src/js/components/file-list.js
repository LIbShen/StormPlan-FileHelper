class FileList {
  constructor() {
    this.files = [];
    this.selectedFiles = new Set();
    this.container = document.getElementById('file-list');
    this.actionsBar = document.getElementById('file-actions-bar');
    this.selectedCount = document.getElementById('selected-count');
  }

  render(files) {
    this.files = files;
    this.selectedFiles.clear();
    this.updateActionsBar();

    if (!files || files.length === 0) {
      this.container.innerHTML = `
        <div class="empty-state">
          <span class="empty-icon">📂</span>
          <p data-i18n="files.emptyState">${i18n.t('files.emptyState')}</p>
        </div>
      `;
      return;
    }

    this.container.innerHTML = files.map((file, index) => this.renderItem(file, index)).join('');
    this.bindEvents();
  }

  renderItem(file, index) {
    const icon = this.getFileIcon(file);
    const typeBadge = this.getTypeBadge(file);
    const size = this.formatSize(file.size);
    
    return `
      <div class="file-item" data-index="${index}">
        <div class="file-name">
          <span class="file-icon">${icon}</span>
          <span>${this.escapeHtml(file.name)}</span>
        </div>
        <span class="file-path" title="${this.escapeHtml(file.path)}">${this.escapeHtml(file.path)}</span>
        <span class="file-size">${size}</span>
        <span class="file-type">${typeBadge}</span>
        <div class="file-actions">
          <button class="btn btn-small btn-secondary" data-action="analyze" data-index="${index}">
            ${i18n.t('files.analyze')}
          </button>
          <input type="checkbox" data-action="select" data-index="${index}">
        </div>
      </div>
    `;
  }

  bindEvents() {
    this.container.querySelectorAll('[data-action="analyze"]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const index = parseInt(e.target.getAttribute('data-index'));
        window.app.analyzeFile(this.files[index]);
      });
    });

    this.container.querySelectorAll('[data-action="select"]').forEach(checkbox => {
      checkbox.addEventListener('change', (e) => {
        const index = parseInt(e.target.getAttribute('data-index'));
        const fileItem = e.target.closest('.file-item');
        
        if (e.target.checked) {
          this.selectedFiles.add(index);
          fileItem.classList.add('selected');
        } else {
          this.selectedFiles.delete(index);
          fileItem.classList.remove('selected');
        }
        
        this.updateActionsBar();
      });
    });
  }

  updateActionsBar() {
    if (this.selectedFiles.size > 0) {
      this.actionsBar.style.display = 'flex';
      this.selectedCount.textContent = i18n.t('files.selectedCount', { count: this.selectedFiles.size });
    } else {
      this.actionsBar.style.display = 'none';
    }
  }

  getSelectedFiles() {
    return Array.from(this.selectedFiles).map(index => this.files[index]);
  }

  getFileIcon(file) {
    if (file.type === 'folder') return '📁';
    
    const ext = file.extension.toLowerCase();
    const icons = {
      '.doc': '📄', '.docx': '📄', '.pdf': '📄', '.txt': '📄', '.md': '📄',
      '.xls': '📊', '.xlsx': '📊', '.csv': '📊',
      '.jpg': '🖼️', '.jpeg': '🖼️', '.png': '🖼️', '.gif': '🖼️', '.bmp': '🖼️', '.svg': '🖼️',
      '.mp4': '🎬', '.avi': '🎬', '.mkv': '🎬', '.mov': '🎬', '.wmv': '🎬',
      '.mp3': '🎵', '.wav': '🎵', '.flac': '🎵',
      '.zip': '📦', '.rar': '📦', '.7z': '📦', '.tar': '📦',
      '.exe': '⚙️', '.msi': '⚙️', '.bat': '⚙️', '.cmd': '⚙️',
      '.js': '📜', '.ts': '📜', '.py': '📜', '.java': '📜', '.cpp': '📜', '.c': '📜',
      '.html': '🌐', '.css': '🎨', '.json': '📋'
    };
    
    return icons[ext] || '📄';
  }

  getTypeBadge(file) {
    if (file.type === 'folder') {
      return `<span class="type-badge folder">${i18n.t('files.type') === 'Type' ? 'Folder' : '文件夹'}</span>`;
    }
    
    const ext = file.extension.toLowerCase();
    let type = 'other';
    
    if (['.doc', '.docx', '.pdf', '.txt', '.md', '.xls', '.xlsx', '.csv'].includes(ext)) type = 'document';
    else if (['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.svg'].includes(ext)) type = 'image';
    else if (['.mp4', '.avi', '.mkv', '.mov', '.wmv'].includes(ext)) type = 'video';
    
    return `<span class="type-badge ${type}">${ext || 'File'}</span>`;
  }

  formatSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

window.fileList = new FileList();
