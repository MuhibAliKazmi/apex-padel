import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { api, fmtDateTime, fmtMoney } from '../../lib/api';
import type { CustomerAdmin } from '../../lib/types';
import { useAuth } from '../../lib/auth';

export function AdminCustomers() {
  const { user } = useAuth();
  const [items, setItems] = useState<CustomerAdmin[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  function load(p = page, q = query) {
    api.admin
      .customers(p, 20)
      .then((res) => {
        setItems(q ? res.items.filter((c) => (c.firstName + c.lastName + c.email).toLowerCase().includes(q.toLowerCase())) : res.items);
        setTotal(res.total);
        setPage(p);
      })
      .catch((e) => setError(e.message));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function toggleActive(c: CustomerAdmin) {
    if (c.id === user?.id) {
      setError("You can't deactivate your own account.");
      return;
    }
    setBusyId(c.id);
    setError('');
    try {
      await api.admin.updateCustomer(c.id, { isActive: !c.isActive });
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId('');
    }
  }

  async function setRole(c: CustomerAdmin, role: string) {
    if (c.id === user?.id) {
      setError("You can't change your own role.");
      return;
    }
    setBusyId(c.id);
    setError('');
    try {
      await api.admin.updateCustomer(c.id, { role });
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId('');
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative">
          <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-500" />
          <input
            className="input pl-9 sm:w-72"
            placeholder="Search name or email"
            aria-label="Search customers"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              load(1, e.target.value);
            }}
          />
        </div>
        <p className="text-slate-400">{total} customers</p>
      </div>

      {error && <p className="mt-4 rounded-lg border border-rose-800/60 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</p>}

      <div className="card mt-5 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-800 text-xs uppercase tracking-wide text-slate-500">
              <th className="px-5 py-3">Customer</th>
              <th className="px-5 py-3">Contact</th>
              <th className="px-5 py-3">Role</th>
              <th className="px-5 py-3">Bookings</th>
              <th className="px-5 py-3">Spent</th>
              <th className="px-5 py-3">Joined</th>
              <th className="px-5 py-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {items.map((c) => (
              <tr key={c.id} className="hover:bg-surface-3/40">
                <td className="px-5 py-3 font-semibold text-white">
                  {c.firstName} {c.lastName}
                  {c.id === user?.id && <span className="chip ml-2 border border-slate-700 text-slate-400">you</span>}
                </td>
                <td className="px-5 py-3 text-slate-400">
                  {c.email}
                  {c.phone && <span className="block text-xs text-slate-600">{c.phone}</span>}
                </td>
                <td className="px-5 py-3">
                  {c.id === user?.id ? (
                    <span className="chip border border-slate-700 text-slate-400">{c.role}</span>
                  ) : (
                    <select
                      className="input w-36 px-2 py-1 text-xs"
                      value={c.role}
                      disabled={busyId === c.id}
                      onChange={(e) => setRole(c, e.target.value)}
                    >
                      <option value="CUSTOMER">Customer</option>
                      <option value="STAFF">Staff</option>
                      <option value="SUPER_ADMIN">Super admin</option>
                    </select>
                  )}
                </td>
                <td className="px-5 py-3 text-slate-300">{c.bookingCount ?? 0}</td>
                <td className="px-5 py-3 text-slate-300">{c.totalSpent ? fmtMoney(c.totalSpent) : '—'}</td>
                <td className="px-5 py-3 text-slate-500">{fmtDateTime(c.createdAt)}</td>
                <td className="px-5 py-3 text-right">
                  <button
                    className={c.isActive ? 'chip bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 cursor-pointer' : 'chip bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 cursor-pointer'}
                    onClick={() => toggleActive(c)}
                    disabled={busyId === c.id}
                  >
                    {c.isActive ? 'Active' : 'Deactivated'}
                  </button>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-slate-600">No customers found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <button className="btn-outline" disabled={page <= 1} onClick={() => load(page - 1)}>
          Previous
        </button>
        <p className="text-slate-400">Page {page} of {Math.max(1, Math.ceil(total / 20))}</p>
        <button className="btn-outline" disabled={page * 20 >= total} onClick={() => load(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}