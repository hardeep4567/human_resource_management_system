import { useState } from 'react';
import { Wallet } from 'lucide-react';
import * as api from '../services/api';
import useResource from '../hooks/useResource';
import { DataPage, DataTable, FormModal, StatusBadge } from '../components/WorkspaceUI';
import { money, getName } from '../utils/hrms';
import { initials } from '../utils/format';

export default function PayrollPage({ ctx }) {
  const resource = useResource(api.getPayrollRecords, []); const [modal, setModal] = useState(false); const rows = resource.items.filter((r) => `${getName(r)} ${r.status || ''} ${r.pay_period || r.period || ''}`.toLowerCase().includes(ctx.search.toLowerCase()));
  const columns = [{ key: 'person', label: 'TEAM MEMBER', render: (r) => <div className="person-cell"><span className="avatar table-avatar">{initials(getName(r))}</span><span><b>{getName(r)}</b><small>{r.employee_id || r.email || 'Payroll record'}</small></span></div> }, { key: 'period', label: 'PAY PERIOD', render: (r) => r.pay_period || r.period || r.month || '—' }, { key: 'salary', label: 'NET PAY', render: (r) => <b className="pay-amount">{money(r.net_salary ?? r.net_pay ?? r.amount ?? r.salary)}</b> }, { key: 'paid_at', label: 'PAY DATE', render: (r) => r.paid_at || r.pay_date ? new Date(r.paid_at || r.pay_date).toLocaleDateString() : '—' }, { key: 'status', label: 'STATUS', render: (r) => <StatusBadge value={r.status || 'Processed'}/> }];
  return <><DataPage eyebrow="PEOPLE, PAID WELL" title="Payroll" description="A clear view of payroll records and pay runs." actionLabel="Create payroll record" onAction={() => setModal(true)} loading={resource.loading} error={resource.error} empty={{ title: 'No payroll records yet', text: 'Your payroll history will appear here when it is ready.' }} emptyIcon={Wallet}><DataTable columns={columns} rows={rows} count={rows.length} hasRows={rows.length > 0}/></DataPage>{modal && <FormModal title="Create payroll record" description="Add a payroll entry for a team member." onClose={() => setModal(false)} onSubmit={async (v) => { await api.createPayroll(v); await resource.refresh(); ctx.notify('Payroll record created.'); }} fields={[{ name: 'employee_id', label: 'Employee ID', placeholder: 'Employee ID' }, { name: 'amount', label: 'Net pay (INR)', type: 'number', placeholder: '85000' }, { name: 'pay_period', label: 'Pay period', placeholder: 'e.g. June 2025' }, { name: 'pay_date', label: 'Pay date', type: 'date' }]}/>}</>;
}
