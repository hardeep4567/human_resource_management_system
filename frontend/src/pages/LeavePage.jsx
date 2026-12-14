import { useEffect, useState } from 'react';
import { CalendarDays, Check, X } from 'lucide-react';
import * as api from '../services/api';
import useResource from '../hooks/useResource';
import { DataPage, DataTable, FormModal, StatusBadge } from '../components/WorkspaceUI';
import { errMsg, getName, getId } from '../utils/hrms';
import { initials } from '../utils/format';

const leaveLabels = { sick: 'Sick leave', casual: 'Casual leave', paid: 'Paid leave' };
const leaveOptions = [
  { value: 'paid', label: 'Paid leave' },
  { value: 'sick', label: 'Sick leave' },
  { value: 'casual', label: 'Casual leave' },
];

function employeeName(row) {
  const profile = row.employeeId;
  const account = profile?.User;
  return account?.name
    || [profile?.firstName, profile?.lastName].filter(Boolean).join(' ')
    || getName(row);
}

function displayDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toISOString().slice(0, 10);
}

function leaveDays(row) {
  if (Number.isFinite(Number(row.days || row.duration))) return Number(row.days || row.duration);
  const start = new Date(row.startDate);
  const end = new Date(row.endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return null;
  return Math.floor((Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate())
    - Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate())) / 86400000) + 1;
}

export default function LeavePage({ isAdmin, ctx }) {
  const loader = isAdmin ? api.getAllLeaves : api.getMyLeaves;
  const resource = useResource(loader, [isAdmin]);
  const [modal, setModal] = useState(false);
  const [pending, setPending] = useState('');
  const [balance, setBalance] = useState(null);
  const [balanceError, setBalanceError] = useState('');

  useEffect(() => {
    if (isAdmin) return undefined;
    let active = true;
    api.getLeaveBalance()
      .then((result) => {
        if (!result?.data) throw new Error('The server did not return leave balance details.');
        if (active) setBalance(result.data);
      })
      .catch((error) => {
        if (active) setBalanceError(errMsg(error));
      });
    return () => { active = false; };
  }, [isAdmin]);

  const rows = resource.items.filter((row) => {
    const type = leaveLabels[row.leaveType] || row.leave_type || row.type || '';
    return `${employeeName(row)} ${type} ${row.status || ''}`
      .toLowerCase()
      .includes(ctx.search.toLowerCase());
  });
  const update = async (id, status) => {
    setPending(String(id));
    try {
      await api.updateLeaveStatus(id, status);
      await resource.refresh();
      ctx.notify(`Request ${status}.`);
    } catch (error) {
      ctx.notify(errMsg(error));
    } finally {
      setPending('');
    }
  };
  const columns = [
    ...(isAdmin ? [{
      key: 'person',
      label: 'TEAM MEMBER',
      render: (row) => <div className="person-cell"><span className="avatar table-avatar">{initials(employeeName(row))}</span><span><b>{employeeName(row)}</b><small>{row.employeeId?.User?.email || row.email || 'Team member'}</small></span></div>,
    }] : []),
    {
      key: 'leaveType',
      label: 'TYPE',
      render: (row) => <span className="type-label"><span className="type-dot"/>{leaveLabels[row.leaveType] || row.leave_type || row.type || 'Time off'}</span>,
    },
    {
      key: 'dates',
      label: 'DATES',
      render: (row) => <span>{displayDate(row.startDate || row.start_date)} <span className="date-to">→</span> {displayDate(row.endDate || row.end_date)}</span>,
    },
    {
      key: 'days',
      label: 'DURATION',
      render: (row) => {
        const days = leaveDays(row);
        return days === null ? '—' : `${days} day${days === 1 ? '' : 's'}`;
      },
    },
    { key: 'status', label: 'STATUS', render: (row) => <StatusBadge value={row.status || 'Pending'}/> },
    ...(isAdmin ? [{
      key: 'actions',
      label: 'ACTION',
      render: (row) => /pending/i.test(row.status || 'pending')
        ? <div className="table-actions">
          <button disabled={pending === String(getId(row))} title="Approve" className="row-action approve-action" onClick={() => update(getId(row), 'approved')}><Check size={15}/></button>
          <button disabled={pending === String(getId(row))} title="Decline" className="row-action decline-action" onClick={() => update(getId(row), 'rejected')}><X size={15}/></button>
        </div>
        : '—',
    }] : []),
  ];

  return <>
    {!isAdmin && balanceError && <div className="inline-error">{balanceError}</div>}
    {!isAdmin && balance && <section className="leave-balance panel">
      <div className="leave-balance-heading">
        <div><h2>Annual leave balance</h2><p>{displayDate(balance.periodStart)} – {displayDate(balance.periodEnd)} · anniversary year</p></div>
        {!balance.active && <span className="balance-unconfigured">Allowances not configured</span>}
      </div>
      <div className="leave-balance-grid">
        {leaveOptions.map(({ value, label }) => <div className="leave-balance-item" key={value}>
          <span>{label}</span>
          <strong>{balance.active ? `${balance.remaining[value]} left` : 'Not set'}</strong>
          {balance.active && <small>{balance.used[value]} of {balance.quotas[value]} days reserved</small>}
        </div>)}
      </div>
    </section>}
    <DataPage
      eyebrow="TIME WELL SPENT"
      title="Time off"
      description={isAdmin ? 'Review requests and help your team take the time they need.' : 'Plan a little breathing room and see your time-off requests.'}
      actionLabel="Request time off"
      onAction={() => setModal(true)}
      loading={resource.loading}
      error={resource.error}
      empty={{ title: 'No time-off requests', text: 'When a request is submitted, you’ll find it here.' }}
      emptyIcon={CalendarDays}
    >
      <DataTable columns={columns} rows={rows} count={rows.length} hasRows={rows.length > 0}/>
    </DataPage>
    {modal && <FormModal
      title="Request time off"
      description="Your request will be sent to your people team for review."
      onClose={() => setModal(false)}
      onSubmit={async (values) => {
        await api.applyLeave(values);
        await resource.refresh();
        if (!isAdmin) {
          const result = await api.getLeaveBalance();
          setBalance(result.data);
        }
        ctx.notify('Time-off request submitted.');
      }}
      submitLabel="Submit request"
      fields={[
        { name: 'leave_type', label: 'Type of time off', type: 'select', options: leaveOptions },
        { name: 'start_date', label: 'First day', type: 'date' },
        { name: 'end_date', label: 'Last day', type: 'date' },
        { name: 'reason', label: 'A note for your manager', type: 'textarea', required: false, placeholder: 'Add a little context (optional)' },
      ]}
    />}
  </>;
}
