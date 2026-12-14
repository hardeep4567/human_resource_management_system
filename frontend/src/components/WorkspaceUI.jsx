import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Check, Download, FileText, MoreHorizontal, Plus, X, XCircle } from 'lucide-react';
import PasswordInput from './PasswordInput';

const errorMessage = (error) => error?.response?.data?.detail
  || error?.response?.data?.message
  || error?.message
  || 'Something went wrong. Please try again.';

export function NavLink({ id, label, icon: Icon, active }) {
  const navigate = useNavigate();
  const current = active === id || (id === 'overview' && active === '');

  return <button className={`nav-link ${current ? 'active' : ''}`} onClick={() => navigate(id === 'overview' ? '/' : `/${id}`)}>
    <Icon size={18}/><span>{label}</span>{id === 'leave' && <span className="nav-count">3</span>}
  </button>;
}

export function PageHeading({ eyebrow, title, subtitle, action }) {
  return <div className="page-heading">
    <div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
    {action}
  </div>;
}

export function MetricCard({ label, value, note, icon: Icon, tone, loading }) {
  return <div className="metric-card">
    <div className={`metric-icon ${tone}`}><Icon size={18}/></div>
    <div className="metric-content"><span>{label}</span><strong>{loading ? <span className="skeleton short"/> : value}</strong><small>{note}</small></div>
    <button className="metric-more" aria-label={`${label} details`}><MoreHorizontal size={18}/></button>
  </div>;
}

export function StatusItem({ title, detail }) {
  return <div className="status-item">
    <span className="status-icon"><Check size={14}/></span><div><b>{title}</b><small>{detail}</small></div><span className="status-dot"/>
  </div>;
}

export function DataPage({ title, eyebrow, description, actionLabel, onAction, loading, error, children, empty, emptyIcon: EmptyIcon = FileText }) {
  return <>
    <PageHeading eyebrow={eyebrow} title={title} subtitle={description} action={actionLabel && <button className="primary-button" onClick={onAction}><Plus size={17}/>{actionLabel}</button>}/>
    <section className="panel data-panel">
      <div className="data-toolbar">
        <div className="data-heading"><h2>{title}</h2><span className="count-chip">{loading ? '…' : children?.props?.count ?? ''}</span></div>
        <div className="toolbar-actions">
          <button className="secondary-button compact" onClick={() => window.location.reload()}><Activity size={15}/> Refresh</button>
          <button className="secondary-button compact" onClick={() => window.print()}><Download size={15}/> Export</button>
        </div>
      </div>
      {error && <div className="inline-error"><XCircle size={16}/><div><b>Couldn’t load this section</b><span>{error}</span></div></div>}
      {loading ? <div className="loading-state"><span className="spinner dark-spinner"/> Loading your workspace data…</div> : children}
      {!loading && !error && !children?.props?.hasRows && empty && <div className="empty-state">
        <div className="empty-illustration"><EmptyIcon size={25}/></div><h3>{empty.title}</h3><p>{empty.text}</p>
        {onAction && actionLabel && <button className="secondary-button" onClick={onAction}><Plus size={15}/> {actionLabel}</button>}
      </div>}
    </section>
  </>;
}

export function DataTable({ columns, rows }) {
  return <div className="table-scroll"><table><thead><tr>{columns.map((column) => <th key={column.key}>{column.label}</th>)}</tr></thead><tbody>
    {rows.map((row, index) => <tr key={row.id || row._id || index}>{columns.map((column) => <td key={column.key}>{column.render ? column.render(row) : (row[column.key] ?? '—')}</td>)}</tr>)}
  </tbody></table></div>;
}

export function StatusBadge({ value }) {
  const status = String(value || 'Active');
  const type = /pending|review/i.test(status) ? 'pending' : /reject|declin|inactive/i.test(status) ? 'rejected' : /paid|approved|active|complete|present/i.test(status) ? 'approved' : 'neutral';

  return <span className={`badge ${type}`}><i/>{status}</span>;
}

export function FormModal({ title, description, fields, onClose, onSubmit, submitLabel = 'Save changes' }) {
  const [values, setValues] = useState(Object.fromEntries(fields.map((field) => [field.name, field.defaultValue || ''])));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSubmit(values);
      onClose();
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setBusy(false);
    }
  };

  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="modal-card">
      <button className="modal-close icon-button" onClick={onClose} aria-label="Close"><X size={19}/></button>
      <div className="eyebrow">WORKSPACE ACTION</div><h2>{title}</h2><p>{description}</p>
      <form className="modal-form" onSubmit={submit}>
        {fields.map((field) => <label key={field.name}>{field.label}
          {field.type === 'textarea'
            ? <textarea required={field.required !== false} rows="4" placeholder={field.placeholder} value={values[field.name]} onChange={(event) => setValues({ ...values, [field.name]: event.target.value })}/>
            : field.type === 'select'
              ? <select required={field.required !== false} value={values[field.name]} onChange={(event) => setValues({ ...values, [field.name]: event.target.value })}><option value="">Select {field.label.toLowerCase()}</option>{field.options.map((option) => <option key={option.value || option} value={option.value || option}>{option.label || option}</option>)}</select>
              : field.type === 'password'
                ? <PasswordInput required={field.required !== false} placeholder={field.placeholder} value={values[field.name]} onChange={(event) => setValues({ ...values, [field.name]: event.target.value })}/>
              : <input required={field.required !== false} type={field.type || 'text'} placeholder={field.placeholder} value={values[field.name]} onChange={(event) => setValues({ ...values, [field.name]: event.target.value })}/>}
        </label>)}
        {error && <div className="form-error"><XCircle size={15}/>{error}</div>}
        <div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button disabled={busy} className="primary-button">{busy && <span className="spinner"/>}{submitLabel}</button></div>
      </form>
    </section>
  </div>;
}
