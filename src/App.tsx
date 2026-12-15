import React, { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nProvider } from './i18n';
import { AppShell } from './components/AppShell';
import { LoginPage } from './pages/LoginPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { SessionExpiredPage } from './pages/SessionExpiredPage';
import { UnauthorizedAccessPage } from './pages/UnauthorizedAccessPage';
import { DashboardPage } from './pages/DashboardPage';
import { PosPage } from './pages/PosPage';
import { SalesPage } from './pages/SalesPage';
import { ProductsPage } from './pages/ProductsPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { InventoryPage } from './pages/InventoryPage';
import { StockMovementsPage } from './pages/StockMovementsPage';
import { PurchasesPage } from './pages/PurchasesPage';
import { SuppliersPage } from './pages/SuppliersPage';
import { CustomersPage } from './pages/CustomersPage';
// import { PaymentsPage } from './pages/PaymentsPage'; // Hidden for now
import { ExpensesPage } from './pages/ExpensesPage';
import { CashRegisterPage } from './pages/CashRegisterPage';
import { ReportsPage } from './pages/ReportsPage';
import { UsersRolesPage } from './pages/UsersRolesPage';
import { SettingsPage } from './pages/SettingsPage';
import { api, getAuthToken, setAuthToken } from './services/api';
import { NavSection, User } from './types';

type AuthView = 'login' | 'forgot-password' | 'reset-password' | 'session-expired' | 'unauthorized';

const queryClient = new QueryClient();

export const AppContent: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [authView, setAuthView] = useState<AuthView>('login');
  const [checkingSession, setCheckingSession] = useState<boolean>(!!getAuthToken());
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');

  useEffect(() => {
    if (!getAuthToken()) return;
    api
      .me()
      .then(setUser)
      .catch(() => {
        setAuthToken(null);
        setAuthView('session-expired');
      })
      .finally(() => setCheckingSession(false));
  }, []);

  if (checkingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface text-sm text-on-surface-variant">
        Chargement...
      </div>
    );
  }

  if (!user) {
    if (authView === 'forgot-password') {
      return (
        <ForgotPasswordPage
          onBackToLogin={() => setAuthView('login')}
          onSimulateResetLink={() => setAuthView('reset-password')}
        />
      );
    }

    if (authView === 'reset-password') {
      return <ResetPasswordPage onBackToLogin={() => setAuthView('login')} />;
    }

    if (authView === 'session-expired') {
      return (
        <SessionExpiredPage
          onSignInAgain={() => setAuthView('login')}
          onResetPassword={() => setAuthView('forgot-password')}
        />
      );
    }

    if (authView === 'unauthorized') {
      return (
        <UnauthorizedAccessPage
          onSwitchAccount={() => setAuthView('login')}
        />
      );
    }

    return (
      <LoginPage
        onSuccess={(loggedInUser) => {
          setUser(loggedInUser);
          setAuthView('login');
        }}
        onForgotPassword={() => setAuthView('forgot-password')}
      />
    );
  }

  return (
    <AppShell
      user={user}
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      onLogout={async () => {
        await api.logout();
        setUser(null);
        setAuthView('login');
      }}
    >
      {activeSection === 'dashboard' && <DashboardPage onNavigate={setActiveSection} />}
      {activeSection === 'pos' && <PosPage />}
      {activeSection === 'sales' && <SalesPage />}
      {activeSection === 'products' && <ProductsPage />}
      {activeSection === 'categories' && <CategoriesPage />}
      {activeSection === 'inventory' && <InventoryPage />}
      {activeSection === 'stock-movements' && <StockMovementsPage />}
      {activeSection === 'purchases' && <PurchasesPage />}
      {activeSection === 'suppliers' && <SuppliersPage />}
      {activeSection === 'customers' && <CustomersPage />}
      {/* {activeSection === 'payments' && <PaymentsPage />} */}
      {activeSection === 'expenses' && <ExpensesPage />}
      {activeSection === 'cash-register' && <CashRegisterPage />}
      {activeSection === 'reports' && <ReportsPage />}
      {activeSection === 'users-roles' && <UsersRolesPage />}
      {activeSection === 'settings' && <SettingsPage />}
    </AppShell>
  );
};

export const App: React.FC = () => (
  <QueryClientProvider client={queryClient}>
    <I18nProvider>
      <AppContent />
    </I18nProvider>
  </QueryClientProvider>
);

export default App;
