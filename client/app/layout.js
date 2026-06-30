import './globals.css';
import { auth, signOut } from '@/auth';

export const metadata = {
  title: 'Work Tracker Admin',
  description: 'Monitor employee activity in real-time.',
};

export default async function RootLayout({ children }) {
  const session = await auth();

  return (
    <html lang="en">
      <body>
        {session && (
          <nav style={{ borderBottom: '1px solid var(--border)', padding: '1rem 2rem', background: 'var(--bg-card)' }}>
            <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h1 style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--accent-primary)' }}>WorkTracker</h1>
              <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                <a href="/dashboard" style={{ color: 'inherit', textDecoration: 'none' }}>Dashboard</a>
                <a href="/dashboard/employees/new" style={{ color: 'inherit', textDecoration: 'none' }}>New Employee</a>
                <span style={{ color: 'var(--text-primary)', fontWeight: '500' }}>{session.user?.name || 'Admin'}</span>
                <form action={async () => {
                  'use server';
                  await signOut({ redirectTo: '/' });
                }}>
                  <button type="submit" style={{ 
                    background: 'none', 
                    border: 'none', 
                    color: '#f87171', 
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                    padding: 0,
                    fontWeight: '500'
                  }}>
                    Sign Out
                  </button>
                </form>
              </div>
            </div>
          </nav>
        )}
        {children}
      </body>
    </html>
  );
}
