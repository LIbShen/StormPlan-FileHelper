const i18nData = {
  'zh-CN': {
    nav: {
      main: '文件管理',
      uninstall: '应用卸载',
      settings: '设置'
    },
    dashboard: {
      title: '仪表盘',
      subtitle: '概览您的文件管理状态',
      scannedFiles: '已扫描文件',
      safeFiles: '安全文件',
      warningFiles: '需注意',
      deletedFiles: '已删除',
      quickActions: '快速操作',
      scanFolder: '扫描文件夹',
      analyzeFiles: 'AI 分析',
      manageApps: '管理应用',
      recentActivity: '最近活动',
      noActivity: '暂无活动记录'
    },
    files: {
      title: '文件浏览',
      selectPath: '选择路径:',
      browse: '浏览',
      searchPlaceholder: '搜索文件...',
      scan: '扫描',
      analyzeFolder: '深度分析',
      selectFolderFirst: '请先选择文件夹',
      emptyState: '选择文件夹并扫描',
      deleteSelected: '删除',
      deleteConfirmTitle: '确认删除',
      deleteConfirmMsg: '确定删除选中的 {count} 个文件？',
      deleteSuccess: '已删除 {count} 个文件'
    },
    analysis: {
      title: 'AI 分析',
      emptyHint: '选择文件夹后点击"深度分析"',
      analyzing: '分析中...',
      analyzingFolder: '深度分析中...',
      appName: '所属应用',
      appType: '应用类型',
      purpose: '作用描述',
      canDelete: '可删除',
      canDeleteFolder: '可删除整个文件夹',
      riskLevel: '风险',
      recommendation: '建议',
      yes: '是',
      no: '否',
      low: '低',
      medium: '中',
      high: '高',
      relatedApp: '关联应用',
      installedApp: '已安装应用',
      fileType: '文件类型',
      dependencies: '依赖关系',
      deletionImpact: '删除影响',
      folderStats: '统计',
      totalFiles: '文件数',
      totalSize: '总大小',
      folderStructure: '目录结构',
      aiAnalysis: 'AI 分析',
      importantFiles: '重要文件',
      filesToKeep: '建议保留',
      filesCanDelete: '可安全删除'
    },
    chat: {
      title: 'AI 对话',
      emptyHint: '先进行深度分析，然后可以向我提问',
      placeholder: '输入问题，如：这个文件能删除吗？',
      send: '发送'
    },
    downloads: {
      title: '下载助手',
      subtitle: '监控新下载并自动整理',
      enableWatch: '启用下载监控',
      watchHelp: '启用后将自动监控指定文件夹中的新文件',
      watchPath: '监控路径:',
      select: '选择',
      newFiles: '新下载的文件',
      emptyState: '暂无新下载的文件',
      organize: '整理',
      newFileDetected: '检测到新文件'
    },
    uninstall: {
      title: '应用卸载',
      appList: '应用列表',
      appDetail: '应用详情',
      selectApp: '从左侧选择一个应用查看详情',
      loadingDetail: '加载详情...',
      searchPlaceholder: '搜索应用...',
      loading: '正在加载已安装应用...',
      emptyState: '未找到已安装应用',
      totalApps: '共',
      apps: '个应用',
      uninstall: '卸载应用',
      version: '版本',
      publisher: '发布者',
      location: '安装位置',
      size: '占用空间',
      files: '文件结构',
      registry: '注册表项',
      appData: '用户数据',
      installDate: '安装日期',
      deepAnalyze: '深度分析',
      moreFiles: '更多文件',
      confirmTitle: '确认卸载',
      confirmMsg: '确定要卸载',
      confirmNote: '将使用系统卸载程序进行卸载。',
      starting: '正在启动卸载程序...',
      noLocation: '未找到安装位置',
      noUninstaller: '未找到卸载程序'
    },
    settings: {
      title: '设置',
      aiService: 'AI 服务',
      aiSettings: 'AI 设置',
      uiSettings: '界面设置',
      currentConfig: '当前配置',
      selectProvider: '选择服务商',
      apiConfig: 'API 配置',
      aiProvider: '服务商',
      customEndpoint: '自定义端点',
      apiKey: 'API Key',
      modelName: '模型名称',
      suggestedModels: '推荐模型',
      testConnection: '测试',
      testSuccess: '连接成功',
      testFailed: '连接失败',
      language: '语言',
      theme: '主题',
      lightTheme: '亮色',
      darkTheme: '暗色',
      save: '保存配置',
      saveSuccess: '设置已保存',
      about: '关于',
      appDesc: '智能文件管理助手，帮助您安全地管理电脑文件',
      author: '作者',
      license: '许可'
    },
    common: {
      confirm: '确认',
      cancel: '取消',
      close: '关闭'
    }
  },
  'en-US': {
    nav: {
      main: 'File Manager',
      uninstall: 'Uninstaller',
      settings: 'Settings'
    },
    dashboard: {
      scannedFiles: 'Scanned',
      safeFiles: 'Safe',
      warningFiles: 'Warning',
      deletedFiles: 'Deleted'
    },
    files: {
      title: 'File Browser',
      browse: 'Browse',
      scan: 'Scan',
      analyzeFolder: 'Deep Analyze',
      selectFolderFirst: 'Select a folder first',
      emptyState: 'Select folder and scan',
      deleteSelected: 'Delete',
      deleteConfirmTitle: 'Confirm Delete',
      deleteConfirmMsg: 'Delete {count} selected files?',
      deleteSuccess: 'Deleted {count} files'
    },
    analysis: {
      title: 'AI Analysis',
      emptyHint: 'Select folder and click Deep Analyze',
      analyzing: 'Analyzing...',
      analyzingFolder: 'Deep analyzing...',
      appName: 'Application',
      appType: 'App Type',
      purpose: 'Purpose',
      canDelete: 'Can Delete',
      canDeleteFolder: 'Can Delete Folder',
      riskLevel: 'Risk',
      recommendation: 'Recommendation',
      yes: 'Yes',
      no: 'No',
      low: 'Low',
      medium: 'Medium',
      high: 'High',
      relatedApp: 'Related App',
      installedApp: 'Installed App',
      dependencies: 'Dependencies',
      deletionImpact: 'Deletion Impact',
      folderStats: 'Statistics',
      totalFiles: 'Files',
      totalSize: 'Size',
      folderStructure: 'Structure',
      aiAnalysis: 'AI Analysis',
      importantFiles: 'Important Files',
      filesToKeep: 'Keep',
      filesCanDelete: 'Can Delete'
    },
    chat: {
      title: 'AI Chat',
      emptyHint: 'Run Deep Analysis first, then ask questions',
      placeholder: 'Ask: Can this file be deleted?',
      send: 'Send'
    },
    uninstall: {
      title: 'App Uninstaller',
      appList: 'App List',
      appDetail: 'App Details',
      selectApp: 'Select an app from the left to view details',
      loadingDetail: 'Loading details...',
      loading: 'Loading...',
      emptyState: 'No apps found',
      totalApps: 'Total',
      apps: 'apps',
      uninstall: 'Uninstall',
      version: 'Version',
      publisher: 'Publisher',
      location: 'Location',
      size: 'Size',
      files: 'File Structure',
      registry: 'Registry Items',
      appData: 'User Data',
      installDate: 'Install Date',
      deepAnalyze: 'Deep Analyze',
      moreFiles: 'more files',
      confirmTitle: 'Confirm Uninstall',
      confirmMsg: 'Are you sure you want to uninstall',
      confirmNote: 'System uninstaller will be used.',
      starting: 'Starting uninstaller...',
      noLocation: 'Install location not found',
      noUninstaller: 'Uninstaller not found'
    },
    settings: {
      title: 'Settings',
      aiService: 'AI Service',
      aiSettings: 'AI Settings',
      uiSettings: 'UI Settings',
      currentConfig: 'Current Config',
      selectProvider: 'Select Provider',
      apiConfig: 'API Configuration',
      aiProvider: 'Provider',
      customEndpoint: 'Custom Endpoint',
      apiKey: 'API Key',
      modelName: 'Model Name',
      suggestedModels: 'Suggested Models',
      testConnection: 'Test',
      testSuccess: 'Connected',
      testFailed: 'Failed',
      language: 'Language',
      theme: 'Theme',
      lightTheme: 'Light',
      darkTheme: 'Dark',
      save: 'Save',
      saveSuccess: 'Saved',
      about: 'About',
      appDesc: 'Smart file manager to help you manage files safely',
      author: 'Author',
      license: 'License'
    },
    common: {
      confirm: 'Confirm',
      cancel: 'Cancel',
      close: 'Close'
    }
  }
};

class I18n {
  constructor() {
    this.currentLanguage = 'zh-CN';
    this.data = i18nData;
  }

  setLanguage(lang) {
    if (this.data[lang]) {
      this.currentLanguage = lang;
      this.updatePageText();
      return true;
    }
    return false;
  }

  t(key, params = {}) {
    const keys = key.split('.');
    let value = this.data[this.currentLanguage];
    
    for (const k of keys) {
      if (value && value[k]) {
        value = value[k];
      } else {
        return key;
      }
    }
    
    if (typeof value === 'string') {
      Object.keys(params).forEach(param => {
        value = value.replace(`{${param}}`, params[param]);
      });
    }
    
    return value;
  }

  updatePageText() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      el.textContent = this.t(key);
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.getAttribute('data-i18n-placeholder');
      el.placeholder = this.t(key);
    });
  }
}

const i18n = new I18n();
