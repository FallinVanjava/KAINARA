import { Suspense } from 'react';
import { requireAdmin } from '@/lib/auth/admin';
import { AdminSidebar } from '@/components/admin/admin-sidebar';
import { AdminTopbar } from '@/components/admin/admin-topbar';

async function AdminPanelContent({ children }: { children: React.ReactNode }) {
  const { profile } = await requireAdmin();

  return (
    <div className="flex h-dvh overflow-hidden bg-[#FFF8F0] text-foreground dark:bg-[#1B0E0E]">
      {/* Sidebar tetap di tempat; halaman menu yang panjang dapat di-scroll sendiri. */}
      <div className="fixed inset-y-0 left-0 z-20 hidden md:flex">
        <AdminSidebar />
      </div>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden md:ml-[260px]">
        <AdminTopbar profile={profile} />
        <main className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FFF8F0] dark:bg-[#1B0E0E]">
          <div className="text-xs font-medium text-muted-foreground animate-pulse">
            Memuat panel admin...
          </div>
        </div>
      }
    >
      <AdminPanelContent>{children}</AdminPanelContent>
    </Suspense>
  );
}
