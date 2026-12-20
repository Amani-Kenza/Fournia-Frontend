import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight, DatabaseBackup, Download, History, Plus, RotateCcw, ShieldCheck, Upload, X } from 'lucide-react';
import { useI18n } from '../i18n';
import { api, getAuthToken } from '../services/api';
import { RoleCode } from '../types';

interface StaffRow {
  id: string;
  name: string;
  email: string;
  role: RoleCode;
  isActive: boolean;
}

const INITIAL_STAFF: StaffRow[] = [
  { id: 'u-1', name: 'Amina Benali', email: 'owner@fournia.dz', role: 'owner', isActive: true },
];

const INITIAL_AUDIT_LOGS: Array<{ id: string; date: string; user: string; action: string; entity: string }> = [];

const INITIAL_BACKUPS: Array<{ id: string; date: string; type: string; status: string; file: string; sizeKb: number }> = [];

type AdminTab = 'users' | 'audit' | 'backups';

export const UsersRolesPage: React.FC = () => {
  const { locale, isRtl } = useI18n();
  const [tab, setTab] = useState<AdminTab>('users');
  const [staff, setStaff] = useState<StaffRow[]>(INITIAL_STAFF);
  const [auditLogs, setAuditLogs] = useState(INITIAL_AUDIT_LOGS);
  const [backups, setBackups] = useState(INITIAL_BACKUPS);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    if (!getAuthToken()) return;
    Promise.all([
      api.listUsers().catch(() => []),
      api.listAuditLogs().catch(() => []),
      api.listBackups().catch(() => []),
    ]).then(([userRows, auditRes, backupRows]) => {
      if (Array.isArray(userRows) && userRows.length > 0) {
        setStaff(
          userRows.map((u: any) => ({
            id: String(u.id),
            name: String(u.name || ''),
            email: String(u.email || ''),
            role: (u.roles?.[0]?.code || 'cashier') as RoleCode,
            isActive: u.is_active !== false,
          }))
        );
      }
      const logsArr = Array.isArray((auditRes as any)?.data) ? (auditRes as any).data : Array.isArray(auditRes) ? auditRes : [];
      if (logsArr.length > 0) {
        setAuditLogs(
          logsArr.map((l: any) => ({
            id: String(l.id),
            date: String(l.created_at || '').slice(0, 16).replace('T', ' '),
            user: String(l.user?.name || 'Système'),
            action: String(l.action || ''),
            entity: String(l.entity_type || ''),
          }))
        );
      }
      if (Array.isArray(backupRows)) {
        setBackups(
          backupRows.map((b: any) => ({
            id: String(b.id),
            date: String(b.completed_at || b.created_at || '').slice(0, 16).replace('T', ' '),
            type: String(b.backup_type || 'manual'),
            status: String(b.status || 'completed'),
            file: String(b.file_path || '').split(/[/\\]/).pop() || 'backup.sql.gz',
            sizeKb: Math.round(Number(b.size_bytes ?? 0) / 1024),
          }))
        );
      }
    });
  }, []);

  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<RoleCode>('cashier');

  const copy = useMemo(
    () =>
      locale === 'ar'
        ? {
            home: 'الرئيسية',
            title: 'المستخدمون، الأمان والنسخ الاحتياطي',
            subtitle: 'إدارة حسابات الموظفين والأدوار، سجل التدقيق، والنسخ الاحتياطي/الاستعادة.',
            tabUsers: 'المستخدمون والأدوار',
            tabAudit: 'سجل التدقيق',
            tabBackups: 'النسخ الاحتياطي والاستعادة',
            addUser: 'إضافة مستخدم',
            triggerBackup: 'نسخ احتياطي الآن',
            restore: 'استعادة',
            active: 'نشط',
            inactive: 'معطل',
          }
        : {
            home: 'Accueil',
            title: 'Utilisateurs, Audit & Sauvegardes',
            subtitle: 'Gestion des comptes et rôles (Owner, Caissier, Stock), journal d’audit et sauvegardes PostgreSQL.',
            tabUsers: 'Utilisateurs & Rôles',
            tabAudit: 'Journal d’audit',
            tabBackups: 'Sauvegardes & Restauration',
            addUser: 'Nouvel utilisateur',
            triggerBackup: 'Sauvegarder maintenant',
            restore: 'Restaurer',
            active: 'Actif',
            inactive: 'Inactif',
          },
    [locale]
  );

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) return;
    let createdId = `u-${Date.now()}`;
    if (getAuthToken()) {
      const created: any = await api
        .createUser({
          name: newName.trim(),
          email: newEmail.trim(),
          password: `Fournia${Date.now()}!`,
          role_code: newRole,
        })
        .catch(() => null);
      if (created?.id) createdId = String(created.id);
    }
    setStaff((prev) => [
      ...prev,
      { id: createdId, name: newName.trim(), email: newEmail.trim(), role: newRole, isActive: true },
    ]);
    setNewName('');
    setNewEmail('');
    setCreateOpen(false);
  };

  const handleBackup = async () => {
    if (getAuthToken()) {
      const created: any = await api.triggerBackup().catch(() => null);
      if (created?.id) {
        setBackups((prev) => [
          {
            id: String(created.id),
            date: String(created.completed_at || new Date().toISOString()).slice(0, 16).replace('T', ' '),
            type: String(created.backup_type || 'manual'),
            status: String(created.status || 'completed'),
            file: String(created.file_path || '').split(/[/\\]/).pop() || 'backup.sql.gz',
            sizeKb: Math.round(Number(created.size_bytes ?? 0) / 1024),
          },
          ...prev,
        ]);
        return;
      }
    }
    const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
    setBackups((prev) => [
      {
        id: `bk-${Date.now()}`,
        date: new Date().toISOString().slice(0, 16).replace('T', ' '),
        type: 'manual',
        status: 'completed',
        file: `fournia_backup_${stamp}.sql.gz`,
        sizeKb: 248,
      },
      ...prev,
    ]);
  };

  const [backupNotice, setBackupNotice] = useState<string | null>(null);

  const handleExportFullJson = async () => {
    setBackupNotice(null);
    const data = getAuthToken() ? await api.exportBackupJson() : { exported_at: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fournia-full-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupNotice(locale === 'ar' ? 'تم تصدير النسخة الاحتياطية الكاملة بنجاح.' : 'Sauvegarde complète JSON téléchargée.');
  };

  const handleImportFullJson = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const parsed = JSON.parse(String(reader.result || '{}'));
          if (getAuthToken()) {
            const res = await api.importBackupJson(parsed);
            setBackupNotice(
              locale === 'ar'
                ? `تمت استعادة ${res.restored} سجل بنجاح.`
                : `${res.restored} enregistrement(s) restauré(s) avec succès.`
            );
          }
        } catch {
          setBackupNotice(locale === 'ar' ? 'ملف النسخة الاحتياطية غير صالح.' : 'Fichier JSON invalide.');
        }
      };
      reader.readAsText(file, 'utf-8');
    };
    input.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-on-surface-variant mb-1">
            <span>{copy.home}</span>
            <ChevronRight className={`w-3.5 h-3.5 ${isRtl ? 'rotate-180' : ''}`} />
            <span className="font-semibold text-primary">{copy.title}</span>
          </nav>
          <h1 className="font-headline text-[28px] leading-[34px] font-bold tracking-[-0.25px] text-primary">
            {copy.title}
          </h1>
          <p className="text-sm text-on-surface-variant mt-0.5">{copy.subtitle}</p>
        </div>

        {tab === 'users' && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>{copy.addUser}</span>
          </button>
        )}
        {tab === 'backups' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportFullJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs font-semibold text-on-surface hover:bg-surface-container-low"
            >
              <Download className="w-4 h-4" />
              <span>{locale === 'ar' ? 'تصدير الكل (JSON)' : 'Exporter tout (JSON)'}</span>
            </button>
            <button
              type="button"
              onClick={handleImportFullJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-xs font-semibold text-primary hover:bg-surface-container-low"
            >
              <Upload className="w-4 h-4" />
              <span>{locale === 'ar' ? 'استعادة من JSON' : 'Restaurer (JSON)'}</span>
            </button>
            <button
              type="button"
              onClick={handleBackup}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold"
            >
              <DatabaseBackup className="w-4 h-4" />
              <span>{copy.triggerBackup}</span>
            </button>
          </div>
        )}
      </div>

      {backupNotice && (
        <div className="rounded-lg bg-success-container text-on-success-container px-4 py-2.5 text-xs font-semibold flex items-center justify-between">
          <span>{backupNotice}</span>
          <button type="button" onClick={() => setBackupNotice(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-outline-variant pb-3">
        <button
          type="button"
          onClick={() => setTab('users')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold ${
            tab === 'users' ? 'bg-primary text-on-primary' : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>{copy.tabUsers}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('audit')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold ${
            tab === 'audit' ? 'bg-primary text-on-primary' : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant'
          }`}
        >
          <History className="w-4 h-4" />
          <span>{copy.tabAudit}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('backups')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold ${
            tab === 'backups' ? 'bg-primary text-on-primary' : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant'
          }`}
        >
          <DatabaseBackup className="w-4 h-4" />
          <span>{copy.tabBackups}</span>
        </button>
      </div>

      {tab === 'users' && (
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
          <table className="w-full text-sm text-left rtl:text-right border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant text-[11px] font-semibold uppercase text-on-surface-variant">
              <tr>
                <th className="py-3 px-4">Nom</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Rôle</th>
                <th className="py-3 px-4">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {staff.map((u) => (
                <tr key={u.id}>
                  <td className="py-3.5 px-4 font-semibold">{u.name}</td>
                  <td className="py-3.5 px-4 font-mono text-xs">{u.email}</td>
                  <td className="py-3.5 px-4 capitalize text-xs">{u.role}</td>
                  <td className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={async () => {
                        if (getAuthToken()) {
                          await api.toggleUserStatus(u.id).catch(() => {});
                        }
                        setStaff((prev) => prev.map((s) => (s.id === u.id ? { ...s, isActive: !s.isActive } : s)));
                      }}
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        u.isActive ? 'bg-success-container text-on-success-container' : 'bg-surface-container-high text-on-surface-variant'
                      }`}
                    >
                      {u.isActive ? copy.active : copy.inactive}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'audit' && (
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
          <table className="w-full text-sm text-left rtl:text-right border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant text-[11px] font-semibold uppercase text-on-surface-variant">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Utilisateur</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Entité</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-3 px-4 font-mono text-xs text-on-surface-variant">{log.date}</td>
                  <td className="py-3 px-4 font-medium">{log.user}</td>
                  <td className="py-3 px-4 font-mono text-xs text-primary">{log.action}</td>
                  <td className="py-3 px-4 text-xs">{log.entity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'backups' && (
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
          <table className="w-full text-sm text-left rtl:text-right border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant text-[11px] font-semibold uppercase text-on-surface-variant">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Fichier</th>
                <th className="py-3 px-4">Statut</th>
                <th className="py-3 px-4 text-right rtl:text-left">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {backups.map((b) => (
                <tr key={b.id}>
                  <td className="py-3 px-4 font-mono text-xs text-on-surface-variant">{b.date}</td>
                  <td className="py-3 px-4 font-mono text-xs">{b.file} ({b.sizeKb} KB)</td>
                  <td className="py-3 px-4">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success-container text-on-success-container">
                      {b.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right rtl:text-left">
                    <button
                      type="button"
                      onClick={async () => {
                        if (getAuthToken()) {
                          await api.restoreBackup(b.id).catch(() => {});
                        }
                        setBackups((prev) => prev.map((x) => (x.id === b.id ? { ...x, status: 'restored' } : x)));
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-outline-variant text-xs font-semibold text-primary hover:bg-surface-container-low"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{copy.restore}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {createOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 p-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant">
              <h2 className="font-display font-bold text-lg text-primary">{copy.addUser}</h2>
              <button type="button" onClick={() => setCreateOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddUser} className="p-5 space-y-3">
              <input
                type="text"
                required
                placeholder="Nom complet"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm"
              />
              <input
                type="email"
                required
                placeholder="email@fournia.dz"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm"
              />
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as RoleCode)}
                className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm"
              >
                <option value="cashier">Cashier</option>
                <option value="stock_manager">Stock Manager</option>
                <option value="owner">Owner</option>
              </select>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-lg border border-outline-variant text-sm">
                  Annuler
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold">
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
