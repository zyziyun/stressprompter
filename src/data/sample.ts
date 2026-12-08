// Demo content, labeled as a sample in the UI.
export const SAMPLE_SCRIPT = `Hi everyone, and welcome to this short demo.

Today I want to show you how we deploy our Kubernetes cluster behind Nginx, and how we cut our build time in half by moving the frontend to Vite.

First, a little history. Our data lived in PostgreSQL, with a Redis cache in front of it. That architecture worked, but the hierarchy of services got hard to develop and even harder to debug.

So we did a careful analysis. We decided to record every request, then replay the slowest ones against a new design.

The result? Our LLM inference latency dropped by forty percent, and our API is finally deterministic under load.

If you want to try it yourself, the code is on GitHub. Thanks for watching, and I'll see you in the next video.`;
