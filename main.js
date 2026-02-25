const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
let settings = {
  language: 'zh-CN',
  theme: 'light',
  aiProvider: 'nvidia',
  apiKeys: {
    nvidia: '',
    openai: '',
    anthropic: '',
    deepseek: '',
    gemini: '',
    moonshot: '',
    ollama: '',
    custom: ''
  },
  models: {
    nvidia: 'meta/llama-3.1-8b-instruct',
    openai: 'gpt-3.5-turbo',
    anthropic: 'claude-3-sonnet-20240229',
    deepseek: 'deepseek-chat',
    gemini: 'gemini-pro',
    moonshot: 'moonshot-v1-8k',
    ollama: 'llama2',
    custom: ''
  },
  customEndpoints: {
    custom: ''
  },
  scanPaths: [],
  watchDownloads: true,
  sidebarOpen: true,
  folderTreeWidth: '220px'
};

const settingsPath = path.join(app.getPath('userData'), 'settings.json');

function loadSettings() {
  try {
    if (fs.existsSync(settingsPath)) {
      const data = fs.readFileSync(settingsPath, 'utf-8');
      const loaded = JSON.parse(data);
      
      // 兼容旧版本配置迁移
      if (loaded.aiApiKey !== undefined && !loaded.apiKeys) {
        // 旧版本配置，迁移到新结构
        const oldProvider = loaded.aiProvider || 'nvidia';
        loaded.apiKeys = {
          nvidia: oldProvider === 'nvidia' ? loaded.aiApiKey : '',
          openai: oldProvider === 'openai' ? loaded.aiApiKey : '',
          anthropic: oldProvider === 'anthropic' ? loaded.aiApiKey : '',
          deepseek: oldProvider === 'deepseek' ? loaded.aiApiKey : '',
          gemini: oldProvider === 'gemini' ? loaded.aiApiKey : '',
          moonshot: oldProvider === 'moonshot' ? loaded.aiApiKey : '',
          ollama: oldProvider === 'ollama' ? loaded.aiApiKey : '',
          custom: oldProvider === 'custom' ? loaded.aiApiKey : ''
        };
        delete loaded.aiApiKey;
      }
      
      if (loaded.aiModel !== undefined && !loaded.models) {
        const oldProvider = loaded.aiProvider || 'nvidia';
        loaded.models = {
          nvidia: oldProvider === 'nvidia' ? loaded.aiModel : 'meta/llama-3.1-8b-instruct',
          openai: oldProvider === 'openai' ? loaded.aiModel : 'gpt-3.5-turbo',
          anthropic: oldProvider === 'anthropic' ? loaded.aiModel : 'claude-3-sonnet-20240229',
          deepseek: oldProvider === 'deepseek' ? loaded.aiModel : 'deepseek-chat',
          gemini: oldProvider === 'gemini' ? loaded.aiModel : 'gemini-pro',
          moonshot: oldProvider === 'moonshot' ? loaded.aiModel : 'moonshot-v1-8k',
          ollama: oldProvider === 'ollama' ? loaded.aiModel : 'llama2',
          custom: oldProvider === 'custom' ? loaded.aiModel : ''
        };
        delete loaded.aiModel;
      }
      
      if (loaded.customEndpoint !== undefined && !loaded.customEndpoints) {
        loaded.customEndpoints = { custom: loaded.customEndpoint };
        delete loaded.customEndpoint;
      }
      
      settings = { ...settings, ...loaded };
    }
  } catch (err) {
    console.error('Failed to load settings:', err);
  }
}

function saveSettings() {
  try {
    fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));
  } catch (err) {
    console.error('Failed to save settings:', err);
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    icon: path.join(__dirname, 'assets', 'icon.ico'),
    show: false
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  createMenu();
}

function createMenu() {
  const isMac = process.platform === 'darwin';
  
  const template = [
    {
      label: 'File',
      submenu: [
        { label: 'Settings', accelerator: 'CmdOrCtrl+,', click: () => mainWindow.webContents.send('navigate', 'settings') },
        { type: 'separator' },
        { label: 'Exit', accelerator: 'CmdOrCtrl+Q', click: () => app.quit() }
      ]
    },
    {
      label: 'View',
      submenu: [
        { label: 'Toggle Theme', accelerator: 'CmdOrCtrl+T', click: () => mainWindow.webContents.send('toggle-theme') },
        { type: 'separator' },
        { label: 'Toggle DevTools', accelerator: 'F12', click: () => mainWindow.webContents.toggleDevTools() },
        { type: 'separator' },
        { label: 'Reload', accelerator: 'CmdOrCtrl+R', click: () => mainWindow.webContents.reload() }
      ]
    },
    {
      label: 'Help',
      submenu: [
        { label: 'About', click: () => mainWindow.webContents.send('show-about') }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

app.whenReady().then(() => {
  loadSettings();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

ipcMain.handle('get-settings', () => {
  return settings;
});

ipcMain.handle('save-settings', (event, newSettings) => {
  settings = { ...settings, ...newSettings };
  saveSettings();
  return { success: true };
});

ipcMain.handle('select-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory']
  });
  return result.filePaths;
});

// 获取文件夹树结构（用于左侧导航）
ipcMain.handle('get-folder-tree', async (event, folderPath, depth = 1) => {
  const result = [];
  
  function scanTree(dir, currentDepth) {
    if (currentDepth > depth) return [];
    
    try {
      const items = fs.readdirSync(dir);
      const folders = [];
      
      for (const item of items) {
        const fullPath = path.join(dir, item);
        try {
          const stat = fs.statSync(fullPath);
          if (stat.isDirectory()) {
            const node = {
              name: item,
              path: fullPath,
              children: currentDepth < depth ? scanTree(fullPath, currentDepth + 1) : []
            };
            folders.push(node);
          }
        } catch (e) {
          // Skip inaccessible
        }
      }
      
      return folders.sort((a, b) => a.name.localeCompare(b.name));
    } catch (e) {
      return [];
    }
  }
  
  return scanTree(folderPath, 1);
});

// 获取文件夹内容（用于右侧文件列表）
ipcMain.handle('get-folder-files', async (event, folderPath, options = {}) => {
  const { sortBy = 'name', sortOrder = 'asc', page = 1, pageSize = 200 } = options;
  const files = [];
  
  try {
    const items = fs.readdirSync(folderPath);
    
    for (const item of items) {
      const fullPath = path.join(folderPath, item);
      try {
        const stat = fs.statSync(fullPath);
        files.push({
          name: item,
          path: fullPath,
          type: stat.isDirectory() ? 'folder' : 'file',
          size: stat.size,
          modified: stat.mtime,
          extension: stat.isFile() ? path.extname(item).toLowerCase() : ''
        });
      } catch (e) {
        // Skip inaccessible
      }
    }
    
    // Sort
    files.sort((a, b) => {
      // Folders first
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
      
      let comparison = 0;
      if (sortBy === 'name') {
        comparison = a.name.localeCompare(b.name);
      } else if (sortBy === 'size') {
        comparison = a.size - b.size;
      } else if (sortBy === 'modified') {
        comparison = new Date(a.modified) - new Date(b.modified);
      }
      
      return sortOrder === 'desc' ? -comparison : comparison;
    });
    
    // Pagination
    const total = files.length;
    const start = (page - 1) * pageSize;
    const paginatedFiles = files.slice(start, start + pageSize);
    
    return {
      files: paginatedFiles,
      total,
      page,
      pageSize,
      hasMore: start + pageSize < total
    };
  } catch (e) {
    return { files: [], total: 0, page: 1, pageSize, hasMore: false, error: e.message };
  }
});

ipcMain.handle('scan-folder', async (event, folderPath) => {
  const files = [];
  
  function scanRecursive(dir, depth = 0) {
    if (depth > 10) return;
    
    try {
      const items = fs.readdirSync(dir);
      for (const item of items) {
        const fullPath = path.join(dir, item);
        try {
          const stat = fs.statSync(fullPath);
          files.push({
            name: item,
            path: fullPath,
            type: stat.isDirectory() ? 'folder' : 'file',
            size: stat.size,
            modified: stat.mtime,
            extension: stat.isFile() ? path.extname(item).toLowerCase() : ''
          });
        } catch (e) {
          // Skip files we can't access
        }
      }
    } catch (e) {
      // Skip directories we can't access
    }
  }
  
  scanRecursive(folderPath);
  return files;
});

ipcMain.handle('analyze-file', async (event, fileInfo) => {
  const context = await gatherFileContext(fileInfo);
  const prompt = buildAnalysisPrompt(fileInfo, context);
  const result = await callAI(prompt);
  if (!result.error) {
    result.context = context;
  }
  return result;
});

ipcMain.handle('analyze-folder', async (event, folderPath) => {
  const analysis = await analyzeFolderDeep(folderPath);
  return analysis;
});

async function analyzeFolderDeep(folderPath) {
  const analysis = {
    path: folderPath,
    folderName: path.basename(folderPath),
    totalFiles: 0,
    totalSize: 0,
    fileTypes: {},
    structure: [],
    relatedApp: null,
    registryRefs: [],
    configFile: null,
    executableFile: null,
    dependencies: [],
    aiSummary: null
  };

  function scanDeep(dir, depth = 0, structure = []) {
    if (depth > 5) return;
    
    try {
      const items = fs.readdirSync(dir);
      for (const item of items) {
        const fullPath = path.join(dir, item);
        try {
          const stat = fs.statSync(fullPath);
          
          if (stat.isDirectory()) {
            const folderInfo = {
              name: item,
              type: 'folder',
              path: fullPath,
              children: []
            };
            scanDeep(fullPath, depth + 1, folderInfo.children);
            structure.push(folderInfo);
          } else {
            const ext = path.extname(item).toLowerCase();
            const fileInfo = {
              name: item,
              type: 'file',
              path: fullPath,
              extension: ext,
              size: stat.size
            };
            
            analysis.totalFiles++;
            analysis.totalSize += stat.size;
            
            const type = getFileCategory(ext);
            analysis.fileTypes[type] = (analysis.fileTypes[type] || 0) + 1;
            
            if (['.exe', '.msi'].includes(ext) && !analysis.executableFile) {
              analysis.executableFile = fileInfo;
            }
            
            if (['.json', '.yaml', '.yml', '.xml', '.ini', '.cfg', '.toml'].includes(ext)) {
              if (!analysis.configFile && stat.size < 50000) {
                try {
                  fileInfo.content = fs.readFileSync(fullPath, 'utf-8');
                  analysis.configFile = fileInfo;
                } catch (e) {}
              }
            }
            
            structure.push(fileInfo);
          }
        } catch (e) {}
      }
    } catch (e) {}
  }

  scanDeep(folderPath, 0, analysis.structure);

  try {
    const Registry = require('winreg');
    const regPaths = [
      { hive: Registry.HKLM, key: '\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall' },
      { hive: Registry.HKLM, key: '\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall' },
      { hive: Registry.HKCU, key: '\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall' }
    ];

    const folderPathLower = folderPath.toLowerCase();

    for (const regPath of regPaths) {
      try {
        const regKey = new Registry({ hive: regPath.hive, key: regPath.key });
        const subKeys = await new Promise((resolve, reject) => {
          regKey.keys((err, items) => {
            if (err) reject(err);
            else resolve(items || []);
          });
        });

        for (const subKey of subKeys) {
          try {
            const values = await new Promise((resolve, reject) => {
              subKey.values((err, items) => {
                if (err) reject(err);
                else resolve(items || []);
              });
            });

            const app = {};
            for (const v of values) {
              if (v.name === 'DisplayName') app.name = v.value;
              if (v.name === 'Publisher') app.publisher = v.value;
              if (v.name === 'InstallLocation') app.installLocation = v.value;
              if (v.name === 'UninstallString') app.uninstallString = v.value;
              if (v.name === 'DisplayVersion') app.version = v.value;
            }

            if (app.installLocation && folderPathLower.startsWith(app.installLocation.toLowerCase())) {
              analysis.relatedApp = app;
              break;
            }
          } catch (e) {}
        }
        if (analysis.relatedApp) break;
      } catch (e) {}
    }
  } catch (e) {}

  if (analysis.configFile || analysis.executableFile || analysis.relatedApp) {
    const prompt = buildFolderAnalysisPrompt(analysis);
    analysis.aiSummary = await callAI(prompt);
  }

  return analysis;
}

function getFileCategory(ext) {
  const categories = {
    '可执行文件': ['.exe', '.msi', '.bat', '.cmd', '.ps1', '.vbs'],
    '动态库': ['.dll', '.ocx', '.ax'],
    '配置文件': ['.json', '.yaml', '.yml', '.xml', '.ini', '.cfg', '.conf', '.toml', '.properties'],
    '文档': ['.doc', '.docx', '.pdf', '.txt', '.md', '.rtf'],
    '图片': ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.svg', '.ico', '.webp'],
    '视频': ['.mp4', '.avi', '.mkv', '.mov', '.wmv'],
    '音频': ['.mp3', '.wav', '.flac', '.aac'],
    '压缩包': ['.zip', '.rar', '.7z', '.tar', '.gz'],
    '代码': ['.js', '.ts', '.py', '.java', '.cpp', '.c', '.cs', '.go'],
    '数据库': ['.db', '.sqlite', '.mdb'],
    '日志': ['.log'],
    '缓存': ['.cache', '.tmp'],
    '其他': []
  };

  for (const [category, extensions] of Object.entries(categories)) {
    if (extensions.includes(ext)) return category;
  }
  return '其他';
}

function buildFolderAnalysisPrompt(analysis) {
  let structureInfo = '';
  const flattenStructure = (items, depth = 0) => {
    let result = '';
    for (const item of items.slice(0, 30)) {
      const indent = '  '.repeat(depth);
      if (item.type === 'folder') {
        result += `${indent}📁 ${item.name}/\n`;
        if (item.children && item.children.length > 0 && depth < 2) {
          result += flattenStructure(item.children, depth + 1);
        }
      } else {
        result += `${indent}📄 ${item.name} (${(item.size / 1024).toFixed(1)}KB)\n`;
      }
    }
    return result;
  };
  structureInfo = flattenStructure(analysis.structure);

  let appInfo = '';
  if (analysis.relatedApp) {
    appInfo = `
已安装应用信息:
- 名称: ${analysis.relatedApp.name}
- 发布者: ${analysis.relatedApp.publisher || '未知'}
- 版本: ${analysis.relatedApp.version || '未知'}
- 有卸载程序: ${analysis.relatedApp.uninstallString ? '是' : '否'}`;
  }

  let configInfo = '';
  if (analysis.configFile) {
    const content = analysis.configFile.content || '';
    configInfo = `
配置文件: ${analysis.configFile.name}
内容预览:
\`\`\`
${content.substring(0, 1000)}${content.length > 1000 ? '\n...(已截断)' : ''}
\`\`\``;
  }

  let exeInfo = '';
  if (analysis.executableFile) {
    exeInfo = `
主程序: ${analysis.executableFile.name}`;
  }

  const typeStats = Object.entries(analysis.fileTypes)
    .map(([type, count]) => `${type}: ${count}个`)
    .join(', ');

  return `你是一个专业的Windows系统分析专家。请分析以下文件夹并返回JSON格式的分析结果。

文件夹路径: ${analysis.path}
文件夹名: ${analysis.folderName}
统计信息:
- 总文件数: ${analysis.totalFiles}
- 总大小: ${(analysis.totalSize / 1024 / 1024).toFixed(2)} MB
- 文件类型分布: ${typeStats}
${appInfo}${exeInfo}${configInfo}

目录结构:
${structureInfo}

请返回以下JSON格式（仅返回JSON）：
{
  "appType": "这是什么类型的应用/文件夹（如：开发工具、游戏、系统工具、临时文件等）",
  "appName": "具体的应用名称",
  "purpose": "这个文件夹的整体作用（100字以内）",
  "isCompleteApp": true或false（是否是一个完整的应用程序）,
  "canDelete": true或false（整个文件夹是否可以删除）,
  "riskLevel": "low"或"medium"或"high",
  "importantFiles": ["列出最重要的文件及其作用"],
  "dependentFiles": ["列出有依赖关系的文件组"],
  "deletionImpact": "删除整个文件夹的影响（100字以内）",
  "recommendation": "详细建议（150字以内）",
  "filesToKeep": ["建议保留的文件"],
  "filesCanDelete": ["可以安全删除的文件"]
}

重要规则：
1. 如果有注册表关联（relatedApp存在），isCompleteApp=true，canDelete=false
2. 如果包含.exe主程序，说明是应用程序，删除需谨慎
3. 如果是temp/cache目录，canDelete通常为true
4. 分析配置文件内容判断应用用途
5. dependentFiles要说明文件间的依赖关系`;
}

async function gatherFileContext(fileInfo) {
  const context = {
    siblingFiles: [],
    relatedApp: null,
    parentFolders: [],
    fileType: 'unknown',
    fileContent: null,
    fileSize: 0,
    isLocked: false,
    registryRefs: [],
    dependencies: []
  };

  try {
    const stat = fs.statSync(fileInfo.path);
    context.fileSize = stat.size;
  } catch (e) {}

  try {
    const dir = path.dirname(fileInfo.path);
    const items = fs.readdirSync(dir).slice(0, 20);
    
    for (const item of items) {
      try {
        const itemPath = path.join(dir, item);
        const stat = fs.statSync(itemPath);
        context.siblingFiles.push({
          name: item,
          type: stat.isDirectory() ? 'folder' : 'file',
          extension: stat.isFile() ? path.extname(item).toLowerCase() : ''
        });
      } catch (e) {}
    }
  } catch (e) {}

  const pathParts = fileInfo.path.split(/[/\\]/);
  context.parentFolders = pathParts.slice(-5, -1);

  const ext = fileInfo.extension.toLowerCase();
  const fileTypes = {
    executable: ['.exe', '.msi', '.bat', '.cmd', '.ps1', '.vbs', '.js'],
    config: ['.json', '.yaml', '.yml', '.xml', '.ini', '.cfg', '.conf', '.toml', '.properties'],
    document: ['.doc', '.docx', '.pdf', '.txt', '.md', '.rtf', '.log'],
    image: ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.svg', '.ico', '.webp'],
    video: ['.mp4', '.avi', '.mkv', '.mov', '.wmv', '.flv'],
    audio: ['.mp3', '.wav', '.flac', '.aac', '.ogg'],
    archive: ['.zip', '.rar', '.7z', '.tar', '.gz'],
    code: ['.js', '.ts', '.py', '.java', '.cpp', '.c', '.cs', '.go', '.rs', '.sh'],
    database: ['.db', '.sqlite', '.sqlite3', '.mdb', '.accdb'],
    log: ['.log'],
    cache: ['.cache', '.tmp'],
    dll: ['.dll', '.so', '.dylib', '.ocx', '.ax'],
    font: ['.ttf', '.otf', '.woff', '.woff2'],
    certificate: ['.cer', '.crt', '.pem', '.key', '.pfx']
  };

  for (const [type, extensions] of Object.entries(fileTypes)) {
    if (extensions.includes(ext)) {
      context.fileType = type;
      break;
    }
  }

  try {
    const fd = fs.openSync(fileInfo.path, 'r+');
    fs.closeSync(fd);
  } catch (e) {
    if (e.code === 'EBUSY' || e.code === 'EPERM' || e.code === 'EACCES') {
      context.isLocked = true;
    }
  }

  const readableExtensions = ['.txt', '.json', '.xml', '.yaml', '.yml', '.ini', '.cfg', '.conf', '.log', '.md', '.properties', '.toml', '.bat', '.cmd', '.ps1', '.sh', '.js', '.ts', '.py', '.html', '.css', '.sql', '.csv'];
  
  if (readableExtensions.includes(ext) && context.fileSize < 102400) {
    try {
      let content = fs.readFileSync(fileInfo.path, 'utf-8');
      if (content.length > 2000) {
        content = content.substring(0, 2000) + '\n... (内容已截断)';
      }
      context.fileContent = content;
    } catch (e) {}
  }

  if (ext === '.dll' || ext === '.exe') {
    try {
      const buffer = fs.readFileSync(fileInfo.path);
      const header = buffer.slice(0, Math.min(512, buffer.length));
      
      if (buffer[0] === 0x4D && buffer[1] === 0x5A) {
        context.binaryInfo = {
          type: 'PE executable',
          isPE: true
        };
        
        const peOffset = buffer.readUInt32LE(60);
        if (peOffset + 6 < buffer.length) {
          const machineType = buffer.readUInt16LE(peOffset + 4);
          context.binaryInfo.machine = machineType === 0x8664 ? 'x64' : machineType === 0x014c ? 'x86' : 'unknown';
        }
      }
    } catch (e) {}
  }

  try {
    const Registry = require('winreg');
    const searchPatterns = [
      fileInfo.name.toLowerCase(),
      path.basename(fileInfo.path, ext).toLowerCase()
    ];

    const regSearchPaths = [
      { hive: Registry.HKLM, key: '\\SOFTWARE', name: 'HKLM' },
      { hive: Registry.HKCU, key: '\\SOFTWARE', name: 'HKCU' },
      { hive: Registry.HKLM, key: '\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run', name: 'Startup (Machine)' },
      { hive: Registry.HKCU, key: '\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run', name: 'Startup (User)' }
    ];

    for (const regPath of regSearchPaths) {
      try {
        const regKey = new Registry({ hive: regPath.hive, key: regPath.key });
        const values = await new Promise((resolve, reject) => {
          regKey.values((err, items) => {
            if (err) reject(err);
            else resolve(items || []);
          });
        });

        for (const v of values) {
          for (const pattern of searchPatterns) {
            if (v.value && v.value.toLowerCase().includes(pattern)) {
              context.registryRefs.push({
                location: regPath.name,
                key: regPath.key,
                name: v.name,
                value: v.value.substring(0, 200)
              });
            }
          }
        }
      } catch (e) {}
    }
  } catch (e) {}

  try {
    const Registry = require('winreg');
    const regPaths = [
      { hive: Registry.HKLM, key: '\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall' },
      { hive: Registry.HKLM, key: '\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall' },
      { hive: Registry.HKCU, key: '\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall' }
    ];

    const filePathLower = fileInfo.path.toLowerCase();

    for (const regPath of regPaths) {
      try {
        const regKey = new Registry({ hive: regPath.hive, key: regPath.key });
        const subKeys = await new Promise((resolve, reject) => {
          regKey.keys((err, items) => {
            if (err) reject(err);
            else resolve(items || []);
          });
        });

        for (const subKey of subKeys) {
          try {
            const values = await new Promise((resolve, reject) => {
              subKey.values((err, items) => {
                if (err) reject(err);
                else resolve(items || []);
              });
            });

            const app = {};
            for (const v of values) {
              if (v.name === 'DisplayName') app.name = v.value;
              if (v.name === 'Publisher') app.publisher = v.value;
              if (v.name === 'InstallLocation') app.installLocation = v.value;
              if (v.name === 'UninstallString') app.uninstallString = v.value;
            }

            if (app.installLocation && filePathLower.startsWith(app.installLocation.toLowerCase())) {
              context.relatedApp = {
                name: app.name,
                publisher: app.publisher,
                installLocation: app.installLocation,
                uninstallString: app.uninstallString
              };
              break;
            }
          } catch (e) {}
        }
        if (context.relatedApp) break;
      } catch (e) {}
    }
  } catch (e) {}

  return context;
}

function buildAnalysisPrompt(fileInfo, context) {
  let siblingInfo = '';
  if (context.siblingFiles.length > 0) {
    const files = context.siblingFiles.slice(0, 10).map(f => 
      `${f.name}${f.extension || ''} (${f.type})`
    ).join(', ');
    siblingInfo = `\n- 同目录文件: ${files}`;
  }

  let appInfo = '';
  if (context.relatedApp) {
    appInfo = `\n- 关联应用: ${context.relatedApp.name}${context.relatedApp.publisher ? ` (发布者: ${context.relatedApp.publisher})` : ''}`;
  }

  let pathInfo = '';
  if (context.parentFolders.length > 0) {
    pathInfo = `\n- 目录层级: ${context.parentFolders.join(' > ')}`;
  }

  let lockInfo = '';
  if (context.isLocked) {
    lockInfo = `\n- 文件状态: 被占用/锁定（可能正在被使用）`;
  }

  let sizeInfo = '';
  if (context.fileSize) {
    const sizeKB = (context.fileSize / 1024).toFixed(2);
    sizeInfo = `\n- 文件大小: ${sizeKB} KB`;
  }

  let regInfo = '';
  if (context.registryRefs && context.registryRefs.length > 0) {
    const refs = context.registryRefs.slice(0, 3).map(r => 
      `${r.location}: ${r.name}`
    ).join('; ');
    regInfo = `\n- 注册表引用: ${refs}${context.registryRefs.length > 3 ? '...' : ''}`;
  }

  let binaryInfo = '';
  if (context.binaryInfo) {
    binaryInfo = `\n- 二进制信息: ${context.binaryInfo.type}${context.binaryInfo.machine ? `, 架构: ${context.binaryInfo.machine}` : ''}`;
  }

  let contentInfo = '';
  if (context.fileContent) {
    const content = context.fileContent.replace(/```/g, '').replace(/\n/g, '\\n').substring(0, 500);
    contentInfo = `\n\n文件内容预览:
\`\`\`
${context.fileContent.substring(0, 800)}
\`\`\``;
  }

  return `你是一个专业的Windows系统文件分析专家。请分析以下文件并返回JSON格式的分析结果。

文件信息:
- 文件名: ${fileInfo.name}
- 完整路径: ${fileInfo.path}
- 扩展名: ${fileInfo.extension || '无'}
- 文件类型: ${context.fileType}${sizeInfo}${lockInfo}${siblingInfo}${appInfo}${pathInfo}${regInfo}${binaryInfo}${contentInfo}

请根据以上信息（特别是文件内容），返回以下JSON格式（仅返回JSON，不要其他内容）：
{
  "appName": "该文件所属的应用程序名称，根据路径、内容和同目录文件推断",
  "purpose": "该文件的作用描述（50字以内），如果有内容预览，请结合内容分析",
  "canDelete": true或false，
  "riskLevel": "low"或"medium"或"high",
  "dependencies": ["该文件依赖或关联的其他文件/组件"],
  "impactIfDeleted": "如果删除此文件可能产生的影响（50字以内）",
  "recommendation": "具体建议（80字以内）"
}

重要判断规则：
1. 如果文件被注册表引用或属于已安装应用目录，canDelete必须为false
2. 如果文件正在被使用(isLocked=true)，canDelete必须为false
3. 如果是配置文件(.json/.xml/.ini等)且有实际内容，说明其配置目的
4. 如果是脚本文件(.bat/.ps1/.js等)，根据内容判断其功能
5. 如果是缓存/临时文件(temp目录/.cache/.tmp)，canDelete通常为true
6. 风险等级要结合文件重要性综合判断`;
}

async function callAI(prompt, timeout = 120000) {
  const provider = settings.aiProvider;
  const apiKey = settings.apiKeys?.[provider] || '';
  const model = settings.models?.[provider] || '';
  const customEndpoint = settings.customEndpoints?.[provider] || '';
  
  if (!apiKey && provider !== 'ollama') {
    return { error: '请先在设置中配置 AI API Key' };
  }
  
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  
  try {
    const endpoints = {
      nvidia: 'https://integrate.api.nvidia.com/v1/chat/completions',
      openai: 'https://api.openai.com/v1/chat/completions',
      anthropic: 'https://api.anthropic.com/v1/messages',
      deepseek: 'https://api.deepseek.com/v1/chat/completions',
      gemini: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent',
      moonshot: 'https://api.moonshot.cn/v1/chat/completions',
      ollama: 'http://localhost:11434/api/generate'
    };
    
    let endpoint;
    if (provider === 'custom' && customEndpoint) {
      endpoint = customEndpoint;
    } else {
      endpoint = endpoints[provider];
    }
    
    if (!endpoint) {
      return { error: `未配置的 AI 服务商: ${provider}` };
    }
    
    console.log(`[AI] Calling ${provider} at ${endpoint}`);
    
    if (provider === 'ollama') {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: model || 'llama2', prompt: prompt, stream: false }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      if (!response.ok) {
        const errText = await response.text();
        return { error: `Ollama 请求失败 (${response.status}): ${errText}` };
      }
      const data = await response.json();
      return parseAIResponse(data.response);
    }
    
    if (provider === 'anthropic') {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: model || 'claude-3-sonnet-20240229',
          max_tokens: 1024,
          messages: [{ role: 'user', content: prompt }]
        }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      if (!response.ok) {
        const errText = await response.text();
        return { error: `Anthropic 请求失败 (${response.status}): ${errText}` };
      }
      const data = await response.json();
      if (data.error) {
        return { error: `Anthropic 错误: ${data.error.message || JSON.stringify(data.error)}` };
      }
      return parseAIResponse(data.content[0].text);
    }
    
    if (provider === 'gemini') {
      const response = await fetch(`${endpoint}?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      if (!response.ok) {
        const errText = await response.text();
        return { error: `Gemini 请求失败 (${response.status}): ${errText}` };
      }
      const data = await response.json();
      if (data.error) {
        return { error: `Gemini 错误: ${data.error.message || JSON.stringify(data.error)}` };
      }
      return parseAIResponse(data.candidates[0].content.parts[0].text);
    }
    
    const defaultModels = {
      nvidia: 'meta/llama-3.1-8b-instruct',
      openai: 'gpt-3.5-turbo',
      deepseek: 'deepseek-chat',
      moonshot: 'moonshot-v1-8k',
      custom: 'gpt-3.5-turbo'
    };
    
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: model || defaultModels[provider] || defaultModels.custom,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 1024
      }),
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      const errText = await response.text();
      return { error: `${provider} 请求失败 (${response.status}): ${errText}` };
    }
    
    const data = await response.json();
    
    if (data.error) {
      return { error: `${provider} 错误: ${data.error.message || JSON.stringify(data.error)}` };
    }
    
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      return { error: `响应格式异常: ${JSON.stringify(data)}` };
    }
    
    return parseAIResponse(data.choices[0].message.content);
    
  } catch (err) {
    console.error('[AI] Error:', err);
    if (err.name === 'AbortError') {
      return { error: 'AI 请求超时，请稍后重试' };
    }
    return { error: `AI 调用失败: ${err.message}` };
  }
}

function parseAIResponse(response) {
  try {
    if (!response || typeof response !== 'string') {
      return { error: 'AI 响应为空', raw: response };
    }
    
    // Try to find and parse JSON in response
    // First, try to find complete JSON object
    let jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      // Try to parse - if fails, try to fix common issues
      try {
        return JSON.parse(jsonMatch[0]);
      } catch (parseErr) {
        // Try to fix common JSON issues
        let fixed = jsonMatch[0];
        // Fix trailing commas
        fixed = fixed.replace(/,(\s*})/g, '$1');
        // Fix missing quotes around keys
        fixed = fixed.replace(/([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)(\s*:)/g, '$1"$2"$3');
        // Fix single quotes to double quotes
        fixed = fixed.replace(/'/g, '"');
        
        try {
          return JSON.parse(fixed);
        } catch (e2) {
          // Still failed, return with error info
          return { error: 'JSON解析失败: ' + parseErr.message, raw: response };
        }
      }
    }
    
    // If no JSON found, return text response
    return { text: response.trim() };
  } catch (e) {
    return { error: '响应解析错误: ' + e.message, raw: response };
  }
}

ipcMain.handle('delete-files', async (event, files) => {
  const results = [];
  
  for (const file of files) {
    try {
      if (fs.existsSync(file.path)) {
        if (fs.statSync(file.path).isDirectory()) {
          fs.rmSync(file.path, { recursive: true, force: true });
        } else {
          fs.unlinkSync(file.path);
        }
        results.push({ path: file.path, success: true });
      } else {
        results.push({ path: file.path, success: false, error: '文件不存在' });
      }
    } catch (err) {
      results.push({ path: file.path, success: false, error: err.message });
    }
  }
  
  return results;
});

ipcMain.handle('get-installed-apps', async () => {
  const apps = [];
  
  try {
    const Registry = require('winreg');
    
    const regPaths = [
      { hive: Registry.HKLM, key: '\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall' },
      { hive: Registry.HKLM, key: '\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall' },
      { hive: Registry.HKCU, key: '\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall' }
    ];
    
    for (const regPath of regPaths) {
      try {
        const regKey = new Registry({ hive: regPath.hive, key: regPath.key });
        const subKeys = await new Promise((resolve, reject) => {
          regKey.keys((err, items) => {
            if (err) reject(err);
            else resolve(items || []);
          });
        });
        
        for (const subKey of subKeys) {
          try {
            const values = await new Promise((resolve, reject) => {
              subKey.values((err, items) => {
                if (err) reject(err);
                else resolve(items || []);
              });
            });
            
            const app = {};
            for (const v of values) {
              if (v.name === 'DisplayName') app.name = v.value;
              if (v.name === 'DisplayVersion') app.version = v.value;
              if (v.name === 'Publisher') app.publisher = v.value;
              if (v.name === 'InstallLocation') app.installLocation = v.value;
              if (v.name === 'UninstallString') app.uninstallString = v.value;
              if (v.name === 'DisplayIcon') app.icon = v.value;
            }
            
            if (app.name && !apps.find(a => a.name === app.name)) {
              apps.push(app);
            }
          } catch (e) {}
        }
      } catch (e) {}
    }
  } catch (e) {
    console.error('Failed to read registry:', e);
  }
  
  return apps.sort((a, b) => a.name.localeCompare(b.name));
});

ipcMain.handle('get-app-details', async (event, appInfo) => {
  const details = {
    ...appInfo,
    files: [],
    totalSize: 0,
    registryItems: [],
    appDataPath: null,
    installDate: null,
    foundFiles: [],
    error: null
  };

  
  // 尝试多种方式查找安装位置
  const possibleLocations = [];
  
  // 从应用信息中获取可能的安装位置
  if (appInfo.installLocation) {
    possibleLocations.push(appInfo.installLocation);
  }
  
  // 从注册表获取的安装位置
  if (appInfo.registryInstallLocation) {
    possibleLocations.push(appInfo.registryInstallLocation);
  }
  
  // 尝试 Program Files
  if (appInfo.name) {
    const programFilesX86 = `C:\\Program Files\\${appInfo.name}`;
    const programFilesX64 = `C:\\Program Files (x86)\\${appInfo.name}`;
    possibleLocations.push(programFilesX86, programFilesX64);
  }
  
  // 尝试常见安装目录
  let programFiles = '';
  let programFilesX86 = '';
  try { programFiles = app.getPath('programFiles'); } catch (e) {}
  try { programFilesX86 = app.getPath('programFilesX86'); } catch (e) {}
  
  const commonPaths = [
    programFiles ? path.join(programFiles, appInfo.name) : '',
    programFiles ? path.join(programFiles, 'Common Files', appInfo.name) : '',
    programFilesX86 ? path.join(programFilesX86, 'Common Files', appInfo.name) : '',
    `C:\\Program Files\\WindowsApps\\${appInfo.name}`,
    `C:\\ProgramData\\${appInfo.name}`,
    `C:\\ProgramData\\Microsoft\\Windows\\Apps\\${appInfo.name}`
  ].filter(p => p);
  possibleLocations.push(...commonPaths);
  
  // 扫描所有可能的位置
  for (const loc of possibleLocations) {
    if (fs.existsSync(loc)) {
      try {
        let totalSize = 0;
        const structure = [];
        const foundFiles = [];

        function scanDir(dir, depth = 0, parentObj = null) {
          if (depth > 4) return;
          
          try {
            const items = fs.readdirSync(dir);
            for (const item of items) {
              const fullPath = path.join(dir, item);
              try {
                const stat = fs.statSync(fullPath);
                if (stat.isDirectory()) {
                  const folderInfo = {
                    name: item,
                    type: 'folder',
                    path: fullPath,
                    children: []
                  };
                  if (parentObj) {
                    parentObj.children.push(folderInfo);
                  } else {
                    structure.push(folderInfo);
                  }
                  if (depth < 3) {
                    scanDir(fullPath, depth + 1, folderInfo);
                  }
                } else {
                  totalSize += stat.size;
                  const fileInfo = {
                    name: item,
                    type: 'file',
                    path: fullPath,
                    size: stat.size
                  };
                  if (parentObj) {
                    parentObj.children.push(fileInfo);
                  } else {
                    foundFiles.push(fileInfo);
                  }
                }
              } catch (e) {
                // Skip inaccessible files
              }
            }
          } catch (e) {
            // Skip inaccessible directories
          }
        }

        scanDir(loc);
        
        details.files = structure;
        details.totalSize = totalSize;
        details.foundFiles = foundFiles;
        
        // 设置安装目录
        if (!details.installLocation) {
          details.installLocation = loc;
        }
        
        break;
      } catch (e) {
        details.error = `无法访问 ${loc}: ${e.message}`;
      }
    }
  }
  
  // 如果没有找到任何文件，尝试查找可执行文件
  if (details.files.length === 0 && appInfo.executable) {
    try {
      const execDir = path.dirname(appInfo.executable);
      if (fs.existsSync(execDir)) {
        details.installLocation = execDir;
        
        const items = fs.readdirSync(execDir);
        for (const item of items) {
          const fullPath = path.join(execDir, item);
          try {
            const stat = fs.statSync(fullPath);
            details.files.push({
              name: item,
              type: stat.isDirectory() ? 'folder' : 'file',
              path: fullPath,
              size: stat.size
            });
          } catch (e) {}
        }
      }
    } catch (e) {}
  }
  
  // 获取安装日期
  if (details.installLocation && fs.existsSync(details.installLocation)) {
    try {
      const stat = fs.statSync(details.installLocation);
      details.installDate = stat.birthtime || stat.ctime;
    } catch (e) {}
  }
  
  // 查找 AppData 中的配置
  try {
    const appName = appInfo.name.toLowerCase().replace(/\s+/g, '');
    let appData = '';
    try { appData = app.getPath('appData'); } catch (e) {}
    
    const appDataPaths = [
      appData ? path.join(appData, appName) : '',
      appData ? path.join(appData, '..', 'Local', appName) : '',
      appData ? path.join(appData, '..', 'Roaming', appName) : '',
      appData ? path.join(appData, '..', 'LocalLow', appName) : ''
    ].filter(p => p);
    
    for (const dataPath of appDataPaths) {
      if (fs.existsSync(dataPath)) {
        details.appDataPath = dataPath;
        break;
      }
    }
  } catch (e) {}
  
  // 查找相关注册表项
  try {
    const Registry = require('winreg');
    const appNameLower = appInfo.name.toLowerCase();
    const publisherLower = (appInfo.publisher || '').toLowerCase();
    
    const searchPaths = [
      { hive: Registry.HKLM, key: '\\SOFTWARE' },
      { hive: Registry.HKCU, key: '\\SOFTWARE' },
      { hive: Registry.HKLM, key: '\\SOFTWARE\\Classes' },
      { hive: Registry.HKCU, key: '\\SOFTWARE\\Classes' }
    ];

    for (const searchPath of searchPaths) {
      try {
        const regKey = new Registry({ hive: searchPath.hive, key: searchPath.key });
        const subKeys = await new Promise((resolve, reject) => {
          regKey.keys((err, items) => {
            if (err) reject(err);
            else resolve(items || []);
          });
        });

        for (const subKey of subKeys.slice(0, 100)) {
          const keyName = subKey.key.split('\\').pop().toLowerCase();
          if (keyName.includes(appNameLower) || 
              (publisherLower && keyName.includes(publisherLower))) {
            details.registryItems.push({
              hive: searchPath.hive === Registry.HKLM ? 'HKLM' : 'HKCU',
              key: subKey.key
            });
            if (details.registryItems.length >= 15) break;
          }
        }
        if (details.registryItems.length >= 15) break;
      } catch (e) {}
    }
  } catch (e) {}
  
  // 如果还是没找到任何信息，添加提示
  if (details.files.length === 0 && details.registryItems.length === 0) {
    details.error = '未找到相关文件或注册表信息。该应用可能已被卸载或文件位置已更改.';
  }
  
  return details;
});

ipcMain.handle('watch-folder', (event, folderPath) => {
  const chokidar = require('chokidar');
  const watcher = chokidar.watch(folderPath, {
    ignored: /(^|[\/\\])\../,
    persistent: true,
    ignoreInitial: true
  });
  
  watcher.on('add', (filePath) => {
    mainWindow.webContents.send('file-added', {
      path: filePath,
      name: path.basename(filePath),
      size: fs.statSync(filePath).size
    });
  });
  
  return { watching: true, path: folderPath };
});

ipcMain.handle('chat', async (event, { question, analysisResult, history }) => {
  const provider = settings.aiProvider;
  const apiKey = settings.apiKeys?.[provider] || '';
  
  if (!apiKey && provider !== 'ollama') {
    return { error: '请先在设置中配置 AI API Key' };
  }

  const systemPrompt = buildChatSystemPrompt(analysisResult);
  const messages = [
    { role: 'system', content: systemPrompt },
    ...(history || []),
    { role: 'user', content: question }
  ];

  try {
    const result = await callChatAI(messages);
    return result;
  } catch (err) {
    return { error: `对话失败: ${err.message}` };
  }
});

function buildChatSystemPrompt(analysis) {
  if (!analysis) {
    return `你是专业的文件管理助手。用户还没有分析任何文件夹。
请礼貌地提醒用户先选择文件夹并进行深度分析，然后再提问。`;
  }

  let fileInfo = '';
  if (analysis.structure && analysis.structure.length > 0) {
    const flattenStructure = (items, depth = 0) => {
      let result = '';
      for (const item of items.slice(0, 30)) {
        if (item.type === 'folder') {
          result += `${'  '.repeat(depth)}📁 ${item.name}/\n`;
          if (item.children && depth < 2) {
            result += flattenStructure(item.children, depth + 1);
          }
        } else {
          result += `${'  '.repeat(depth)}📄 ${item.name} (${(item.size / 1024).toFixed(1)}KB)\n`;
        }
      }
      return result;
    };
    fileInfo = `\n文件列表:\n${flattenStructure(analysis.structure)}`;
  }

  let appInfo = '';
  if (analysis.relatedApp) {
    appInfo = `\n关联应用: ${analysis.relatedApp.name}${analysis.relatedApp.publisher ? ` (${analysis.relatedApp.publisher})` : ''}`;
    if (analysis.relatedApp.uninstallString) {
      appInfo += '\n⚠️ 该应用有卸载程序，建议通过卸载程序删除';
    }
  }

  let aiSummary = '';
  if (analysis.aiSummary && !analysis.aiSummary.error) {
    const s = analysis.aiSummary;
    aiSummary = `
AI 分析结论:
- 应用类型: ${s.appType || '未知'}
- 应用名称: ${s.appName || '未知'}
- 作用: ${s.purpose || '未知'}
- 是否可删除整个文件夹: ${s.canDelete ? '是' : '否'}
- 风险等级: ${s.riskLevel}
- 删除影响: ${s.deletionImpact || '未知'}
- 建议: ${s.recommendation || '无'}`;
    if (s.importantFiles && s.importantFiles.length > 0) {
      aiSummary += `\n- 重要文件: ${s.importantFiles.join(', ')}`;
    }
    if (s.filesToKeep && s.filesToKeep.length > 0) {
      aiSummary += `\n- 建议保留: ${s.filesToKeep.join(', ')}`;
    }
    if (s.filesCanDelete && s.filesCanDelete.length > 0) {
      aiSummary += `\n- 可安全删除: ${s.filesCanDelete.join(', ')}`;
    }
  }

  return `你是专业的文件管理助手，帮助用户判断文件是否可以安全删除。

当前分析的文件夹信息:
- 路径: ${analysis.path}
- 文件夹名: ${analysis.folderName}
- 文件总数: ${analysis.totalFiles}
- 总大小: ${(analysis.totalSize / 1024 / 1024).toFixed(2)} MB
- 文件类型分布: ${Object.entries(analysis.fileTypes || {}).map(([t, c]) => `${t}:${c}`).join(', ')}${appInfo}${fileInfo}${aiSummary}

请根据以上信息回答用户的问题。回答时遵循以下规则：
1. 如果用户询问某个文件能否删除，结合分析结果给出明确建议（可以/谨慎/不可以）
2. 如果文件在"重要文件"或"建议保留"列表中，明确告知不能删除
3. 如果文件在"可安全删除"列表中，告知可以删除
4. 如果不确定，说明风险并建议谨慎操作或先备份
5. 回答要简洁，一般不超过80字，使用中文
6. 如果用户问的问题与当前分析的文件夹无关，礼貌提醒用户先分析相关文件夹`;
}

async function callChatAI(messages, timeout = 120000) {
  const provider = settings.aiProvider;
  const apiKey = settings.apiKeys?.[provider] || '';
  const model = settings.models?.[provider] || '';
  const customEndpoint = settings.customEndpoints?.[provider] || '';

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  const endpoints = {
    nvidia: 'https://integrate.api.nvidia.com/v1/chat/completions',
    openai: 'https://api.openai.com/v1/chat/completions',
    anthropic: 'https://api.anthropic.com/v1/messages',
    deepseek: 'https://api.deepseek.com/v1/chat/completions',
    gemini: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent',
    moonshot: 'https://api.moonshot.cn/v1/chat/completions',
    ollama: 'http://localhost:11434/api/chat'
  };

  let endpoint;
  if (provider === 'custom' && customEndpoint) {
    endpoint = customEndpoint;
  } else {
    endpoint = endpoints[provider];
  }

  if (!endpoint) {
    return { error: `未配置的 AI 服务商: ${provider}` };
  }

  const defaultModels = {
    nvidia: 'meta/llama-3.1-8b-instruct',
    openai: 'gpt-3.5-turbo',
    anthropic: 'claude-3-sonnet-20240229',
    deepseek: 'deepseek-chat',
    gemini: 'gemini-pro',
    moonshot: 'moonshot-v1-8k',
    ollama: 'llama2',
    custom: 'gpt-3.5-turbo'
  };

  try {
    if (provider === 'ollama') {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: model || defaultModels.ollama,
          messages: messages,
          stream: false
        }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      const data = await response.json();
      return { content: data.message?.content || data.response || '无法获取回复' };
    }

    if (provider === 'anthropic') {
      const systemMsg = messages.find(m => m.role === 'system');
      const otherMsgs = messages.filter(m => m.role !== 'system');
      
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: model || defaultModels.anthropic,
          max_tokens: 500,
          system: systemMsg?.content || '',
          messages: otherMsgs
        }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      const data = await response.json();
      if (data.error) {
        return { error: data.error.message || 'API 调用失败' };
      }
      return { content: data.content[0].text };
    }

    if (provider === 'gemini') {
      const response = await fetch(`${endpoint}?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: messages.filter(m => m.role !== 'system').map(m => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }]
          })),
          systemInstruction: messages.find(m => m.role === 'system')?.content
        }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      const data = await response.json();
      if (data.error) {
        return { error: data.error.message || 'API 调用失败' };
      }
      return { content: data.candidates[0].content.parts[0].text };
    }

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: model || defaultModels[provider] || defaultModels.custom,
        messages: messages,
        max_tokens: 500
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);
    const data = await response.json();
    if (data.error) {
      return { error: data.error.message || 'API 调用失败' };
    }

    return { content: data.choices[0].message.content };
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      return { error: 'AI 请求超时，请稍后重试' };
    }
    return { error: `AI 调用失败: ${err.message}` };
  }
}
