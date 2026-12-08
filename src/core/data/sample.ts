// Demo scripts, labeled as samples in the UI. Each one leans on a different kind of hard word.
export interface Sample { id: string; title: string; text: string }

export const SAMPLES: Sample[] = [
  {
    id: 'demo',
    title: 'Tech demo video',
    text: `Hi everyone, and welcome to this short demo.

Today I want to show you how we deploy our Kubernetes cluster behind Nginx, and how we cut our build time in half by moving the frontend to Vite.

First, a little history. Our data lived in PostgreSQL, with a Redis cache in front of it. That architecture worked, but the hierarchy of services got hard to develop and even harder to debug.

So we did a careful analysis. We decided to record every request, then replay the slowest ones against a new design.

The result? Our LLM inference latency dropped by forty percent, and our API is finally deterministic under load.

If you want to try it yourself, the code is on GitHub. Thanks for watching, and I'll see you in the next video.`,
  },
  {
    id: 'talk',
    title: 'Conference talk opening',
    text: `Good morning, and thank you for having me.

My name is Lin, and I'm an engineer on the infrastructure team. For the next twenty minutes I want to talk about one problem: how do you keep a retrieval system honest when the data changes every day?

Most teams start with a simple pipeline. You chunk the documents, compute an embedding for each chunk, and put everything in a vector database like Qdrant or Weaviate. It works in the demo. Then real users arrive, and the hallucination rate quietly goes up.

We learned that the hard part is not the model. It's evaluation. If you can't measure it, you can't improve it, so we built a small eval suite before we touched a single parameter.

Let me show you what we found.`,
  },
  {
    id: 'update',
    title: 'Weekly team update',
    text: `Quick update from the platform team this week.

We finished the authentication migration on Tuesday. The old service is deprecated, and we plan to remove it at the end of the month, so please update your clients before then.

Two things are still in progress. The schedule for the database upgrade depends on the Postgres team, and we're waiting on a security review of the new Azure setup.

One more thing: our on-call engineer this week is Priya. If you see anything strange in the Prometheus alerts, contact her first, then the rest of us.

That's it from me. Thanks, everyone.`,
  },
  {
    id: 'interview',
    title: 'Interview self-introduction',
    text: `Thanks for taking the time to talk with me today.

I'm a backend engineer with five years of experience, mostly in Python and Kotlin. At my current company I own the analytics pipeline, which processes about two billion events a day on Kafka.

The project I'm proudest of is a latency fix. Our dashboard was slow, and everyone assumed it was the database. I did a careful analysis and found the real cause was a cache that was never invalidated. The fix was small, but the impact was big: page loads went from six seconds to under one.

I'm interested in this role because your team is building the infrastructure I'd like to specialize in, and I'd love to contribute to it.`,
  },
];

export const SAMPLE_SCRIPT = SAMPLES[0].text;
