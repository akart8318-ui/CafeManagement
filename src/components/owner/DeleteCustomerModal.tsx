import React, { useState, useEffect } from 'react';
import { Customer } from '../../types/database';
import { db } from '../../lib/db';
import { Trash2, AlertTriangle, X, ShoppingBag, Coffee, Gift, MessageSquare, ShieldAlert } from 'lucide-react';
import { formatPhoneDisplay } from '../../lib/phone';

interface DeleteCustomerModalProps {
  isOpen: boolean;
  customer: Customer | null;
  onClose: () => void;
  onCustomerDeleted: (customer: Customer, stats: { deletedOrders: number; deletedStamps: number; deletedRewards: number; deletedOffers: number }) => void;
}

export const DeleteCustomerModal: React.FC<DeleteCustomerModalProps> = ({
  isOpen,
  customer,
  onClose,
  onCustomerDeleted,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [stats, setStats] = useState<{
    orderCount: number;
    stampCount: number;
    rewardCount: number;
    offerCount: number;
  }>({ orderCount: 0, stampCount: 0, rewardCount: 0, offerCount: 0 });
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    if (isOpen && customer) {
      setLoadingStats(true);
      db.getCustomerStats(customer.id)
        .then(res => setStats(res))
        .catch(err => console.error('Failed to get customer stats:', err))
        .finally(() => setLoadingStats(false));
    }
  }, [isOpen, customer]);

  if (!isOpen || !customer) return null;

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const result = await db.deleteCustomer(customer.id);
      if (result.success) {
        onCustomerDeleted(customer, {
          deletedOrders: result.deletedOrders,
          deletedStamps: result.deletedStamps,
          deletedRewards: result.deletedRewards,
          deletedOffers: result.deletedOffers,
        });
        onClose();
      }
    } catch (err) {
      console.error('Delete customer error:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div
        className="w-full max-w-md bg-stone-900 rounded-3xl border border-red-900/60 shadow-2xl overflow-hidden flex flex-col text-white animate-in zoom-in-95 duration-150"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-stone-800 flex items-center justify-between bg-red-950/40">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-500/20 text-red-400 border border-red-500/30 flex items-center justify-center shrink-0">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white leading-tight">Delete Customer</h3>
              <p className="text-[11px] text-red-300/80 font-medium">Permanent Data Removal</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isDeleting}
            className="w-8 h-8 rounded-full bg-stone-800 hover:bg-stone-700 text-stone-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 text-xs text-stone-300">
          {/* Target Customer Info Card */}
          <div className="p-3.5 bg-stone-850 rounded-2xl border border-stone-800 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-sm text-white">{customer.name}</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-800 text-stone-400 border border-stone-750">
                {customer.visit_count} past visits
              </span>
            </div>
            <div className="flex items-center gap-2 text-stone-400 font-mono text-[11px]">
              <span>{formatPhoneDisplay(customer.whatsapp_number)}</span>
              {customer.favourite_item && (
                <>
                  <span>•</span>
                  <span className="text-amber-300 font-sans">{customer.favourite_item}</span>
                </>
              )}
            </div>
          </div>

          {/* Warning Banner */}
          <div className="p-3 bg-red-950/60 border border-red-800/80 rounded-2xl text-red-200 text-xs flex items-start gap-2.5 leading-relaxed">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block text-red-100">This action cannot be undone.</span>
              <span>
                Removing this customer will permanently delete all associated data across the entire database:
              </span>
            </div>
          </div>

          {/* Cascaded Items Checklist */}
          <div className="space-y-2 bg-stone-950/60 p-3.5 rounded-2xl border border-stone-850 text-xs">
            <div className="flex items-center justify-between text-stone-400">
              <span className="flex items-center gap-2">
                <ShoppingBag className="w-3.5 h-3.5 text-blue-400" />
                <span>Table Orders</span>
              </span>
              <strong className="text-white">{loadingStats ? '...' : stats.orderCount}</strong>
            </div>

            <div className="flex items-center justify-between text-stone-400">
              <span className="flex items-center gap-2">
                <Coffee className="w-3.5 h-3.5 text-amber-400" />
                <span>Loyalty Stamps</span>
              </span>
              <strong className="text-white">{loadingStats ? '...' : stats.stampCount}</strong>
            </div>

            <div className="flex items-center justify-between text-stone-400">
              <span className="flex items-center gap-2">
                <Gift className="w-3.5 h-3.5 text-emerald-400" />
                <span>Vouchers & Rewards</span>
              </span>
              <strong className="text-white">{loadingStats ? '...' : stats.rewardCount}</strong>
            </div>

            <div className="flex items-center justify-between text-stone-400">
              <span className="flex items-center gap-2">
                <MessageSquare className="w-3.5 h-3.5 text-purple-400" />
                <span>Sent WhatsApp Offers</span>
              </span>
              <strong className="text-white">{loadingStats ? '...' : stats.offerCount}</strong>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-stone-800 bg-stone-950/60 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="px-4 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-750 text-stone-300 hover:text-white text-xs font-bold transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 active:bg-red-700 text-white text-xs font-bold transition-all shadow-soft flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isDeleting ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Deleting Everything...</span>
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4" />
                <span>Permanently Delete</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
