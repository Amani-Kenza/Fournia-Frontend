import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Lock, Unlock } from 'lucide-react';
import { formatDzd, useI18n } from '../i18n';
import { api, getAuthToken } from '../services/api';
import { CashSessionRecord } from '../types';

const INITIAL_SESSION: CashSessionRecord = {
  id: 'cs-1',
  status: 'closed',
  openingFloatDzd: 0,
  expectedCashDzd: 0,
  openedAt: '-',
  movements: [],
};

export const CashRegisterPage: React.FC = () => {
  const { locale, isRtl } = useI18n();
  const [session, setSession] = useState<CashSessionRecord>(INITIAL_SESSION);
  const [openingFloat, setOpeningFloat] = useState<number>(0);
  const [direction, setDirection] = useState<'inflow' | 'outflow'>('inflow');
  const [moveAmount, setMoveAmount] = useState<number>(0);
  const [moveReason, setMoveReason] = useState('');
  const [countedCash, setCountedCash] = useState<number>(0);

  useEffect(() => {
    if (!getAuthToken()) return;
    api
      .listCashSessions()
      .then((rows: any[]) => {
        if (!Array.isArray(rows) || rows.length === 0) return;
        const latest = rows[0];
        const expected = Number(latest.expected_cash_dzd ?? 0);
        setSession({
          id: String(latest.id),
          status: latest.status === 'open' ? 'open' : 'closed',
          openingFloatDzd: Number(latest.opening_float_dzd ?? 0),
          expectedCashDzd: expected,
          countedCashDzd: latest.counted_cash_dzd != null ? Number(latest.counted_cash_dzd) : undefined,
          varianceDzd: latest.variance_dzd != null ? Number(latest.variance_dzd) : undefined,
          openedAt: String(latest.opened_at || '').slice(0, 16).replace('T', ' '),
          closedAt: latest.closed_at ? String(latest.closed_at).slice(0, 16).replace('T', ' ') : undefined,
          movements: Array.isArray(latest.movements)
            ? latest.movements.map((m: any) => ({
                id: String(m.id),
                direction: m.direction === 'outflow' ? 'outflow' : 'inflow',
                amountDzd: Number(m.amount_dzd ?? 0),
                reason: String(m.reason || ''),
                createdAt: String(m.created_at || '').slice(0, 16).replace('T', ' '),
              }))
            : [],
        });
        setCountedCash(expected);
      })
      .catch(() => {});
  }, []);

  const copy = useMemo(
    () =>
      locale === 'ar'
        ? {
            home: 'الرئيسية',
            title: 'الصندوق النقدي',
            subtitle: 'فتح الجلسة، تسجيل حركات السيولة، حساب النقد المتوقع، وإغلاق الصندوق مع الفارق.',
            openStatus: 'جلسة مفتوحة',
            closedStatus: 'جلسة مغلقة',
            openingFloat: 'رصيد الافتتاح',
            expectedCash: 'النقد المتوقع',
            countedCash: 'النقد المعدود فعلياً',
            variance: 'الفارق',
            addMovement: 'تسجيل حركة نقدية',
            inflow: 'إدخال (+)',
            outflow: 'إخراج (-)',
            amount: 'المبلغ (د.ج)',
            reason: 'السبب',
            record: 'تسجيل',
            closeSession: 'إغلاق الصندوق',
            openNewSession: 'فتح جلسة جديدة',
          }
        : {
            home: 'Accueil',
            title: 'Caisse',
            subtitle: 'Ouverture de caisse, entrées/sorties espèces, calcul du théorique et clôture avec écart.',
            openStatus: 'Session ouverte',
            closedStatus: 'Session clôturée',
            openingFloat: 'Fond de caisse initial',
            expectedCash: 'Espèces attendues',
            countedCash: 'Espèces comptées',
            variance: 'Écart de caisse',
            addMovement: 'Nouveau mouvement de caisse',
            inflow: 'Entrée (+)',
            outflow: 'Sortie (-)',
            amount: 'Montant (DZD)',
            reason: 'Motif',
            record: 'Enregistrer',
            closeSession: 'Clôturer la caisse',
            openNewSession: 'Ouvrir une nouvelle session',
          },
    [locale]
  );

  const handleAddMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (session.status !== 'open' || moveAmount <= 0 || !moveReason.trim()) return;
    if (getAuthToken()) {
      await api
        .addCashMovement(session.id, {
          direction,
          amount_dzd: moveAmount,
          reason: moveReason.trim(),
        })
        .catch(() => {});
    }
    const delta = direction === 'inflow' ? moveAmount : -moveAmount;
    const nextExpected = Math.max(0, session.expectedCashDzd + delta);
    setSession((prev) => ({
      ...prev,
      expectedCashDzd: nextExpected,
      movements: [
        {
          id: `cm-${Date.now()}`,
          direction,
          amountDzd: moveAmount,
          reason: moveReason.trim(),
          createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        },
        ...prev.movements,
      ],
    }));
    setCountedCash(nextExpected);
    setMoveAmount(0);
    setMoveReason('');
  };

  const handleClose = async () => {
    if (session.status !== 'open') return;
    if (getAuthToken()) {
      await api
        .closeCashSession(session.id, {
          counted_cash_dzd: countedCash,
        })
        .catch(() => {});
    }
    const variance = countedCash - session.expectedCashDzd;
    setSession((prev) => ({
      ...prev,
      status: 'closed',
      countedCashDzd: countedCash,
      varianceDzd: variance,
      closedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    }));
  };

  const handleOpenNew = async () => {
    let sessionId = `cs-${Date.now()}`;
    if (getAuthToken()) {
      const created: any = await api.openCashSession(openingFloat).catch(() => null);
      if (created?.id) sessionId = String(created.id);
    }
    setSession({
      id: sessionId,
      status: 'open',
      openingFloatDzd: openingFloat,
      expectedCashDzd: openingFloat,
      openedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      movements: [],
    });
    setCountedCash(openingFloat);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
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

        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${
            session.status === 'open'
              ? 'bg-success-container text-on-success-container'
              : 'bg-surface-container-high text-on-surface-variant'
          }`}
        >
          {session.status === 'open' ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
          <span>{session.status === 'open' ? copy.openStatus : copy.closedStatus}</span>
        </span>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4">
          <p className="text-xs font-medium text-on-surface-variant">{copy.openingFloat}</p>
          <p className="font-headline text-xl font-bold text-on-surface mt-1 tabular-nums">
            {formatDzd(session.openingFloatDzd, locale)}
          </p>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4">
          <p className="text-xs font-medium text-on-surface-variant">{copy.expectedCash}</p>
          <p className="font-headline text-xl font-bold text-primary mt-1 tabular-nums">
            {formatDzd(session.expectedCashDzd, locale)}
          </p>
          <p className="text-[11px] text-on-surface-variant mt-1 tabular-nums">
            {locale === 'ar' ? 'مبيعات POS:' : 'Ventes POS :'}{' '}
            {formatDzd(
              session.movements
                .filter((m) => m.direction === 'inflow' && m.reason.startsWith('Vente POS'))
                .reduce((acc, m) => acc + m.amountDzd, 0),
              locale
            )}
          </p>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4">
          <p className="text-xs font-medium text-on-surface-variant">{copy.variance}</p>
          <p
            className={`font-headline text-xl font-bold mt-1 tabular-nums ${
              (session.varianceDzd ?? 0) < 0 ? 'text-error' : 'text-success'
            }`}
          >
            {session.varianceDzd !== undefined ? formatDzd(session.varianceDzd, locale) : '—'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Movements List (7 cols) */}
        <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 space-y-4">
          <h2 className="font-headline text-lg font-semibold text-on-surface">{copy.addMovement}</h2>
          {session.status === 'open' && (
            <form onSubmit={handleAddMovement} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <select
                value={direction}
                onChange={(e) => setDirection(e.target.value as 'inflow' | 'outflow')}
                className="rounded-lg border border-outline-variant px-2.5 py-2 text-xs font-medium"
              >
                <option value="inflow">{copy.inflow}</option>
                <option value="outflow">{copy.outflow}</option>
              </select>
              <input
                type="number"
                min={1}
                placeholder={copy.amount}
                value={moveAmount || ''}
                onChange={(e) => setMoveAmount(Number(e.target.value))}
                className="rounded-lg border border-outline-variant px-3 py-2 text-xs font-mono"
              />
              <input
                type="text"
                placeholder={copy.reason}
                value={moveReason}
                onChange={(e) => setMoveReason(e.target.value)}
                className="rounded-lg border border-outline-variant px-3 py-2 text-xs"
              />
              <button type="submit" className="rounded-lg bg-primary text-on-primary text-xs font-semibold px-3 py-2">
                {copy.record}
              </button>
            </form>
          )}

          <div className="divide-y divide-outline-variant">
            {session.movements.map((m) => (
              <div key={m.id} className="py-3 flex items-center justify-between text-sm">
                <div className="flex items-center gap-2.5">
                  {m.direction === 'inflow' ? (
                    <ArrowDownLeft className="w-4 h-4 text-success" />
                  ) : (
                    <ArrowUpRight className="w-4 h-4 text-error" />
                  )}
                  <div>
                    <p className="font-medium text-on-surface">{m.reason}</p>
                    <p className="text-xs text-on-surface-variant font-mono">{m.createdAt}</p>
                  </div>
                </div>
                <span className={`font-mono font-bold tabular-nums ${m.direction === 'inflow' ? 'text-success' : 'text-error'}`}>
                  {m.direction === 'inflow' ? '+' : '-'}
                  {formatDzd(m.amountDzd, locale)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Close / Open Control (5 cols) */}
        <div className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 space-y-4 h-fit">
          {session.status === 'open' ? (
            <>
              <h2 className="font-headline text-lg font-semibold text-on-surface">{copy.closeSession}</h2>
              <div>
                <label className="block text-xs font-semibold mb-1">{copy.countedCash}</label>
                <input
                  type="number"
                  min={0}
                  value={countedCash}
                  onChange={(e) => setCountedCash(Number(e.target.value))}
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="w-full py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:opacity-95"
              >
                {copy.closeSession}
              </button>
            </>
          ) : (
            <>
              <h2 className="font-headline text-lg font-semibold text-on-surface">{copy.openNewSession}</h2>
              <div>
                <label className="block text-xs font-semibold mb-1">{copy.openingFloat}</label>
                <input
                  type="number"
                  min={0}
                  value={openingFloat}
                  onChange={(e) => setOpeningFloat(Number(e.target.value))}
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
              <button
                type="button"
                onClick={handleOpenNew}
                className="w-full py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:opacity-95"
              >
                {copy.openNewSession}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
