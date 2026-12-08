// Names people say often, where no source we could find states the pronunciation.
// Under the sourcing rule they get no stress mark instead of a guess.
// See the term source table in the product notes; move a name to terms.ts once a source is found.
export const UNVERIFIED = new Set(
  [
    'Supabase', 'Vercel', 'Ollama', 'Tencent', 'ByteDance', 'Qwen', 'Mistral', 'Ansible', 'Terraform', 'Gradle', 'TypeScript',
    'GitLab', 'Kibana', 'Heroku', 'QEMU', 'Xcode', 'Figma', 'Canva', 'OAuth', 'WebAssembly', 'Kaggle', 'Cerebras', 'OpenAI',
    'ChatGPT', 'DeepSeek', 'PyTorch', 'TensorFlow', 'Matplotlib', 'Keras', 'LangChain', 'Pydantic', 'CUDA', 'LoRA', 'DALL-E',
    'Midjourney', 'Groq', 'Sora', 'Intel', 'Microsoft', 'Grafana', 'iOS', 'Node.js', 'Next.js', 'MongoDB', 'GraphQL', 'npm', 'k8s',
    'Hugging Face', 'HuggingFace',
  ].map((w) => w.toLowerCase()),
);
