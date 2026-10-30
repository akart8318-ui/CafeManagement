import React, { useState, useEffect, useMemo } from 'react';
import { useCafe } from '../../context/CafeContext';
import { db } from '../../lib/db';
import { Customer, Offer } from '../../types/database';
import { OwnerNavbar } from '../../components/OwnerNavbar';
import { formatPhoneDisplay } from '../../lib/phone';
import {
  Users,
  MessageSquare,
  Clock,
  Send,
  Coffee,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ExternalLink,
  Filter,
  Check,
  Calendar,
  Shield,
  Layers,
  ArrowRight,
  Trash2,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { DeleteCustomerModal } from '../../components/owner/DeleteCustomerModal';

interface ComebackCustomerItem {
  customer: Customer;
  daysSinceLastVisit: number;
  lastOfferSentAt?: string;
  isCooldown: boolean;
}

export const ComebackPage: React.FC = () => {
  const { cafe } = useCafe();
  const [filterDays, setFilterDays] = useState<number>(21);
  const [items, setItems] = useState<ComebackCustomerItem[]>([]);
  const [offersHistory, setOffersHistory] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);

  // Editable Message Template
  const [messageTemplate, setMessageTemplate] = useState<string>(
    "Hi {name}! ☕ We've missed having you at {cafe}. Enjoy a complimentary {favourite_item} on us! Use code {code} at the counter. Valid until {expiry}. See you soon! ✨"
  );

  // Selected customer for live preview
  const [previewCustomerId, setPreviewCustomerId] = useState<string | null>(null);

  // Batch send modal state
  const [isBatchOpen, setIsBatchOpen] = useState(false);
  const [batchIndex, setBatchIndex] = useState(0);
  const [isBatchSending, setIsBatchSending] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);

  // Delete Customer state
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);

  const handleCustomerDeleted = (
    deletedCustomer: Customer,
    stats: { deletedOrders: number; deletedStamps: number; deletedRewards: number; deletedOffers: number }
  ) => {
    setItems(prev => prev.filter(item => item.customer.id !== deletedCustomer.id));
    if (previewCustomerId === deletedCustomer.id) {
      setPreviewCustomerId(null);
    }
    setToast(
      `Deleted ${deletedCustomer.name} and all their records (${stats.deletedOrders} orders, ${stats.deletedStamps} stamps, ${stats.deletedRewards} rewards, ${stats.deletedOffers} offers).`
    );
  };

  const loadData = async () => {
    if (!cafe) return;
    setLoading(true);
    try {
      const templates = db.getOfferTemplates(cafe.id);
      if (templates.comeback) {
        setMessageTemplate(templates.comeback);
      }

      const [eligible, pastOffers] = await Promise.all([
        db.getComebackEligibleCustomers(cafe.id, filterDays),
        db.getOffers(cafe.id),
      ]);
      setItems(eligible);
      setOffersHistory(pastOffers);
      if (eligible.length > 0 && !previewCustomerId) {
        setPreviewCustomerId(eligible[0].customer.id);
      }
    } catch (err) {
      console.error('Failed to load comeback customers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [cafe, filterDays]);

  // Computed counts for the filter tabs
  const [counts, setCounts] = useState<{ d21: number; d30: number; d60: number }>({ d21: 0, d30: 0, d60: 0 });

  useEffect(() => {
    if (!cafe) return;
    Promise.all([
      db.getComebackEligibleCustomers(cafe.id, 21),
      db.getComebackEligibleCustomers(cafe.id, 30),
      db.getComebackEligibleCustomers(cafe.id, 60),
    ]).then(([c21, c30, c60]) => {
      setCounts({
        d21: c21.filter(c => !c.isCooldown).length,
        d30: c30.filter(c => !c.isCooldown).length,
        d60: c60.filter(c => !c.isCooldown).length,
      });
    });
  }, [cafe, offersHistory.length]);

  // Calculate preview interpolation
  const previewItem = items.find(i => i.customer.id === previewCustomerId) || items[0];

  const formatMessageForCustomer = (cust: Customer, code: string, expiryStr: string) => {
    const cafeName = cafe?.name || 'CafeLoop';
    const favItem = cust.favourite_item || 'specialty coffee';
    return messageTemplate
      .replace(/\{name\}/g, cust.name.split(' ')[0])
      .replace(/\{cafe\}/g, cafeName)
      .replace(/\{favourite_item\}/g, favItem)
      .replace(/\{code\}/g, code)
      .replace(/\{expiry\}/g, expiryStr);
  };

  // 14-day expiry date string
  const expiryDate = useMemo(() => {
    const d = new Date(Date.now() + 14 * 86400 * 1000);
    return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  }, []);

  // Send Customer Offer via Twilio WhatsApp Edge Function
  const handleSendOffer = async (item: ComebackCustomerItem) => {
    if (!cafe) return;
    const { customer } = item;
    setSendingId(customer.id);

    try {
      // Generate unique code
      const uniqueSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
      const offerCode = `COMEBACK-${uniqueSuffix}`;

      // Invoke Supabase edge function 'send_whatsapp'
      const res = await db.sendWhatsApp({
        customer_id: customer.id,
        template_name: `comeback_${filterDays}`,
        variables: {
          name: customer.name.split(' ')[0],
          favourite_item: customer.favourite_item || 'specialty coffee',
          code: offerCode,
          expiry: expiryDate,
          cafe: cafe.name,
          message: messageTemplate,
        },
      });

      if (res.success) {
        confetti({ particleCount: 50, spread: 60 });
        const providerText = res.simulated ? 'Twilio API (simulated)' : 'Twilio API';
        setToast(`✓ WhatsApp sent via ${providerText} to ${customer.name} (${res.code}) • Logged in offers table!`);
      } else {
        setToast(`⚠️ Failed to send: ${res.error || 'Unknown error'}`);
      }

      await loadData();
    } catch (err: any) {
      console.error('Send offer failed:', err);
      setToast(`❌ Error sending offer: ${err?.message || 'Twilio send failed'}`);
    } finally {
      setSendingId(null);
    }
  };

  // Eligible customers (excluding cooldown)
  const eligibleToSend = items.filter(i => !i.isCooldown);

  // Automated Batch Send via Twilio WhatsApp API
  const handleRunAutomatedBatch = async () => {
    if (!cafe || eligibleToSend.length === 0) return;
    setIsBatchSending(true);

    for (let i = 0; i < eligibleToSend.length; i++) {
      setBatchIndex(i);
      const target = eligibleToSend[i];
      const uniqueSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
      const offerCode = `COMEBACK-${uniqueSuffix}`;

      await db.sendWhatsApp({
        customer_id: target.customer.id,
        template_name: `comeback_${filterDays}`,
        variables: {
          name: target.customer.name.split(' ')[0],
          favourite_item: target.customer.favourite_item || 'specialty coffee',
          code: offerCode,
          expiry: expiryDate,
          cafe: cafe.name,
          message: messageTemplate,
        },
      });

      // Brief delay between API requests
      await new Promise(r => setTimeout(r, 400));
    }

    setBatchIndex(eligibleToSend.length);
    setIsBatchSending(false);
    confetti({ particleCount: 100, spread: 80 });
    setToast(`🎉 All ${eligibleToSend.length} WhatsApp offers dispatched via Twilio and logged in offers!`);
    await loadData();
  };

  return (
    <div className="min-h-screen bg-stone-900 text-stone-100 pb-28">
      <OwnerNavbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Toast */}
        {toast && (
          <div className="p-4 bg-emerald-950/80 border border-emerald-500/80 rounded-2xl text-emerald-200 text-xs font-semibold flex items-center justify-between shadow-soft animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{toast}</span>
            </div>
            <button onClick={() => setToast(null)} className="text-xs opacity-60 hover:opacity-100 p-1">
              ✕
            </button>
          </div>
        )}

        {/* HERO BANNER & STATS */}
        <div className="bg-stone-850 rounded-3xl p-6 border border-stone-800 shadow-float flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Automated Win-Back Engine
              </span>
            </div>
            <h1 className="text-2xl font-black text-white tracking-tight">
              Come-Back Campaigns
            </h1>
            <p className="text-xs text-stone-400 max-w-xl leading-relaxed">
              Target regulars who haven't visited in {filterDays}+ days and have opted in to WhatsApp offers. Re-engage them with a free coffee on their favourite item.
            </p>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <button
              onClick={() => {
                setBatchIndex(0);
                setIsBatchOpen(true);
              }}
              disabled={eligibleToSend.length === 0}
              className="w-full md:w-auto py-3.5 px-6 rounded-2xl text-white font-extrabold text-sm shadow-soft active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
            >
              <Send className="w-4 h-4" />
              <span>Send All ({eligibleToSend.length}) via WhatsApp</span>
            </button>
          </div>
        </div>

        {/* FILTERS & STATS ROW */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-stone-850 p-2.5 rounded-2xl border border-stone-800">
          <div className="flex items-center gap-1.5 w-full sm:w-auto">
            {[21, 30, 60].map(days => {
              const isSelected = filterDays === days;
              const count = days === 21 ? counts.d21 : days === 30 ? counts.d30 : counts.d60;

              return (
                <button
                  key={days}
                  onClick={() => setFilterDays(days)}
                  className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    isSelected
                      ? 'bg-white text-stone-900 shadow-soft'
                      : 'bg-stone-900 text-stone-400 hover:text-stone-200 border border-stone-800'
                  }`}
                >
                  <span>{days} Days</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold ${
                      isSelected
                        ? 'bg-stone-200 text-stone-900'
                        : 'bg-stone-800 text-stone-400'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="text-[11px] text-stone-400 px-2 flex items-center gap-2">
            <Shield className="w-3.5 h-3.5 text-emerald-400" />
            <span>Anti-spam rule: 14-day cooldown enforced automatically</span>
          </div>
        </div>

        {/* TWO-COLUMN GRID: TEMPLATE EDITOR (LEFT) + AUDIENCE LIST (RIGHT) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* ================= LEFT: EDITABLE TEMPLATE & PREVIEW (5 COLS) ================= */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-stone-850 rounded-3xl p-5 border border-stone-800 shadow-soft space-y-4">
              <div>
                <h3 className="font-extrabold text-sm text-white">
                  Editable WhatsApp Message Template
                </h3>
                <p className="text-xs text-stone-400 mt-0.5">
                  Customize your win-back message with personalized tags.
                </p>
              </div>

              {/* Tag inserters */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {['{name}', '{favourite_item}', '{code}', '{expiry}', '{cafe}'].map(tag => (
                  <button
                    key={tag}
                    onClick={() => setMessageTemplate(prev => `${prev} ${tag}`)}
                    className="px-2.5 py-1 rounded-lg bg-stone-900 border border-stone-700 text-amber-300 font-mono text-[11px] hover:border-amber-400/60 active:scale-95 transition-all cursor-pointer"
                  >
                    + {tag}
                  </button>
                ))}
              </div>

              {/* Textarea */}
              <textarea
                rows={5}
                value={messageTemplate}
                onChange={e => setMessageTemplate(e.target.value)}
                className="w-full p-3.5 bg-stone-900 border border-stone-700 rounded-2xl text-white text-xs leading-relaxed focus:outline-none focus:ring-2 focus:border-transparent font-sans"
              />

              {/* Live Preview Box */}
              {previewItem && (
                <div className="p-4 bg-emerald-950/40 rounded-2xl border border-emerald-900/60 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-emerald-400">
                    <span className="flex items-center gap-1">
                      <MessageSquare className="w-3.5 h-3.5" />
                      Live WhatsApp Preview for {previewItem.customer.name.split(' ')[0]}:
                    </span>
                    <span className="text-stone-500 font-mono">wa.me</span>
                  </div>
                  <div className="p-3 bg-stone-900/90 rounded-xl border border-stone-800 text-xs text-stone-200 font-sans leading-relaxed whitespace-pre-wrap">
                    {formatMessageForCustomer(previewItem.customer, 'COMEBACK-SAMPLE', expiryDate)}
                  </div>
                  <p className="text-[10px] text-stone-400">
                    * Real codes (e.g. COMEBACK-7B92) are automatically created in the database when launched.
                  </p>
                </div>
              )}
            </div>

            {/* Past Offers Quick Summary */}
            {offersHistory.length > 0 && (
              <div className="bg-stone-850 rounded-3xl p-4 border border-stone-800 text-xs space-y-2">
                <span className="font-bold text-stone-400 uppercase tracking-wider block">
                  Recent Sent Offers ({offersHistory.length})
                </span>
                <div className="divide-y divide-stone-800 max-h-36 overflow-y-auto pr-1">
                  {offersHistory.slice(0, 5).map(off => (
                    <div key={off.id} className="py-2 flex items-center justify-between">
                      <span className="text-stone-300 truncate max-w-[180px]">
                        {off.message.slice(0, 32)}...
                      </span>
                      <span className="text-stone-500 font-mono text-[11px]">
                        {new Date(off.sent_at).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ================= RIGHT: AUDIENCE LIST (7 COLS) ================= */}
          <div className="lg:col-span-7 space-y-3.5">
            <div className="flex items-center justify-between px-2">
              <h3 className="font-extrabold text-sm uppercase tracking-wider text-stone-300">
                Audience: {items.length} Lapsed Regulars ({filterDays}+ Days)
              </h3>
              <span className="text-xs text-stone-400 font-medium">
                {eligibleToSend.length} ready to message
              </span>
            </div>

            {loading ? (
              <div className="p-12 text-center bg-stone-850 rounded-3xl border border-stone-800 space-y-2">
                <div className="w-8 h-8 rounded-full border-2 border-stone-700 border-t-amber-400 animate-spin mx-auto" />
                <p className="text-xs text-stone-400 font-semibold">Filtering customers with marketing consent...</p>
              </div>
            ) : items.length === 0 ? (
              <div className="p-12 text-center bg-stone-850 rounded-3xl border border-stone-800 border-dashed text-stone-500 text-xs space-y-2">
                <Users className="w-8 h-8 mx-auto text-stone-600" />
                <p className="font-bold text-stone-400">No customers match the {filterDays}+ days filter.</p>
                <p className="text-stone-500">All opted-in regulars have visited recently!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {items.map(item => {
                  const { customer, daysSinceLastVisit, isCooldown, lastOfferSentAt } = item;
                  const isPreview = previewCustomerId === customer.id;

                  return (
                    <div
                      key={customer.id}
                      onClick={() => setPreviewCustomerId(customer.id)}
                      className={`bg-stone-850 rounded-2xl p-4 border transition-all cursor-pointer ${
                        isPreview
                          ? 'border-amber-500/80 shadow-soft'
                          : 'border-stone-800 hover:border-stone-700'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        {/* Customer Info */}
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-extrabold text-white text-base">
                              {customer.name}
                            </h4>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                                daysSinceLastVisit >= 60
                                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                  : daysSinceLastVisit >= 30
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                  : 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                              }`}
                            >
                              {daysSinceLastVisit} days ago
                            </span>
                          </div>

                          <div className="flex items-center gap-3 text-xs text-stone-400">
                            <span className="font-mono text-stone-300">
                              {formatPhoneDisplay(customer.whatsapp_number)}
                            </span>
                            <span>•</span>
                            <span>{customer.visit_count} past visits</span>
                          </div>

                          {/* Favourite Item Badge */}
                          <div className="flex items-center gap-1.5 pt-1 text-xs text-amber-300 font-medium">
                            <Coffee className="w-3.5 h-3.5 text-accent" />
                            <span>Favourite: <strong className="text-white">{customer.favourite_item || 'Flat White'}</strong></span>
                          </div>
                        </div>

                        {/* Action / Cooldown & Delete Button */}
                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          {isCooldown ? (
                            <div className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-stone-400 text-xs flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-stone-500" />
                              <span>Offer sent {lastOfferSentAt ? new Date(lastOfferSentAt).toLocaleDateString() : 'recently'} (Cooldown)</span>
                            </div>
                          ) : (
                            <button
                              onClick={e => {
                                e.stopPropagation();
                                handleSendOffer(item);
                              }}
                              disabled={sendingId === customer.id}
                              className="py-2.5 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-soft active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                            >
                              {sendingId === customer.id ? (
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                              ) : (
                                <>
                                  <MessageSquare className="w-3.5 h-3.5" />
                                  <span>Send via Twilio WhatsApp</span>
                                </>
                              )}
                            </button>
                          )}

                          {/* Delete Customer Button */}
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              setCustomerToDelete(customer);
                            }}
                            className="p-2.5 rounded-xl bg-stone-900 hover:bg-red-500/20 text-stone-400 hover:text-red-400 border border-stone-800 hover:border-red-500/40 transition-colors cursor-pointer"
                            title={`Delete ${customer.name} and all data`}
                            aria-label={`Delete customer ${customer.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* BATCH SEND MODAL QUEUE */}
      {isBatchOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-stone-850 rounded-3xl border border-stone-800 shadow-float p-6 text-white space-y-5">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-extrabold text-lg text-white">Batch Send via Twilio</h3>
                <p className="text-xs text-stone-400 mt-0.5">
                  Automated dispatch: {batchIndex} of {eligibleToSend.length} sent
                </p>
              </div>
              <button
                onClick={() => setIsBatchOpen(false)}
                className="w-8 h-8 rounded-full bg-stone-800 text-stone-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-stone-900 h-2.5 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${(batchIndex / (eligibleToSend.length || 1)) * 100}%` }}
              />
            </div>

            {batchIndex < eligibleToSend.length ? (
              <div className="bg-stone-900 p-4 rounded-2xl border border-stone-800 space-y-4 text-xs">
                <div>
                  <span className="text-[10px] text-stone-400 uppercase font-bold">Next in Queue</span>
                  <h4 className="font-extrabold text-base text-white mt-0.5">
                    {eligibleToSend[batchIndex].customer.name}
                  </h4>
                  <p className="text-stone-400 font-mono">
                    {formatPhoneDisplay(eligibleToSend[batchIndex].customer.whatsapp_number)}
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleRunAutomatedBatch}
                    disabled={isBatchSending}
                    className="flex-1 py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-soft active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isBatchSending ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Dispatching Twilio Batch...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Automated Dispatch All ({eligibleToSend.length - batchIndex})</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-6 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                <h4 className="font-extrabold text-base">All Offers Sent & Logged!</h4>
                <p className="text-xs text-stone-400">
                  {eligibleToSend.length} win-back WhatsApp messages were sent via the Twilio Edge Function, logged in the offers database, and entered into the 14-day anti-spam cooldown.
                </p>
                <button
                  onClick={() => setIsBatchOpen(false)}
                  className="py-3 px-6 rounded-xl bg-stone-800 hover:bg-stone-750 text-white font-bold text-xs cursor-pointer"
                >
                  Close Batch Queue
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      {/* Delete Customer Confirmation Modal */}
      <DeleteCustomerModal
        isOpen={Boolean(customerToDelete)}
        customer={customerToDelete}
        onClose={() => setCustomerToDelete(null)}
        onCustomerDeleted={handleCustomerDeleted}
      />
    </div>
  );
};
