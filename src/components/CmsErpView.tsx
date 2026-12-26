import { useState } from 'react';
import { Plus } from 'lucide-react';
import type {
  ApprovalRequest,
  BillingRecord,
  CmsItem,
  ErpItem,
} from '../types';

interface CmsErpViewProps {
  cmsItems: CmsItem[];
  erpItems: ErpItem[];
  billingRecords: BillingRecord[];
  onAddCmsItem: (item: CmsItem) => void;
  onUpdateErpQty: (id: string, delta: number) => void;
  onQueueApproval: (req: Omit<ApprovalRequest, 'id' | 'status' | 'createdAt'>) => void;
}

type ConsoleTab = 'cms' | 'erp' | 'billing';

export function CmsErpView({
  cmsItems,
  erpItems,
  billingRecords,
  onAddCmsItem,
  onUpdateErpQty,
  onQueueApproval,
}: CmsErpViewProps) {
  const [tab, setTab] = useState<ConsoleTab>('cms');
  const [notice, setNotice] = useState<string | null>(null);

  // CMS create form
  const [title, setTitle] = useState('');
  const [type, setType] = useState<CmsItem['type']>('banner');
  const [content, setContent] = useState('');

  // Billing filter
  const [churnFilter, setChurnFilter] = useState<'all' | 'high' | 'due'>('all');

  const filteredBilling = billingRecords.filter((b) => {
    if (churnFilter === 'high') return b.churnRisk === 'high';
    if (churnFilter === 'due') return b.status === 'due' || b.status === 'overdue';
    return true;
  });

  const totalPendingNpr = billingRecords
    .filter((b) => b.status === 'due' || b.status === 'overdue')
    .reduce((acc, b) => acc + b.amountNpr, 0);

  return (
    <div className="fixed inset-0 top-[56px] z-10 overflow-y-auto bg-[#050A14] pb-44 hud-scroll">
      <div className="mx-auto max-w-[1280px] px-5 py-6 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-400/15 pb-5">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50">
              CMS, ERP & Billing Console
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Built-in business records accessed by CMO, COO, and CFO sub-agents
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-slate-400/15 bg-[#080f1d] p-1">
            {(
              [
                ['cms', `CMS Content (${cmsItems.length})`],
                ['erp', `ERP Inventory (${erpItems.length})`],
                ['billing', `Billing & Churn (${billingRecords.length})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  tab === id
                    ? 'bg-cyan-500/20 text-cyan-200'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {notice && (
          <div className="mt-4 rounded-lg border border-cyan-500/40 bg-cyan-950/30 px-4 py-2.5 text-xs text-cyan-100">
            {notice}
          </div>
        )}

        {/* TAB 1: CMS CONTENT */}
        {tab === 'cms' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            <div className="lg:col-span-8 space-y-3">
              {cmsItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-slate-400/15 bg-[#080f1d] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] text-slate-400 capitalize">
                        {item.type} · <span className="font-mono">{item.slug}</span> · Updated{' '}
                        {item.updatedAt} by {item.updatedBy}
                      </div>
                      <h2 className="mt-1 font-display text-sm font-semibold text-slate-100">
                        {item.title}
                      </h2>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-medium ${
                          item.status === 'published' ? 'text-cyan-300' : 'text-amber-300'
                        }`}
                      >
                        {item.status === 'published' ? 'Published' : 'Draft'}
                      </span>
                      {item.status === 'draft' && (
                        <button
                          type="button"
                          onClick={() => {
                            onQueueApproval({
                              title: `Publish CMS ${item.type}: ${item.title}`,
                              agentId: 'AG-62',
                              chiefId: 'cmo',
                              tool: 'cms',
                              riskLevel: 'medium',
                              description: `Publish "${item.title}" live to ${item.slug}.`,
                              impact: 'Visible immediately to all website visitors.',
                              actionType: 'publish_cms',
                              payload: { cmsItemId: item.id, status: 'published' },
                            });
                            setNotice(`Queued "${item.title}" in Approvals before publishing live.`);
                          }}
                          className="rounded border border-cyan-400/50 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/25"
                        >
                          Request Publish
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">{item.content}</p>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!title.trim() || !content.trim()) return;
                const slug = `/${type}s/${title
                  .trim()
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, '-')
                  .slice(0, 32)}`;
                onAddCmsItem({
                  id: `cms-${Date.now()}`,
                  type,
                  title: title.trim(),
                  slug,
                  content: content.trim(),
                  status: 'draft',
                  updatedAt: new Date().toTimeString().slice(0, 5),
                  updatedBy: 'Operator / CMO Agent',
                });
                setTitle('');
                setContent('');
                setNotice('Saved as draft. Submit for approval to publish live.');
              }}
              className="lg:col-span-4 rounded-lg border border-slate-400/15 bg-[#080f1d] p-5 space-y-3"
            >
              <h2 className="font-display text-sm font-semibold text-slate-100">
                Create CMS Draft
              </h2>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as CmsItem['type'])}
                className="h-9 w-full rounded border border-slate-400/20 bg-slate-900/70 px-2.5 text-xs text-slate-100"
              >
                <option value="banner">Outage Banner</option>
                <option value="promo">Promo Offer</option>
                <option value="page">Status / Landing Page</option>
              </select>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Headline"
                className="h-9 w-full rounded border border-slate-400/20 bg-slate-900/70 px-3 text-xs text-slate-100"
              />
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={4}
                placeholder="Content shown to customers…"
                className="w-full rounded border border-slate-400/20 bg-slate-900/70 p-2.5 text-xs text-slate-100"
              />
              <button
                type="submit"
                disabled={!title.trim() || !content.trim()}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Save Draft
              </button>
            </form>
          </div>
        )}

        {/* TAB 2: ERP INVENTORY & PURCHASE ORDERS */}
        {tab === 'erp' && (
          <div className="mt-6 overflow-x-auto rounded-lg border border-slate-400/15 bg-[#080f1d]">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-400/15 text-[11px] text-slate-400">
                  <th className="py-3 px-4 font-medium">SKU</th>
                  <th className="py-3 px-4 font-medium">Item</th>
                  <th className="py-3 px-4 font-medium">Warehouse</th>
                  <th className="py-3 px-4 text-right font-medium">Stock</th>
                  <th className="py-3 px-4 text-right font-medium">Reorder At</th>
                  <th className="py-3 px-4 text-right font-medium">Unit Cost</th>
                  <th className="py-3 px-4 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-400/10">
                {erpItems.map((item) => {
                  const low = item.quantity < item.reorderLevel;
                  const orderQty = Math.max(50, item.reorderLevel - item.quantity + 100);
                  return (
                    <tr key={item.id} className="hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap">
                        {item.sku}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-100">
                        {item.name}
                        <div className="text-[11px] font-normal text-slate-400">
                          {item.category} · PO: {item.poStatus.replace('_', ' ')}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-300">{item.location}</td>
                      <td
                        className={`py-3 px-4 text-right font-mono tabular-nums font-semibold ${
                          low ? 'text-amber-300' : 'text-cyan-300'
                        }`}
                      >
                        {item.quantity}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-400">
                        {item.reorderLevel}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-300 whitespace-nowrap">
                        NPR {item.unitCostNpr.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onUpdateErpQty(item.id, -1)}
                            className="rounded border border-slate-400/20 px-2 py-0.5 text-slate-300 hover:bg-slate-800"
                          >
                            -1
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateErpQty(item.id, 10)}
                            className="rounded border border-slate-400/20 px-2 py-0.5 text-slate-300 hover:bg-slate-800"
                          >
                            +10
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onQueueApproval({
                                title: `Approve PO: ${orderQty} × ${item.name}`,
                                agentId: 'AG-83',
                                chiefId: 'cfo',
                                tool: 'erp',
                                riskLevel: 'medium',
                                description: `Order ${orderQty} units of ${item.sku} for ${item.location}.`,
                                impact: `Estimated PO value NPR ${(orderQty * item.unitCostNpr).toLocaleString()}.`,
                                actionType: 'approve_po',
                                payload: {
                                  erpItemId: item.id,
                                  sku: item.sku,
                                  orderQty,
                                  totalNpr: orderQty * item.unitCostNpr,
                                },
                              });
                              setNotice(`PO for ${orderQty} × ${item.sku} queued in Approvals.`);
                            }}
                            className="rounded border border-cyan-400/50 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/25"
                          >
                            Draft PO
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 3: BILLING & CHURN */}
        {tab === 'billing' && (
          <div className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-300 tabular-nums">
                Pending & overdue receivables:{' '}
                <strong className="font-mono text-amber-300">
                  NPR {totalPendingNpr.toLocaleString()}
                </strong>
              </div>
              <div className="flex items-center gap-1 rounded-lg border border-slate-400/15 bg-[#080f1d] p-1">
                {(['all', 'high', 'due'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setChurnFilter(f)}
                    className={`rounded-md px-3 py-1 text-[11px] font-medium ${
                      churnFilter === f
                        ? 'bg-cyan-500/20 text-cyan-200'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {f === 'all' ? 'All Accounts' : f === 'high' ? 'High Churn Risk' : 'Due / Overdue'}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-400/15 bg-[#080f1d]">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-400/15 text-[11px] text-slate-400">
                    <th className="py-3 px-4 font-medium">Account</th>
                    <th className="py-3 px-4 font-medium">Customer & Plan</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium">Churn Risk</th>
                    <th className="py-3 px-4 text-right font-medium">Amount</th>
                    <th className="py-3 px-4 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-400/10">
                  {filteredBilling.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap">
                        {rec.accountCode}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-100">{rec.customerName}</div>
                        <div className="text-[11px] text-slate-400">
                          {rec.planName} · {rec.note}
                        </div>
                      </td>
                      <td className="py-3 px-4 capitalize text-slate-200">{rec.status}</td>
                      <td
                        className={`py-3 px-4 font-medium capitalize ${
                          rec.churnRisk === 'high'
                            ? 'text-red-300'
                            : rec.churnRisk === 'medium'
                              ? 'text-amber-300'
                              : 'text-cyan-300'
                        }`}
                      >
                        {rec.churnRisk}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-100 whitespace-nowrap">
                        NPR {rec.amountNpr.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            const credit = Math.round(rec.amountNpr * 0.15);
                            onQueueApproval({
                              title: `Issue 15% SLA Retention Credit (${rec.customerName})`,
                              agentId: 'AG-77',
                              chiefId: 'cfo',
                              tool: 'billing',
                              riskLevel: 'high',
                              description: `Apply a retention/SLA credit of NPR ${credit.toLocaleString()} to ${rec.accountCode}.`,
                              impact: 'Reduces invoice balance and lowers churn probability.',
                              actionType: 'issue_sla_refund',
                              zoneId: rec.zoneId,
                              payload: { billingId: rec.id, creditNpr: credit },
                            });
                            setNotice(`SLA credit for ${rec.customerName} queued in Approvals.`);
                          }}
                          className="rounded border border-amber-400/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/20"
                        >
                          Propose Credit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
