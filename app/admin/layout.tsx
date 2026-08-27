import { redirect } from 'next/navigation';
import { getAuthContext } from '@/lib/auth';
import Link from 'next/link';

export const metadata = {
  title: 'Admin Dashboard — AI Research Agent',
};

const NAV_ITEMS = [
  { href: '/admin', label: 'Overview', icon: '📊' },
  { href: '/admin/traces', label: 'Traces', icon: '🔍' },
  { href: '/admin/evaluations', label: 'Evaluations', icon: '📝' },
  { href: '/admin/experiments', label: 'Experiments', icon: '🧪' },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getAuthContext();

  if (!ctx.isAuthenticated || !ctx.isAdmin) {
    redirect('/login');
  }

  return (
    <div className="flex h-dvh bg-background">
      {/* Sidebar */}
      <aside className="w-56 shrink-0 border-r border-border bg-card flex flex-col">
        <div className="p-4 border-b border-border">
          <Link href="/admin" className="text-lg font-semibold text-foreground">
            Admin
          </Link>
          <p className="text-xs text-muted-foreground mt-0.5">Research Agent</p>
        </div>
        <nav className="flex-1 p-2 space-y-1">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-2 px-3 py-2 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-border">
          <Link
            href="/chat"
            className="flex items-center gap-2 px-3 py-2 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
          >
            <span>💬</span>
            <span>Back to Chat</span>
          </Link>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto p-6">
        {children}
      </main>
    </div>
  );
}
