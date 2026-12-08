// Names people say often, where no source we could find states the pronunciation.
// Under the sourcing rule they get no stress mark instead of a guess.
// Move a name to terms.ts once a source is found. Last reviewed 2026-12-08: Microsoft, Intel,
// TypeScript, ChatGPT, npm, CUDA, Qwen, Mistral and iOS moved out with sources.
export const UNVERIFIED = new Set(
  [
    'Supabase', 'Vercel', 'Ollama', 'Tencent', 'ByteDance', 'Ansible', 'Terraform', 'Gradle', 'GitLab', 'Kibana',
    'Heroku', 'QEMU', 'Xcode', 'Figma', 'Canva', 'OAuth', 'WebAssembly', 'Kaggle', 'Cerebras', 'OpenAI', 'DeepSeek',
    'PyTorch', 'TensorFlow', 'Matplotlib', 'Keras', 'LangChain', 'Pydantic', 'LoRA', 'DALL-E', 'Midjourney', 'Groq',
    'Sora', 'Grafana', 'Node.js', 'Next.js', 'MongoDB', 'GraphQL', 'k8s', 'Hugging Face', 'HuggingFace',
  ].map((w) => w.toLowerCase()),
);
