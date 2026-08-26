export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <div className="max-w-2xl text-center space-y-6">
        <h1 className="text-4xl font-bold tracking-tight">
          <span className="text-primary">AI Research Agent</span>
        </h1>
        <p className="text-lg text-muted-foreground">
          An intelligent research assistant for AI, machine learning, and
          technology topics. Powered by web search, a curated knowledge base,
          and tool-calling capabilities.
        </p>
        <div className="pt-4">
          <a
            href="/chat"
            className="inline-flex items-center px-6 py-3 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity"
          >
            Start Researching
          </a>
        </div>
      </div>
    </main>
  );
}
