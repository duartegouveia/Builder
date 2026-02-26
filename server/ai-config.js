const AI_CONFIG = {
  defaultModel: 'gpt-4.1-mini',

  providers: {
    openai: {
      envKeyApiKey: 'AI_INTEGRATIONS_OPENAI_API_KEY',
      envKeyBaseUrl: 'AI_INTEGRATIONS_OPENAI_BASE_URL',
      models: [
        { id: 'gpt-4.1-mini', name: 'GPT-4.1 Mini', company: 'OpenAI' },
        { id: 'gpt-4.1-nano', name: 'GPT-4.1 Nano', company: 'OpenAI' },
        { id: 'gpt-4.1', name: 'GPT-4.1', company: 'OpenAI' },
        { id: 'o3-mini', name: 'o3-mini', company: 'OpenAI' },
        { id: 'o4-mini', name: 'o4-mini', company: 'OpenAI' },
      ]
    },
    openrouter: {
      envKeyApiKey: 'AI_INTEGRATIONS_OPENROUTER_API_KEY',
      envKeyBaseUrl: 'AI_INTEGRATIONS_OPENROUTER_BASE_URL',
      models: [
        { id: 'anthropic/claude-sonnet-4', name: 'Claude Sonnet 4', company: 'Anthropic' },
        { id: 'anthropic/claude-3.5-haiku', name: 'Claude 3.5 Haiku', company: 'Anthropic' },
        { id: 'google/gemini-2.5-flash', name: 'Gemini 2.5 Flash', company: 'Google' },
        { id: 'google/gemini-2.5-pro', name: 'Gemini 2.5 Pro', company: 'Google' },
        { id: 'meta-llama/llama-4-maverick', name: 'Llama 4 Maverick', company: 'Meta' },
        { id: 'meta-llama/llama-3.3-70b-instruct', name: 'Llama 3.3 70B', company: 'Meta' },
        { id: 'deepseek/deepseek-chat-v3-0324', name: 'DeepSeek V3', company: 'DeepSeek' },
        { id: 'deepseek/deepseek-r1', name: 'DeepSeek R1', company: 'DeepSeek' },
        { id: 'mistralai/mistral-medium-3', name: 'Mistral Medium 3', company: 'Mistral' },
        { id: 'mistralai/mistral-small-3.1-24b-instruct', name: 'Mistral Small 3.1', company: 'Mistral' },
        { id: 'qwen/qwen3-235b-a22b', name: 'Qwen3 235B', company: 'Qwen' },
        { id: 'x-ai/grok-3-mini', name: 'Grok 3 Mini', company: 'xAI' },
      ]
    }
  },

  reasoningModelPrefixes: ['o3', 'o4'],
  reasoningModelSubstrings: ['deepseek-r1'],

  modelCacheTTL: 3600000,
};

export { AI_CONFIG };
