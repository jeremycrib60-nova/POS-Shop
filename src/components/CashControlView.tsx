import React, { useMemo, useState } from 'react';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Lock,
  Unlock,
} from 'lucide-react';
import type {
  CashMovement,
  Layaway,
  RegisterSession,
  Sale,
} from '../types/pos';
import {
  calculateExpectedCash,
  formatCurrency,
  round2,
} from '../utils/posMath';

interface CashControlViewProps {
  sessions: RegisterSession[];
  sales: Sale[];
  cashMovements: CashMovement[];
  layaways: Layaway[];
  currencySymbol: string;
  onOpenRegister: (initialFloat: number, notes: string) => void;
  onAddCashMovement: (type: 'in' | 'out', amount: number, reason: string) => void;
  onCloseRegister: (countedCash: number, notes: string) => void;
}

export const CashControlView: React.FC<CashControlViewProps> = ({
  sessions,
  sales,
  cashMovements,
  layaways,
  currencySymbol,
  onOpenRegister,
  onAddCashMovement,
  onCloseRegister,
}) => {
  const s = currencySymbol;
  const activeSession = useMemo(
    () => sessions.find((ses) => ses.status === 'open'),
    [sessions]
  );

  const [floatInput, setFloatInput] = useState('1000');
  const [openNotes, setOpenNotes] = useState('');
  const [movType, setMovType] = useState<'in' | 'out'>('out');
  const [movAmount, setMovAmount] = useState('');
  const [movReason, setMovReason] = useState('');
  const [countedInput, setCountedInput] = useState('');
  const [closeNotes, setCloseNotes] = useState('');

  const reconciliation = useMemo(
    () => calculateExpectedCash(activeSession, sales, cashMovements, layaways),
    [activeSession, sales, cashMovements, layaways]
  );

  const sessionMovements = useMemo(
    () =>
      activeSession
        ? cashMovements
            .filter((m) => m.sessionId === activeSession.id)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [activeSession, cashMovements]
  );

  const closedSessions = useMemo(
    () =>
      sessions
        .filter((ses) => ses.status === 'closed')
        .sort((a, b) => (b.closedAt || '').localeCompare(a.closedAt || '')),
    [sessions]
  );

  const countedNum =
    countedInput.trim() === ''
      ? reconciliation.expectedCash
      : round2(parseFloat(countedInput) || 0);
  const discrepancy = round2(countedNum - reconciliation.expectedCash);

  const handleOpenSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = round2(Math.max(0, parseFloat(floatInput) || 0));
    onOpenRegister(val, openNotes.trim());
    setOpenNotes('');
  };

  const handleMovementSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = round2(parseFloat(movAmount) || 0);
    if (amt <= 0 || !movReason.trim()) return;
    onAddCashMovement(movType, amt, movReason.trim());
    setMovAmount('');
    setMovReason('');
  };

  const handleCloseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCloseRegister(countedNum, closeNotes.trim());
    setCountedInput('');
    setCloseNotes('');
  };

  return (
    <div className="h-full flex flex-col min-w-0 min-h-0 overflow-hidden">
      <div className="px-4 lg:px-6 py-4 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] flex items-center justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <h1 className="text-lg font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
            Control y Arqueo de Caja
          </h1>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            {activeSession
              ? `Turno activo desde ${new Date(activeSession.openedAt).toLocaleString('es-MX')}`
              : 'Caja actualmente cerrada'}
          </p>
        </div>

        <span
          className={`px-3 py-1 rounded-full text-xs border whitespace-nowrap shrink-0 ${
            activeSession
              ? 'border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981] dark:text-[#34D399]'
              : 'border-[#F43F5E]/30 bg-[#F43F5E]/10 text-[#F43F5E] dark:text-[#FB7185]'
          }`}
        >
          {activeSession ? 'Turno Abierto' : 'Caja Cerrada'}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 lg:p-6 pb-28 lg:pb-6 space-y-5 min-h-0">
        {!activeSession ? (
          <form
            onSubmit={handleOpenSubmit}
            className="max-w-md rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] p-5 space-y-4"
          >
            <div className="flex items-center gap-2 text-[#0EA5E9] dark:text-[#38BDF8]">
              <Unlock size={18} strokeWidth={1.5} />
              <h2 className="text-base font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Abrir turno de caja
              </h2>
            </div>

            <div>
              <label
                htmlFor="open-float"
                className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
              >
                Fondo inicial en efectivo ({s})
              </label>
              <input
                id="open-float"
                type="number"
                step="0.01"
                min="0"
                required
                value={floatInput}
                onChange={(e) => setFloatInput(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="open-notes"
                className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
              >
                Notas de apertura (opcional)
              </label>
              <input
                id="open-notes"
                type="text"
                value={openNotes}
                onChange={(e) => setOpenNotes(e.target.value)}
                placeholder="Ej. Turno matutino"
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-[#0EA5E9] dark:bg-[#38BDF8] text-white dark:text-[#0B0F19] text-sm font-medium"
            >
              Iniciar caja
            </button>
          </form>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Desglose de Efectivo Esperado */}
            <div className="lg:col-span-7 space-y-4">
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] p-5 space-y-4">
                <div className="flex items-baseline justify-between border-b border-[#E2E8F0] dark:border-[#1E293B] pb-3">
                  <span className="text-sm text-[#64748B] dark:text-[#94A3B8]">
                    Efectivo esperado en caja
                  </span>
                  <span className="text-3xl font-light text-[#0EA5E9] dark:text-[#38BDF8] tabular-nums">
                    {formatCurrency(reconciliation.expectedCash, s)}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs tabular-nums">
                  <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B0F19] border border-[#E2E8F0] dark:border-[#1E293B]">
                    <span className="block text-[#64748B] dark:text-[#94A3B8]">
                      Fondo inicial
                    </span>
                    <span className="text-sm text-[#0F172A] dark:text-[#F1F5F9]">
                      {formatCurrency(reconciliation.initialFloat, s)}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B0F19] border border-[#E2E8F0] dark:border-[#1E293B]">
                    <span className="block text-[#64748B] dark:text-[#94A3B8]">
                      Ventas efectivo
                    </span>
                    <span className="text-sm text-[#10B981] dark:text-[#34D399]">
                      +{formatCurrency(reconciliation.cashSales, s)}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B0F19] border border-[#E2E8F0] dark:border-[#1E293B]">
                    <span className="block text-[#64748B] dark:text-[#94A3B8]">
                      Fracción mixto
                    </span>
                    <span className="text-sm text-[#10B981] dark:text-[#34D399]">
                      +{formatCurrency(reconciliation.mixedCashFraction, s)}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B0F19] border border-[#E2E8F0] dark:border-[#1E293B]">
                    <span className="block text-[#64748B] dark:text-[#94A3B8]">
                      Abonos apartados
                    </span>
                    <span className="text-sm text-[#10B981] dark:text-[#34D399]">
                      +{formatCurrency(reconciliation.layawayCashDeposits, s)}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B0F19] border border-[#E2E8F0] dark:border-[#1E293B]">
                    <span className="block text-[#64748B] dark:text-[#94A3B8]">
                      Entradas menores
                    </span>
                    <span className="text-sm text-[#10B981] dark:text-[#34D399]">
                      +{formatCurrency(reconciliation.cashInflows, s)}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B0F19] border border-[#E2E8F0] dark:border-[#1E293B]">
                    <span className="block text-[#64748B] dark:text-[#94A3B8]">
                      Salidas y devoluciones
                    </span>
                    <span className="text-sm text-[#F43F5E] dark:text-[#FB7185]">
                      -{formatCurrency(reconciliation.cashOutflows + reconciliation.cashRefunds, s)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Entradas / Salidas menores */}
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] p-5 space-y-4">
                <h2 className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                  Registrar entrada o salida menor
                </h2>
                <form onSubmit={handleMovementSubmit} className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setMovType('out')}
                      className={`min-h-[44px] rounded-xl border text-xs flex items-center justify-center gap-1.5 ${
                        movType === 'out'
                          ? 'border-[#F43F5E] bg-[#F43F5E]/10 text-[#F43F5E] dark:text-[#FB7185] font-medium'
                          : 'border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B] dark:text-[#94A3B8]'
                      }`}
                    >
                      <ArrowUpCircle size={16} strokeWidth={1.5} />
                      Salida / Gasto
                    </button>
                    <button
                      type="button"
                      onClick={() => setMovType('in')}
                      className={`min-h-[44px] rounded-xl border text-xs flex items-center justify-center gap-1.5 ${
                        movType === 'in'
                          ? 'border-[#10B981] bg-[#10B981]/10 text-[#10B981] dark:text-[#34D399] font-medium'
                          : 'border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B] dark:text-[#94A3B8]'
                      }`}
                    >
                      <ArrowDownCircle size={16} strokeWidth={1.5} />
                      Entrada de efectivo
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={movAmount}
                      onChange={(e) => setMovAmount(e.target.value)}
                      placeholder={`Monto (${s})`}
                      className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm tabular-nums"
                    />
                    <input
                      type="text"
                      required
                      value={movReason}
                      onChange={(e) => setMovReason(e.target.value)}
                      placeholder="Concepto (ej. Bolsas, cambio)"
                      className="sm:col-span-2 min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    className="min-h-[44px] px-4 rounded-xl border border-[#0EA5E9] text-[#0EA5E9] dark:text-[#38BDF8] text-xs font-medium hover:bg-[#0EA5E9]/10"
                  >
                    Registrar movimiento
                  </button>
                </form>

                {sessionMovements.length > 0 && (
                  <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#1E293B] space-y-2">
                    {sessionMovements.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between text-xs gap-2"
                      >
                        <div className="min-w-0">
                          <span className="text-[#0F172A] dark:text-[#F1F5F9] truncate block">
                            {m.reason}
                          </span>
                          <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                            {new Date(m.createdAt).toLocaleTimeString('es-MX')}
                          </span>
                        </div>
                        <span
                          className={`tabular-nums shrink-0 ${
                            m.type === 'in'
                              ? 'text-[#10B981] dark:text-[#34D399]'
                              : 'text-[#F43F5E] dark:text-[#FB7185]'
                          }`}
                        >
                          {m.type === 'in' ? '+' : '-'}
                          {formatCurrency(m.amount, s)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Cierre y Arqueo */}
            <div className="lg:col-span-5 space-y-4">
              <form
                onSubmit={handleCloseSubmit}
                className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] p-5 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <Lock
                    size={17}
                    strokeWidth={1.5}
                    className="text-[#F43F5E] dark:text-[#FB7185]"
                  />
                  <h2 className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                    Cierre y arqueo de turno
                  </h2>
                </div>

                <div>
                  <label
                    htmlFor="counted-cash"
                    className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
                  >
                    Efectivo físico contado ({s})
                  </label>
                  <input
                    id="counted-cash"
                    type="number"
                    step="0.01"
                    min="0"
                    value={countedInput}
                    onChange={(e) => setCountedInput(e.target.value)}
                    placeholder={reconciliation.expectedCash.toFixed(2)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm tabular-nums"
                  />
                </div>

                <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B0F19] border border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-between text-xs tabular-nums">
                  <span className="text-[#64748B] dark:text-[#94A3B8]">
                    Diferencia de arqueo
                  </span>
                  <span
                    className={`font-medium ${
                      Math.abs(discrepancy) < 0.01
                        ? 'text-[#10B981] dark:text-[#34D399]'
                        : 'text-[#F43F5E] dark:text-[#FB7185]'
                    }`}
                  >
                    {discrepancy >= 0 ? '+' : ''}
                    {formatCurrency(discrepancy, s)}
                  </span>
                </div>

                <div>
                  <label
                    htmlFor="close-notes"
                    className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
                  >
                    Observaciones de cierre
                  </label>
                  <input
                    id="close-notes"
                    type="text"
                    value={closeNotes}
                    onChange={(e) => setCloseNotes(e.target.value)}
                    placeholder="Opcional"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F19] text-sm"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-xl bg-[#F43F5E] dark:bg-[#FB7185] text-white dark:text-[#0B0F19] text-sm font-medium"
                >
                  Cerrar caja y guardar corte
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Historial de Cortes */}
        {closedSessions.length > 0 && (
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827] p-5 space-y-3">
            <h2 className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
              Historial de cierres anteriores
            </h2>
            <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
              {closedSessions.map((cs) => (
                <div
                  key={cs.id}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums"
                >
                  <div>
                    <p className="text-[#0F172A] dark:text-[#F1F5F9]">
                      Cierre:{' '}
                      {cs.closedAt
                        ? new Date(cs.closedAt).toLocaleString('es-MX')
                        : '—'}
                    </p>
                    <p className="text-[#64748B] dark:text-[#94A3B8]">
                      Fondo: {formatCurrency(cs.initialFloat, s)} · Esperado:{' '}
                      {formatCurrency(cs.expectedCashAtClose || 0, s)} · Contado:{' '}
                      {formatCurrency(cs.countedCash || 0, s)}
                    </p>
                  </div>
                  <span
                    className={
                      Math.abs(cs.discrepancy || 0) < 0.01
                        ? 'text-[#10B981] dark:text-[#34D399]'
                        : 'text-[#F43F5E] dark:text-[#FB7185]'
                    }
                  >
                    Dif: {formatCurrency(cs.discrepancy || 0, s)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
