class AIService {
  constructor() {
    this.provider = 'nvidia';
    this.apiKey = '';
    this.customEndpoint = '';
  }

  setConfig(provider, apiKey, customEndpoint = '') {
    this.provider = provider;
    this.apiKey = apiKey;
    this.customEndpoint = customEndpoint;
  }

  async analyzeFile(fileInfo) {
    const prompt = this.buildPrompt(fileInfo);
    return await this.callAPI(prompt);
  }

  buildPrompt(fileInfo) {
    return `请分析以下文件信息并返回JSON格式的分析结果：
文件名: ${fileInfo.name}
路径: ${fileInfo.path}
大小: ${fileInfo.size} bytes
扩展名: ${fileInfo.extension || '无'}
修改时间: ${fileInfo.modified || '未知'}

请返回以下JSON格式（只返回JSON，不要其他内容）：
{
  "appName": "该文件所属的应用程序名称，如果不确定请填写"未知"",
  "purpose": "该文件的作用描述（50字以内）",
  "canDelete": true或false,
  "riskLevel": "low"或"medium"或"high",
  "recommendation": "具体建议（100字以内）"
}`;
  }

  async callAPI(prompt) {
    if (!this.apiKey && this.provider !== 'ollama') {
      return { error: i18n.t('analysis.noApiKey') };
    }

    try {
      const endpoints = {
        nvidia: 'https://integrate.api.nvidia.com/v1/chat/completions',
        openai: 'https://api.openai.com/v1/chat/completions',
        anthropic: 'https://api.anthropic.com/v1/messages',
        deepseek: 'https://api.deepseek.com/v1/chat/completions',
        gemini: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent',
        moonshot: 'https://api.moonshot.cn/v1/chat/completions',
        ollama: 'http://localhost:11434/api/generate',
        custom: this.customEndpoint
      };

      const endpoint = endpoints[this.provider] || endpoints.custom;
      
      if (this.provider === 'ollama') {
        return await this.callOllama(endpoint, prompt);
      }
      
      if (this.provider === 'anthropic') {
        return await this.callAnthropic(endpoint, prompt);
      }
      
      if (this.provider === 'gemini') {
        return await this.callGemini(endpoint, prompt);
      }
      
      return await this.callOpenAICompatible(endpoint, prompt);
    } catch (err) {
      return { error: `AI 调用失败: ${err.message}` };
    }
  }

  async callOpenAICompatible(endpoint, prompt) {
    const models = {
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
        'Authorization': `Bearer ${this.apiKey}`
      },
      body: JSON.stringify({
        model: models[this.provider] || models.custom,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 500
      })
    });

    const data = await response.json();
    
    if (data.error) {
      return { error: data.error.message || 'API 调用失败' };
    }

    return this.parseResponse(data.choices[0].message.content);
  }

  async callAnthropic(endpoint, prompt) {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-sonnet-20240229',
        max_tokens: 500,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    const data = await response.json();
    
    if (data.error) {
      return { error: data.error.message || 'API 调用失败' };
    }

    return this.parseResponse(data.content[0].text);
  }

  async callGemini(endpoint, prompt) {
    const response = await fetch(`${endpoint}?key=${this.apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    });

    const data = await response.json();
    
    if (data.error) {
      return { error: data.error.message || 'API 调用失败' };
    }

    return this.parseResponse(data.candidates[0].content.parts[0].text);
  }

  async callOllama(endpoint, prompt) {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        model: 'llama2', 
        prompt: prompt,
        stream: false
      })
    });

    const data = await response.json();
    return this.parseResponse(data.response);
  }

  parseResponse(response) {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return { error: '无法解析 AI 响应', raw: response };
    } catch (e) {
      return { error: '响应格式错误', raw: response };
    }
  }
}

window.aiService = new AIService();
