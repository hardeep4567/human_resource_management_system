import { useState } from 'react';
import { BriefcaseBusiness, Users } from 'lucide-react';
import * as api from '../services/api';
import useResource from '../hooks/useResource';
import { DataPage, DataTable, FormModal, StatusBadge } from '../components/WorkspaceUI';
import { initials } from '../utils/format';

export default function DepartmentsPage({ ctx }) {
  const resource = useResource(api.getDepartments, []); const [modal, setModal] = useState(false); const rows = resource.items.filter((r) => `${r.name || r.department_name || ''} ${r.description || ''}`.toLowerCase().includes(ctx.search.toLowerCase()));
  const columns = [{ key: 'name', label: 'DEPARTMENT', render: (r) => <div className="department-cell"><span className="department-mark">{initials(r.name || r.department_name || 'D')}</span><span><b>{r.name || r.department_name || 'Department'}</b><small>{r.description || 'A team at Northstar Studio'}</small></span></div> }, { key: 'manager', label: 'TEAM LEAD', render: (r) => r.manager || r.manager_name || '—' }, { key: 'employee_count', label: 'TEAM SIZE', render: (r) => <span className="member-count"><Users size={14}/>{r.employee_count ?? r.employees_count ?? '—'} members</span> }, { key: 'status', label: 'STATUS', render: (r) => <StatusBadge value={r.status || 'Active'}/> }];
  return <><DataPage eyebrow="ORGANIZATION" title="Departments" description="Organize your people around the work they do." actionLabel="New department" onAction={() => setModal(true)} loading={resource.loading} error={resource.error} empty={{ title: 'No departments yet', text: 'Create departments to give your team a little more structure.' }} emptyIcon={BriefcaseBusiness}><DataTable columns={columns} rows={rows} count={rows.length} hasRows={rows.length > 0}/></DataPage>{modal && <FormModal title="Create a department" description="Give a team a name and a little context." onClose={() => setModal(false)} onSubmit={async (v) => { await api.createDepartment(v); await resource.refresh(); ctx.notify('Department created.'); }} fields={[{ name: 'name', label: 'Department name', placeholder: 'e.g. Product & Design' }, { name: 'description', label: 'Description', type: 'textarea', required: false, placeholder: 'What does this team focus on?' }, { name: 'manager', label: 'Team lead', required: false, placeholder: 'Team lead name' }]}/>}</>;
}
