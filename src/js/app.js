class App {
  constructor() {
    this.settings = {
      language: 'zh-CN',
      theme: 'light',
      aiProvider: 'nvidia',
      aiApiKey: '',
      aiModel: '',
      customEndpoint: '',
      scanPaths: [],
      watchDownloads: true
    };
    this.files = [];
    this.selectedFiles = new Set();
    this.activities = [];
    this.stats = { scanned: 0, safe: 0, warning: 0, deleted: 0 };
    this.currentPath = '';
    this.rootPath = '';
    this.folderTree = [];
    this.chatHistory = [];
    this.currentAnalysis = null;
    
    this.init();
  }

  async init() {
    await this.loadSettings();
    this.setupEventListeners();
    this.applySettings();
    i18n.updatePageText();
  }

  async loadSettings() {
    try {
      this.settings = await window.electronAPI.getSettings();
    } catch (e) {
      console.error('Failed to load settings:', e);
    }
  }

  async saveSettings(showToast = false) {
    const providerRadio = document.querySelector('input[name="ai-provider"]:checked');
    const apiKeyInput = document.getElementById('input-api-key');
    const modelInput = document.getElementById('input-model');
    const customEndpointInput = document.getElementById('custom-endpoint');
    const langSelect = document.getElementById('select-language');
    const themeRadio = document.querySelector('input[name="theme"]:checked');
    
    const provider = providerRadio?.value || this.settings.aiProvider;
    if (providerRadio) this.settings.aiProvider = provider;
    
    if (!this.settings.apiKeys) this.settings.apiKeys = {};
    if (!this.settings.models) this.settings.models = {};
    if (!this.settings.customEndpoints) this.settings.customEndpoints = {};
    
    if (apiKeyInput) this.settings.apiKeys[provider] = apiKeyInput.value;
    if (modelInput) this.settings.models[provider] = modelInput.value;
    if (customEndpointInput) this.settings.customEndpoints[provider] = customEndpointInput.value;
    if (langSelect) this.settings.language = langSelect.value;
    if (themeRadio) this.settings.theme = themeRadio.value;
    
    try {
      await window.electronAPI.saveSettings(this.settings);
      this.updateCurrentConfigDisplay();
      if (showToast) this.showToast(i18n.t('settings.saveSuccess') || '设置已保存', 'success');
    } catch (e) {
      console.error('Failed to save settings:', e);
    }
  }

  applySettings() {
    i18n.setLanguage(this.settings.language);
    document.body.className = `theme-${this.settings.theme}`;
    
    // 语言
    const langSelect = document.getElementById('select-language');
    if (langSelect) langSelect.value = this.settings.language;
    
    // 主题
    const themeRadio = document.querySelector(`input[name="theme"][value="${this.settings.theme}"]`);
    if (themeRadio) themeRadio.checked = true;
    
    // AI 服务商
    const providerRadio = document.querySelector(`input[name="ai-provider"][value="${this.settings.aiProvider}"]`);
    if (providerRadio) providerRadio.checked = true;
    
    // 加载当前服务商的配置
    const provider = this.settings.aiProvider;
    
    // API Key
    const apiKeyInput = document.getElementById('input-api-key');
    if (apiKeyInput) apiKeyInput.value = this.settings.apiKeys?.[provider] || '';
    
    // Model
    const modelInput = document.getElementById('input-model');
    if (modelInput) modelInput.value = this.settings.models?.[provider] || '';
    
    // Custom Endpoint
    const customEndpointInput = document.getElementById('custom-endpoint');
    if (customEndpointInput) customEndpointInput.value = this.settings.customEndpoints?.[provider] || '';
    
    // 更新显示
    this.updateCurrentConfigDisplay();
    this.toggleCustomEndpoint();
    
    this.updateThemeIcon();
  }

  updateCurrentConfigDisplay() {
    const configEl = document.getElementById('current-ai-config');
    if (!configEl) return;
    
    const providerNames = {
      nvidia: 'NVIDIA NIM',
      openai: 'OpenAI',
      anthropic: 'Anthropic',
      deepseek: 'DeepSeek',
      gemini: 'Gemini',
      moonshot: 'Moonshot',
      ollama: 'Ollama',
      custom: '自定义'
    };
    
    const provider = this.settings.aiProvider;
    const model = this.settings.models?.[provider] || '未设置';
    const hasKey = !!this.settings.apiKeys?.[provider] || provider === 'ollama';
    
    configEl.innerHTML = `
      <span class="config-provider">${providerNames[provider] || provider}</span>
      <span class="config-model">${model}</span>
      <span class="config-status ${hasKey ? 'status-configured' : 'status-not-configured'}">
        ${hasKey ? '✅ 已配置' : '⚠️ 未配置'}
      </span>
    `;
  }

  toggleCustomEndpoint() {
    const group = document.getElementById('custom-endpoint-group');
    if (group) {
      group.style.display = this.settings.aiProvider === 'custom' ? 'block' : 'none';
    }
  }

  setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => this.navigateTo(btn.dataset.page));
    });

    // Theme toggle
    document.getElementById('btn-toggle-theme')?.addEventListener('click', () => {
      this.settings.theme = this.settings.theme === 'light' ? 'dark' : 'light';
      document.body.className = `theme-${this.settings.theme}`;
      const themeRadio = document.querySelector(`input[name="theme"][value="${this.settings.theme}"]`);
      if (themeRadio) themeRadio.checked = true;
      this.updateThemeIcon();
    });

    // Language toggle
    document.getElementById('btn-toggle-lang')?.addEventListener('click', () => {
      this.settings.language = this.settings.language === 'zh-CN' ? 'en-US' : 'zh-CN';
      i18n.setLanguage(this.settings.language);
      const langSelect = document.getElementById('select-language');
      if (langSelect) langSelect.value = this.settings.language;
    });

    // File browsing
    document.getElementById('btn-browse')?.addEventListener('click', async () => {
      const paths = await window.electronAPI.selectFolder();
      if (paths?.length > 0) {
        const rootPath = paths[0];
        document.getElementById('input-path').value = rootPath;
        await this.loadFolderTree(rootPath);
        await this.loadFolderFiles(rootPath);
        this.updateBreadcrumb(rootPath);
      }
    });

    // Delete selected files
    document.getElementById('btn-delete-selected')?.addEventListener('click', () => {
      this.deleteSelectedFiles();
    });

    // Sidebar toggle
    document.getElementById('btn-toggle-sidebar')?.addEventListener('click', () => {
      this.toggleSidebar(true);
    });

    document.getElementById('btn-close-sidebar')?.addEventListener('click', () => {
      this.toggleSidebar(false);
    });

    // Sidebar tabs
    document.querySelectorAll('.sidebar-tabs .tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const tabName = tab.dataset.tab;
        this.switchSidebarTab(tabName);
      });
    });

    // Initialize resize handle
    this.initResizeHandle();

    // Initialize sidebar state
    this.initSidebarState();

    // Analysis - deep analyze button (uses path from file browser)
    document.getElementById('btn-analyze-folder')?.addEventListener('click', async () => {
      const folderPath = document.getElementById('input-path')?.value;
      if (folderPath) {
        await this.saveSettings();
        await this.analyzeFolderDeep(folderPath);
      } else {
        this.showToast(i18n.t('files.selectFolderFirst') || '请先选择文件夹', 'warning');
      }
    });

    // Settings navigation
    document.querySelectorAll('.settings-nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.settings-nav-item').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.settings-section').forEach(s => s.classList.remove('active'));
        btn.classList.add('active');
        const section = document.getElementById(`settings-${btn.dataset.section}`);
        if (section) section.classList.add('active');
      });
    });

    // AI Provider selection
    document.querySelectorAll('input[name="ai-provider"]').forEach(radio => {
      radio.addEventListener('change', async (e) => {
        const provider = e.target.value;
        this.settings.aiProvider = provider;
        
        // 加载当前服务商的配置
        const apiKeyInput = document.getElementById('input-api-key');
        const modelInput = document.getElementById('input-model');
        const customEndpointInput = document.getElementById('custom-endpoint');
        
        if (apiKeyInput) apiKeyInput.value = this.settings.apiKeys?.[provider] || '';
        if (modelInput) modelInput.value = this.settings.models?.[provider] || '';
        if (customEndpointInput) customEndpointInput.value = this.settings.customEndpoints?.[provider] || '';
        
        this.updateCurrentConfigDisplay();
        this.toggleCustomEndpoint();
      });
    });

    // Toggle API key visibility
    document.getElementById('btn-toggle-key')?.addEventListener('click', () => {
      const input = document.getElementById('input-api-key');
      if (input) {
        input.type = input.type === 'password' ? 'text' : 'password';
      }
    });

    // Theme selection
    document.querySelectorAll('input[name="theme"]').forEach(radio => {
      radio.addEventListener('change', (e) => {
        this.settings.theme = e.target.value;
        document.body.className = `theme-${e.target.value}`;
        this.updateThemeIcon();
      });
    });

    // Test AI
    document.getElementById('btn-test-ai')?.addEventListener('click', () => this.testAIConnection());
    
    // Save settings
    document.getElementById('btn-save-settings')?.addEventListener('click', () => this.saveSettings(true));

    // Chat
    document.getElementById('btn-send-chat')?.addEventListener('click', () => {
      this.sendChatMessage();
    });

    document.getElementById('chat-input')?.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        this.sendChatMessage();
      }
    });

    // App search
    document.getElementById('input-search-apps')?.addEventListener('input', (e) => {
      this.filterApps(e.target.value);
    });
  }

  navigateTo(page) {
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.page === page);
    });
    document.querySelectorAll('.page').forEach(p => {
      p.classList.toggle('active', p.id === `page-${page}`);
    });
    
    if (page === 'uninstall') this.loadInstalledApps();
  }

  updateThemeIcon() {
    const btn = document.getElementById('btn-toggle-theme');
    if (btn) btn.textContent = this.settings.theme === 'light' ? '🌙' : '☀️';
  }

  initResizeHandle() {
    const handle = document.getElementById('resize-handle');
    const leftPanel = document.getElementById('folder-tree-panel');
    const wrapper = document.querySelector('.file-browser-wrapper');
    
    if (!handle || !leftPanel || !wrapper) return;
    
    let isResizing = false;
    
    handle.addEventListener('mousedown', (e) => {
      isResizing = true;
      handle.classList.add('dragging');
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    });
    
    const onMouseMove = (e) => {
      if (!isResizing) return;
      
      const wrapperRect = wrapper.getBoundingClientRect();
      let newWidth = e.clientX - wrapperRect.left;
      
      // Limit min/max width
      const minWidth = 150;
      const maxWidth = wrapperRect.width - 300;
      newWidth = Math.max(minWidth, Math.min(newWidth, maxWidth));
      
      leftPanel.style.width = newWidth + 'px';
    };
    
    const onMouseUp = () => {
      if (isResizing) {
        isResizing = false;
        handle.classList.remove('dragging');
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        
        // Save width to settings
        const width = leftPanel.style.width;
        this.settings.folderTreeWidth = width;
        this.saveLayoutSettings();
      }
    };
    
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }

  initSidebarState() {
    // Default: sidebar open
    const sidebarOpen = this.settings.sidebarOpen !== false;
    this.toggleSidebar(sidebarOpen);
    
    // Restore folder tree width
    if (this.settings.folderTreeWidth) {
      const panel = document.getElementById('folder-tree-panel');
      if (panel) panel.style.width = this.settings.folderTreeWidth;
    }
  }

  toggleSidebar(open) {
    const sidebar = document.getElementById('sidebar');
    const toggle = document.getElementById('btn-toggle-sidebar');
    if (sidebar) {
      sidebar.classList.toggle('open', open);
    }
    if (toggle) {
      toggle.style.display = open ? 'none' : 'flex';
    }
    this.settings.sidebarOpen = open;
    this.saveLayoutSettings();
  }

  switchSidebarTab(tabName) {
    document.querySelectorAll('.sidebar-tabs .tab').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.tab === tabName);
    });
    document.querySelectorAll('.tab-content').forEach(content => {
      content.classList.toggle('active', content.id === `tab-${tabName}`);
    });
  }

  async saveLayoutSettings() {
    try {
      await window.electronAPI.saveSettings(this.settings);
    } catch (e) {
      console.error('Failed to save layout settings:', e);
    }
  }

  async loadFolderTree(rootPath) {
    try {
      const tree = await window.electronAPI.getFolderTree(rootPath, 1);
      this.rootPath = rootPath;
      this.folderTree = tree;
      this.renderFolderTree(tree, rootPath);
    } catch (e) {
      console.error('Failed to load folder tree:', e);
    }
  }

  renderFolderTree(tree, rootPath) {
    const container = document.getElementById('folder-tree');
    
    let html = `
      <div class="folder-tree-node root-node" data-path="${rootPath}">
        <div class="folder-tree-item active" data-path="${rootPath}">
          <span class="folder-icon">🏠</span>
          <span class="folder-name">${this.getBasename(rootPath)}</span>
        </div>
      </div>
    `;

    if (tree && tree.length > 0) {
      tree.forEach(node => {
        html += this.renderTreeNode(node, 1);
      });
    }

    container.innerHTML = html;
    this.bindTreeEvents();
  }

  renderTreeNode(node, depth = 0) {
    return `
      <div class="folder-tree-node" data-path="${node.path}" data-depth="${depth}" data-expanded="false">
        <div class="folder-tree-row">
          <span class="tree-toggle" data-path="${node.path}">▶</span>
          <div class="folder-tree-item" data-path="${node.path}">
            <span class="folder-icon">📁</span>
            <span class="folder-name">${node.name}</span>
          </div>
        </div>
        <div class="folder-tree-children" style="display:none;"></div>
      </div>
    `;
  }

  bindTreeEvents() {
    const container = document.getElementById('folder-tree');

    // Toggle expand/collapse
    container.querySelectorAll('.tree-toggle').forEach(toggle => {
      toggle.onclick = (e) => {
        e.stopPropagation();
        const path = toggle.dataset.path;
        const nodeEl = toggle.closest('.folder-tree-node');
        const childrenEl = nodeEl.querySelector('.folder-tree-children');
        
        // Use data attribute to track state
        const isExpanded = nodeEl.dataset.expanded === 'true';

        if (isExpanded) {
          // Collapse
          childrenEl.style.display = 'none';
          nodeEl.dataset.expanded = 'false';
          toggle.textContent = '▶';
        } else {
          // Expand - load children if empty
          if (childrenEl.children.length === 0) {
            this.loadChildrenForNode(nodeEl, path);
          }
          childrenEl.style.display = 'block';
          nodeEl.dataset.expanded = 'true';
          toggle.textContent = '▼';
        }
      };
    });

    // Click folder item - load files to right panel
    container.querySelectorAll('.folder-tree-item').forEach(item => {
      item.onclick = async (e) => {
        // Don't trigger if clicking on toggle
        if (e.target.classList.contains('tree-toggle')) return;
        
        const path = item.dataset.path;
        
        // Update active state
        container.querySelectorAll('.folder-tree-item').forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        
        // Load files
        await this.loadFolderFiles(path);
        this.updateBreadcrumb(path);
        document.getElementById('input-path').value = path;
      };
    });
  }

  async loadChildrenForNode(nodeEl, path) {
    try {
      const children = await window.electronAPI.getFolderTree(path, 1);
      if (children && children.length > 0) {
        const childrenEl = nodeEl.querySelector('.folder-tree-children');
        let html = '';
        children.forEach(child => {
          html += this.renderTreeNode(child, parseInt(nodeEl.dataset.depth || '0') + 1);
        });
        childrenEl.innerHTML = html;
        this.bindTreeEvents();
      }
    } catch (e) {
      console.error('Failed to load children:', e);
    }
  }

  async loadFolderFiles(folderPath) {
    try {
      const result = await window.electronAPI.getFolderFiles(folderPath);
      
      if (result.error) {
        // Handle permission errors gracefully
        if (result.error.includes('EPERM') || result.error.includes('permission') || result.error.includes('access')) {
          this.showToast('此文件夹需要管理员权限才能访问', 'warning');
        } else {
          this.showToast(`加载失败: ${result.error}`, 'error');
        }
        return;
      }
      
      this.currentPath = folderPath;
      this.files = result.files || [];
      this.renderFileList();
      this.stats.scanned = result.total || 0;
      this.updateStats();
    } catch (e) {
      console.error('Failed to load folder files:', e);
      // Handle permission errors gracefully
      if (e.message && (e.message.includes('EPERM') || e.message.includes('permission') || e.message.includes('access'))) {
        this.showToast('此文件夹需要管理员权限才能访问', 'warning');
      } else {
        this.showToast(`加载失败: ${e.message}`, 'error');
      }
    }
  }

  updateBreadcrumb(folderPath) {
    const breadcrumb = document.getElementById('breadcrumb');
    if (!breadcrumb) return;

    const parts = folderPath.split(/[/\\]/).filter(p => p);
    let currentPath = '';
    
    const html = parts.map((part, index) => {
      currentPath += (index === 0 ? part : '\\' + part);
      const isLast = index === parts.length - 1;
      return `<span class="breadcrumb-item ${isLast ? 'current' : ''}" data-path="${currentPath}">${part}</span>`;
    }).join('');

    breadcrumb.innerHTML = html;

    breadcrumb.querySelectorAll('.breadcrumb-item:not(.current)').forEach(item => {
      item.addEventListener('click', async () => {
        const path = item.dataset.path;
        await this.loadFolderFiles(path);
        this.updateBreadcrumb(path);
        document.getElementById('input-path').value = path;
      });
    });
  }

  getBasename(filePath) {
    return filePath.split(/[/\\]/).pop() || filePath;
  }

  async scanFolder(folderPath) {
    this.showToast('扫描中...', 'info');
    
    try {
      this.files = await window.electronAPI.scanFolder(folderPath);
      this.renderFileList();
      this.stats.scanned = this.files.length;
      this.updateStats();
      this.addActivity('scan', `扫描完成: ${this.files.length} 个文件`);
    } catch (e) {
      this.showToast(`扫描失败: ${e.message}`, 'error');
    }
  }

  renderFileList() {
    const container = document.getElementById('file-list');
    if (!this.files || !this.files.length) {
      container.innerHTML = `<div class="empty-hint"><span>📂</span><p>此文件夹为空</p></div>`;
      return;
    }

    container.innerHTML = this.files.map((file, i) => `
      <div class="file-item" data-index="${i}" data-path="${file.path}" data-type="${file.type}">
        <input type="checkbox" class="check" data-index="${i}">
        <span class="icon">${this.getFileIcon(file)}</span>
        <span class="name" title="${file.path}">${file.name}</span>
        <span class="size">${file.type === 'folder' ? '<span class="folder-tag">文件夹</span>' : this.formatSize(file.size)}</span>
        <div class="actions">
          ${file.type === 'folder' ? `<button class="btn btn-sm" data-action="enter" data-index="${i}">进入</button>` : ''}
          <button class="btn btn-sm btn-primary" data-action="analyze-item" data-index="${i}">分析</button>
        </div>
      </div>
    `).join('');

    // Double click to enter folder
    container.querySelectorAll('.file-item').forEach(item => {
      item.addEventListener('dblclick', async () => {
        const type = item.dataset.type;
        if (type === 'folder') {
          const folderPath = item.dataset.path;
          await this.loadFolderFiles(folderPath);
          this.updateBreadcrumb(folderPath);
          document.getElementById('input-path').value = folderPath;
        }
      });
    });

    // Enter button
    container.querySelectorAll('[data-action="enter"]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.dataset.index);
        const file = this.files[idx];
        if (file && file.type === 'folder') {
          await this.loadFolderFiles(file.path);
          this.updateBreadcrumb(file.path);
          document.getElementById('input-path').value = file.path;
        }
      });
    });

    // Analyze button for each item
    container.querySelectorAll('[data-action="analyze-item"]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.dataset.index);
        const file = this.files[idx];
        if (file) {
          if (file.type === 'folder') {
            await this.analyzeFolderDeep(file.path);
          } else {
            await this.analyzeSingleFile(file);
          }
        }
      });
    });

    // Checkbox events
    container.querySelectorAll('.check').forEach(cb => {
      cb.addEventListener('change', (e) => {
        const idx = parseInt(e.target.dataset.index);
        const item = e.target.closest('.file-item');
        if (e.target.checked) {
          this.selectedFiles.add(idx);
          item.classList.add('selected');
        } else {
          this.selectedFiles.delete(idx);
          item.classList.remove('selected');
        }
        this.updateSelectionBar();
      });
    });
  }

  async analyzeSingleFile(file) {
    const container = document.getElementById('analysis-result');
    container.innerHTML = `<div class="loading-hint"><span>⏳</span><p>分析文件中...</p></div>`;
    
    try {
      const result = await window.electronAPI.analyzeFile(file);
      this.renderAnalysisResult(result);
      this.addActivity('analyze', `分析文件: ${file.name}`);
    } catch (e) {
      container.innerHTML = `<div class="empty-hint"><span>❌</span><p>分析失败: ${e.message}</p></div>`;
    }
  }

  getFileIcon(file) {
    if (file.type === 'folder') return '📁';
    const icons = {
      '.exe': '⚙️', '.msi': '⚙️', '.dll': '🔧',
      '.doc': '📄', '.docx': '📄', '.pdf': '📄', '.txt': '📄',
      '.jpg': '🖼️', '.png': '🖼️', '.gif': '🖼️',
      '.mp4': '🎬', '.avi': '🎬', '.mkv': '🎬',
      '.mp3': '🎵', '.wav': '🎵',
      '.zip': '📦', '.rar': '📦', '.7z': '📦',
      '.json': '📋', '.xml': '📋', '.yaml': '📋', '.ini': '📋',
      '.js': '📜', '.py': '📜', '.java': '📜',
    };
    return icons[file.extension.toLowerCase()] || '📄';
  }

  formatSize(bytes) {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return (bytes / Math.pow(k, i)).toFixed(1) + ' ' + sizes[i];
  }

  filterFiles(query) {
    const q = query.toLowerCase();
    document.querySelectorAll('.file-item').forEach(item => {
      const name = item.querySelector('.name').textContent.toLowerCase();
      item.style.display = name.includes(q) ? '' : 'none';
    });
  }

  updateSelectionBar() {
    const bar = document.getElementById('file-actions-bar');
    const count = document.getElementById('selected-count');
    if (this.selectedFiles.size > 0) {
      bar.style.display = 'flex';
      count.textContent = `已选 ${this.selectedFiles.size} 个`;
    } else {
      bar.style.display = 'none';
    }
  }

  async deleteSelectedFiles() {
    const files = Array.from(this.selectedFiles).map(i => this.files[i]);
    if (!files.length) return;

    window.modal.confirm(
      i18n.t('files.deleteConfirmTitle'),
      i18n.t('files.deleteConfirmMsg', { count: files.length }),
      async () => {
        const results = await window.electronAPI.deleteFiles(files);
        const success = results.filter(r => r.success).length;
        this.showToast(i18n.t('files.deleteSuccess', { count: success }), 'success');
        this.stats.deleted += success;
        this.updateStats();
        this.selectedFiles.clear();
        const path = document.getElementById('input-path').value;
        if (path) await this.scanFolder(path);
      }
    );
  }

  async analyzeFile(file) {
    const container = document.getElementById('analysis-result');
    container.innerHTML = `<div class="loading-hint"><span>⏳</span><p>${i18n.t('analysis.analyzing')}</p></div>`;
    
    await this.saveSettings();
    
    try {
      const result = await window.electronAPI.analyzeFile({
        name: file.name,
        path: file.path,
        size: file.size,
        extension: file.extension
      });
      this.renderAnalysisResult(result);
      this.addActivity('analyze', `分析: ${file.name}`);
    } catch (e) {
      container.innerHTML = `<div class="empty-hint"><span>❌</span><p>分析失败: ${e.message}</p></div>`;
    }
  }

  async analyzeFolderDeep(folderPath) {
    // Open sidebar and switch to analysis tab
    this.toggleSidebar(true);
    this.switchSidebarTab('analysis');
    
    const container = document.getElementById('analysis-result');
    container.innerHTML = `<div class="loading-hint"><span>⏳</span><p>${i18n.t('analysis.analyzingFolder') || '深度分析中...'}</p></div>`;
    
    try {
      const result = await window.electronAPI.analyzeFolder(folderPath);
      this.renderFolderAnalysis(result);
      this.addActivity('analyze', `深度分析: ${result.folderName}`);
    } catch (e) {
      container.innerHTML = `<div class="empty-hint"><span>❌</span><p>分析失败: ${e.message}</p></div>`;
    }
  }

  renderAnalysisResult(result) {
    const container = document.getElementById('analysis-result');
    
    if (result.error) {
      container.innerHTML = `<div class="empty-hint"><span>❌</span><p>${result.error}</p></div>`;
      return;
    }

    let html = '';
    
    // Context info
    if (result.context) {
      const ctx = result.context;
      
      if (ctx.isLocked) {
        html += `<div class="analysis-card warning">
          <h4>🔒 文件被占用</h4>
          <p>该文件正在被使用，无法删除</p>
        </div>`;
      }
      
      if (ctx.relatedApp) {
        html += `<div class="analysis-card highlight">
          <h4>🔗 ${i18n.t('analysis.relatedApp')}</h4>
          <p><strong>${ctx.relatedApp.name}</strong></p>
          ${ctx.relatedApp.publisher ? `<p class="meta">${ctx.relatedApp.publisher}</p>` : ''}
        </div>`;
      }

      if (ctx.registryRefs?.length > 0) {
        html += `<div class="analysis-card warning">
          <h4>📝 注册表引用</h4>
          <p>该文件被注册表引用，删除可能影响系统</p>
          <ul class="deps-list">${ctx.registryRefs.slice(0,3).map(r => `<li>${r.location}: ${r.name}</li>`).join('')}</ul>
        </div>`;
      }
    }

    const delText = result.canDelete ? i18n.t('analysis.yes') : i18n.t('analysis.no');
    const delClass = result.canDelete ? 'risk-low' : 'risk-medium';
    const riskClass = `risk-${result.riskLevel}`;

    html += `
      <div class="analysis-card"><h4>${i18n.t('analysis.appName')}</h4><p>${result.appName || '未知'}</p></div>
      <div class="analysis-card"><h4>${i18n.t('analysis.purpose')}</h4><p>${result.purpose || '无法确定'}</p></div>
      <div class="analysis-card"><h4>${i18n.t('analysis.canDelete')}</h4><p class="${delClass}"><strong>${delText}</strong></p></div>
      <div class="analysis-card"><h4>${i18n.t('analysis.riskLevel')}</h4><p class="${riskClass}"><strong>${i18n.t('analysis.' + result.riskLevel)}</strong></p></div>`;

    if (result.dependencies?.length > 0) {
      html += `<div class="analysis-card"><h4>🔗 ${i18n.t('analysis.dependencies')}</h4><ul class="deps-list">${result.dependencies.map(d => `<li>${d}</li>`).join('')}</ul></div>`;
    }

    if (result.impactIfDeleted) {
      html += `<div class="analysis-card ${result.canDelete ? '' : 'warning'}"><h4>⚠️ ${i18n.t('analysis.deletionImpact')}</h4><p>${result.impactIfDeleted}</p></div>`;
    }

    if (result.recommendation) {
      html += `<div class="analysis-card"><h4>💡 ${i18n.t('analysis.recommendation')}</h4><p>${result.recommendation}</p></div>`;
    }

    container.innerHTML = html;
  }

  renderFolderAnalysis(result) {
    const container = document.getElementById('analysis-result');
    
    let html = `
      <div class="analysis-card">
        <h4>📁 分析路径</h4>
        <p class="path-text">${result.path}</p>
      </div>
      <div class="analysis-card">
        <h4>📊 ${i18n.t('analysis.folderStats')}</h4>
        <div class="stats-grid-mini">
          <div class="stat-item"><span class="stat-num">${result.totalFiles}</span><span class="stat-label">${i18n.t('analysis.totalFiles')}</span></div>
          <div class="stat-item"><span class="stat-num">${(result.totalSize / 1024 / 1024).toFixed(2)} MB</span><span class="stat-label">${i18n.t('analysis.totalSize')}</span></div>
        </div>
        <div class="file-types">${Object.entries(result.fileTypes).map(([t, c]) => `<span class="type-tag">${t}: ${c}</span>`).join('')}</div>
      </div>`;

    if (result.relatedApp) {
      html += `<div class="analysis-card highlight">
        <h4>🔗 ${i18n.t('analysis.installedApp')}</h4>
        <p><strong>${result.relatedApp.name}</strong></p>
        ${result.relatedApp.publisher ? `<p class="meta">${result.relatedApp.publisher}</p>` : ''}
        ${result.relatedApp.uninstallString ? `<p class="meta" style="color:#eab308">存在卸载程序，建议通过卸载程序删除</p>` : ''}
      </div>`;
    }

    if (result.structure?.length > 0) {
      const renderTree = (items, depth = 0) => {
        if (depth > 2) return '';
        let h = '<ul class="folder-tree">';
        for (const item of items.slice(0, 15)) {
          if (item.type === 'folder') {
            h += `<li class="folder">📁 ${item.name}`;
            if (item.children?.length && depth < 2) h += renderTree(item.children, depth + 1);
            h += '</li>';
          } else {
            h += `<li class="file">📄 ${item.name} <span class="size">(${(item.size / 1024).toFixed(1)}KB)</span></li>`;
          }
        }
        if (items.length > 15) h += `<li class="more">... ${items.length - 15} 更多</li>`;
        return h + '</ul>';
      };
      html += `<div class="analysis-card"><h4>📂 ${i18n.t('analysis.folderStructure')}</h4>${renderTree(result.structure)}</div>`;
    }

    if (result.aiSummary) {
      if (result.aiSummary.error) {
        html += `<div class="analysis-card warning"><h4>🤖 ${i18n.t('analysis.aiAnalysis')}</h4><p>${result.aiSummary.error}</p></div>`;
      } else {
        const s = result.aiSummary;
        const delText = s.canDelete ? i18n.t('analysis.yes') : i18n.t('analysis.no');
        const riskClass = `risk-${s.riskLevel}`;

        html += `
          <div class="analysis-card"><h4>🤖 ${i18n.t('analysis.aiAnalysis')}</h4></div>
          <div class="analysis-card"><h4>${i18n.t('analysis.appType')}</h4><p>${s.appType || '未知'}</p></div>
          <div class="analysis-card"><h4>${i18n.t('analysis.appName')}</h4><p>${s.appName || '未知'}</p></div>
          <div class="analysis-card"><h4>${i18n.t('analysis.purpose')}</h4><p>${s.purpose || '无法确定'}</p></div>
          <div class="analysis-card ${s.canDelete ? '' : 'warning'}"><h4>${i18n.t('analysis.canDeleteFolder')}</h4><p class="${s.canDelete ? 'risk-low' : 'risk-medium'}"><strong>${delText}</strong></p></div>
          <div class="analysis-card"><h4>${i18n.t('analysis.riskLevel')}</h4><p class="${riskClass}"><strong>${i18n.t('analysis.' + s.riskLevel)}</strong></p></div>`;

        if (s.importantFiles?.length) {
          html += `<div class="analysis-card"><h4>⚠️ ${i18n.t('analysis.importantFiles')}</h4><ul class="deps-list">${s.importantFiles.map(f => `<li>${f}</li>`).join('')}</ul></div>`;
        }
        if (s.filesToKeep?.length) {
          html += `<div class="analysis-card highlight"><h4>✅ ${i18n.t('analysis.filesToKeep')}</h4><ul class="deps-list">${s.filesToKeep.map(f => `<li>${f}</li>`).join('')}</ul></div>`;
        }
        if (s.filesCanDelete?.length) {
          html += `<div class="analysis-card"><h4>🗑️ ${i18n.t('analysis.filesCanDelete')}</h4><ul class="deps-list">${s.filesCanDelete.map(f => `<li>${f}</li>`).join('')}</ul></div>`;
        }
        if (s.deletionImpact) {
          html += `<div class="analysis-card ${s.canDelete ? '' : 'warning'}"><h4>⚠️ ${i18n.t('analysis.deletionImpact')}</h4><p>${s.deletionImpact}</p></div>`;
        }
        if (s.recommendation) {
          html += `<div class="analysis-card"><h4>💡 ${i18n.t('analysis.recommendation')}</h4><p>${s.recommendation}</p></div>`;
        }
      }
    }

    container.innerHTML = html;
    
    // 保存分析结果并启用 chat
    this.currentAnalysis = result;
    this.chatHistory = [];
    this.enableChat();
  }

  enableChat() {
    const input = document.getElementById('chat-input');
    const btn = document.getElementById('btn-send-chat');
    const messages = document.getElementById('chat-messages');
    
    if (input) input.disabled = false;
    if (btn) btn.disabled = false;
    
    if (messages) {
      messages.innerHTML = `
        <div class="chat-message assistant">
          <div class="chat-bubble">分析完成！你可以问我关于这个文件夹的问题，例如："xxx.dll 能删除吗？" 或 "哪些是缓存文件？"</div>
        </div>
      `;
    }
  }

  disableChat() {
    const input = document.getElementById('chat-input');
    const btn = document.getElementById('btn-send-chat');
    const messages = document.getElementById('chat-messages');
    
    if (input) input.disabled = true;
    if (btn) btn.disabled = true;
    
    if (messages) {
      messages.innerHTML = `
        <div class="chat-empty">
          <span>💬</span>
          <p>${i18n.t('chat.emptyHint') || '先进行深度分析，然后可以向我提问'}</p>
        </div>
      `;
    }
  }

  async sendChatMessage() {
    const input = document.getElementById('chat-input');
    const question = input?.value?.trim();
    
    if (!question) return;
    
    input.value = '';
    
    // 添加用户消息
    this.addChatMessage('user', question);
    
    // 显示 typing
    const messages = document.getElementById('chat-messages');
    const typingDiv = document.createElement('div');
    typingDiv.className = 'chat-typing';
    typingDiv.innerHTML = '<span></span><span></span><span></span>';
    messages.appendChild(typingDiv);
    messages.scrollTop = messages.scrollHeight;
    
    try {
      const result = await window.electronAPI.chat({
        question,
        analysisResult: this.currentAnalysis,
        history: this.chatHistory
      });
      
      // 移除 typing
      typingDiv.remove();
      
      if (result.error) {
        this.addChatMessage('assistant', `错误: ${result.error}`);
      } else {
        this.addChatMessage('assistant', result.content);
        // 保存到历史
        this.chatHistory.push({ role: 'user', content: question });
        this.chatHistory.push({ role: 'assistant', content: result.content });
      }
    } catch (e) {
      typingDiv.remove();
      this.addChatMessage('assistant', `请求失败: ${e.message}`);
    }
  }

  addChatMessage(role, content) {
    const messages = document.getElementById('chat-messages');
    if (!messages) return;
    
    // 移除空状态提示
    const empty = messages.querySelector('.chat-empty');
    if (empty) empty.remove();
    
    const div = document.createElement('div');
    div.className = `chat-message ${role}`;
    div.innerHTML = `
      <div class="chat-bubble">${this.escapeHtml(content)}</div>
    `;
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  async loadInstalledApps() {
    const container = document.getElementById('app-list');
    container.innerHTML = `<div class="loading-hint"><span>⏳</span><p>${i18n.t('uninstall.loading') || '加载中...'}</p></div>`;

    try {
      this.installedApps = await window.electronAPI.getInstalledApps();
      this.renderApps(this.installedApps);
      
      const countEl = document.getElementById('app-count');
      if (countEl) {
        countEl.textContent = `${i18n.t('uninstall.totalApps') || '共'} ${this.installedApps.length} ${i18n.t('uninstall.apps') || '个应用'}`;
      }
    } catch (e) {
      container.innerHTML = `<div class="empty-hint"><span>❌</span><p>加载失败</p></div>`;
    }
  }

  renderApps(apps) {
    const container = document.getElementById('app-list');
    if (!apps?.length) {
      container.innerHTML = `<div class="empty-hint"><span>📦</span><p>${i18n.t('uninstall.emptyState') || '未找到应用'}</p></div>`;
      return;
    }

    container.innerHTML = apps.map((app, index) => `
      <div class="app-list-item" data-index="${index}">
        <div class="icon">📦</div>
        <div class="info">
          <div class="name">${app.name}</div>
          <div class="meta">${app.version || ''} ${app.publisher ? '• ' + app.publisher : ''}</div>
        </div>
      </div>
    `).join('');

    container.querySelectorAll('.app-list-item').forEach(item => {
      item.addEventListener('click', () => {
        container.querySelectorAll('.app-list-item').forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        const index = parseInt(item.dataset.index);
        this.showAppDetail(this.installedApps[index]);
      });
    });
  }

  async showAppDetail(app) {
    const container = document.getElementById('app-detail');
    this.currentApp = app;
    
    container.innerHTML = `<div class="loading-hint"><span>⏳</span><p>${i18n.t('uninstall.loadingDetail') || '加载详情...'}</p></div>`;

    try {
      const details = await window.electronAPI.getAppDetails(app);
      this.renderAppDetail(details);
    } catch (e) {
      container.innerHTML = `<div class="empty-hint"><span>❌</span><p>加载详情失败</p></div>`;
    }
  }

  renderAppDetail(app) {
    const container = document.getElementById('app-detail');
    
    let sizeHTML = '';
    if (app.totalSize) {
      const sizeMB = (app.totalSize / 1024 / 1024).toFixed(2);
      sizeHTML = `
        <div class="app-detail-section">
          <h4>📊 ${i18n.t('uninstall.size') || '占用空间'}</h4>
          <p class="app-detail-size">${sizeMB} MB</p>
        </div>
      `;
    }

    let locationHTML = '';
    if (app.installLocation) {
      locationHTML = `
        <div class="app-detail-section">
          <h4>📁 ${i18n.t('uninstall.location') || '安装位置'}</h4>
          <p class="app-detail-path">${app.installLocation}</p>
        </div>
      `;
    }

    let filesHTML = '';
    if (app.files && app.files.length > 0) {
      const renderTree = (items, depth = 0) => {
        if (depth > 1) return '';
        let html = '<ul>';
        for (const item of items.slice(0, 20)) {
          if (item.type === 'folder') {
            html += `<li class="folder">📁 ${item.name}`;
            if (item.children && depth < 1) {
              html += renderTree(item.children, depth + 1);
            }
            html += '</li>';
          } else {
            html += `<li class="file">📄 ${item.name}</li>`;
          }
        }
        if (items.length > 20) {
          html += `<li class="file">... ${items.length - 20} ${i18n.t('uninstall.moreFiles') || '更多文件'}</li>`;
        }
        return html + '</ul>';
      };
      
      filesHTML = `
        <div class="app-detail-section">
          <h4>📂 ${i18n.t('uninstall.files') || '文件结构'}</h4>
          <div class="app-detail-tree">${renderTree(app.files)}</div>
        </div>
      `;
    }

    let regHTML = '';
    if (app.registryItems && app.registryItems.length > 0) {
      regHTML = `
        <div class="app-detail-section">
          <h4>📝 ${i18n.t('uninstall.registry') || '注册表项'} (${app.registryItems.length})</h4>
          <ul class="app-detail-reg">
            ${app.registryItems.map(r => `<li>${r.hive}\\${r.key}</li>`).join('')}
          </ul>
        </div>
      `;
    }

    let appDataHTML = '';
    if (app.appDataPath) {
      appDataHTML = `
        <div class="app-detail-section">
          <h4>💾 ${i18n.t('uninstall.appData') || '用户数据'}</h4>
          <p class="app-detail-path">${app.appDataPath}</p>
        </div>
      `;
    }

    let dateHTML = '';
    if (app.installDate) {
      const date = new Date(app.installDate).toLocaleDateString();
      dateHTML = `<span class="meta">${i18n.t('uninstall.installDate') || '安装日期'}: ${date}</span>`;
    }

    container.innerHTML = `
      <div class="app-detail-header">
        <div class="app-detail-icon">📦</div>
        <div class="app-detail-info">
          <h3 class="app-detail-name">${app.name}</h3>
          <p class="app-detail-meta">
            ${app.publisher || ''} ${app.version ? '• v' + app.version : ''}
            ${dateHTML}
          </p>
        </div>
      </div>
      
      ${locationHTML}
      ${sizeHTML}
      ${filesHTML}
      ${appDataHTML}
      ${regHTML}
      
      <div class="app-detail-actions">
        <button class="btn btn-primary" id="btn-analyze-app">🤖 ${i18n.t('uninstall.deepAnalyze') || '深度分析'}</button>
        <button class="btn btn-danger" id="btn-uninstall-app">🗑️ ${i18n.t('uninstall.uninstall') || '卸载应用'}</button>
      </div>
    `;

    // 绑定按钮事件
    document.getElementById('btn-analyze-app')?.addEventListener('click', () => {
      if (app.installLocation) {
        // 跳转到文件管理页面并分析
        document.getElementById('input-path').value = app.installLocation;
        this.navigateTo('main');
        setTimeout(() => {
          this.analyzeFolderDeep(app.installLocation);
        }, 100);
      } else {
        this.showToast(i18n.t('uninstall.noLocation') || '未找到安装位置', 'warning');
      }
    });

    document.getElementById('btn-uninstall-app')?.addEventListener('click', () => {
      if (app.uninstallString) {
        window.modal.confirm(
          i18n.t('uninstall.confirmTitle') || '确认卸载',
          `${i18n.t('uninstall.confirmMsg') || '确定要卸载'} "${app.name}"？\n\n${i18n.t('uninstall.confirmNote') || '将使用系统卸载程序进行卸载。'}`,
          () => {
            this.showToast(i18n.t('uninstall.starting') || '正在启动卸载程序...', 'info');
            // 实际卸载由系统处理
          }
        );
      } else {
        this.showToast(i18n.t('uninstall.noUninstaller') || '未找到卸载程序', 'warning');
      }
    });
  }

  filterApps(query) {
    if (!this.installedApps) return;
    
    const q = query.toLowerCase();
    const filtered = this.installedApps.filter(app => 
      app.name.toLowerCase().includes(q) ||
      (app.publisher && app.publisher.toLowerCase().includes(q))
    );
    this.renderApps(filtered);
  }

  async testAIConnection() {
    await this.saveSettings();
    
    const providerNames = {
      nvidia: 'NVIDIA NIM',
      openai: 'OpenAI',
      anthropic: 'Anthropic',
      deepseek: 'DeepSeek',
      gemini: 'Gemini',
      moonshot: 'Moonshot',
      ollama: 'Ollama',
      custom: '自定义'
    };
    
    const provider = this.settings.aiProvider;
    const providerName = providerNames[provider] || provider;
    
    modal.show({
      title: '测试连接',
      body: `<p>正在测试 ${providerName} 连接...</p>`,
      buttons: []
    });
    
    try {
      const result = await window.electronAPI.analyzeFile({
        name: 'test.txt',
        path: 'C:\\test\\test.txt',
        size: 1024,
        extension: '.txt'
      });
      
      if (result.error) {
        modal.show({
          title: '连接失败',
          body: `<p style="color: #dc3545;">${providerName} 连接失败</p>
                 <p style="color: #666;">${result.error}</p>`,
          buttons: [{ text: '确定', class: 'btn-primary' }]
        });
      } else {
        modal.show({
          title: '连接成功',
          body: `<p style="color: #28a745;">✅ ${providerName} 连接成功！</p>
                 <p style="color: #666;">AI 服务可以正常使用。</p>`,
          buttons: [{ text: '确定', class: 'btn-primary' }]
        });
      }
    } catch (e) {
      modal.show({
        title: '连接失败',
        body: `<p style="color: #dc3545;">${providerName} 连接失败</p>
               <p style="color: #666;">${e.message}</p>`,
        buttons: [{ text: '确定', class: 'btn-primary' }]
      });
    }
  }

  updateStats() {
    document.getElementById('stat-files').textContent = this.stats.scanned;
    document.getElementById('stat-safe').textContent = this.stats.safe;
    document.getElementById('stat-warning').textContent = this.stats.warning;
    document.getElementById('stat-deleted').textContent = this.stats.deleted;
  }

  addActivity(type, text) {
    const icons = { scan: '🔍', delete: '🗑️', analyze: '🤖' };
    this.activities.unshift({ icon: icons[type] || '📋', text, time: new Date() });
    if (this.activities.length > 5) this.activities.pop();
    
    const container = document.getElementById('activity-log');
    if (container) {
      container.innerHTML = this.activities.map(a => 
        `<span class="activity-item">${a.icon} ${a.text}</span>`
      ).join('');
    }
  }

  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }
}

window.app = new App();
