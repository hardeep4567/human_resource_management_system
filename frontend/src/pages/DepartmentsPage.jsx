import { useState } from 'react';
import { BriefcaseBusiness, Users, X } from 'lucide-react';
import * as api from '../services/api';
import useResource from '../hooks/useResource';
import { DataPage, DataTable, FormModal, StatusBadge } from '../components/WorkspaceUI';
import { initials } from '../utils/format';
import ProfileAvatar from '../components/ProfileAvatar';

export default function DepartmentsPage({ ctx }) {
  const resource = useResource(api.getDepartments, []);
  const [modal, setModal] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const rows = resource.items.filter((department) => (
    `${department.name || department.department_name || ''} ${department.description || ''} ${(department.members || []).map((member) => `${member.name} ${member.email} ${member.designation}`).join(' ')}`
      .toLowerCase()
      .includes(ctx.search.toLowerCase())
  ));
  const columns = [
    {
      key: 'name',
      label: 'DEPARTMENT',
      render: (department) => <div className="department-cell">
        <span className="department-mark">{initials(department.name || department.department_name || 'D')}</span>
        <span><b>{department.name || department.department_name || 'Department'}</b><small>{department.description || `A team at ${ctx.workspaceName || 'Northstar Studio'}`}</small></span>
      </div>,
    },
    {
      key: 'manager',
      label: 'TEAM LEAD',
      render: (department) => department.manager || department.manager_name || '—',
    },
    {
      key: 'members',
      label: 'TEAM SIZE',
      render: (department) => <div className="department-member-count">
        <span className="member-count"><Users size={14}/>{department.employee_count ?? department.members?.length ?? 0} members</span>
        <button type="button" className="text-button" onClick={() => setSelectedDepartment(department)}>View members</button>
      </div>,
    },
    {
      key: 'status',
      label: 'STATUS',
      render: (department) => <StatusBadge value={department.status || 'Active'}/>,
    },
  ];

  return <>
    <DataPage
      eyebrow="ORGANIZATION"
      title="Departments"
      description="Organize your people around the work they do."
      actionLabel="New department"
      onAction={() => setModal(true)}
      loading={resource.loading}
      error={resource.error}
      empty={{ title: 'No departments yet', text: 'Create departments to give your team a little more structure.' }}
      emptyIcon={BriefcaseBusiness}
    >
      <DataTable columns={columns} rows={rows} count={rows.length} hasRows={rows.length > 0}/>
    </DataPage>
    {modal && <FormModal
      title="Create a department"
      description="Give a team a name and a little context."
      onClose={() => setModal(false)}
      onSubmit={async (values) => {
        await api.createDepartment(values);
        await resource.refresh();
        ctx.notify('Department created.');
      }}
      fields={[
        { name: 'name', label: 'Department name', placeholder: 'e.g. Product & Design' },
        { name: 'description', label: 'Description', type: 'textarea', required: false, placeholder: 'What does this team focus on?' },
        { name: 'manager', label: 'Team lead', required: false, placeholder: 'Team lead name' },
      ]}
    />}
    {selectedDepartment && <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && setSelectedDepartment(null)}
    >
      <section className="modal-card department-members-modal" role="dialog" aria-modal="true" aria-labelledby="department-members-title">
        <button type="button" className="modal-close icon-button" onClick={() => setSelectedDepartment(null)} aria-label="Close member list"><X size={19}/></button>
        <div className="eyebrow">DEPARTMENT MEMBERS</div>
        <h2 id="department-members-title">{selectedDepartment.name}</h2>
        <p>{selectedDepartment.members?.length || 0} members assigned to this department.</p>
        {selectedDepartment.members?.length
          ? <div className="department-member-list">{selectedDepartment.members.map((member) => <div className="department-member" key={member.id}>
            <ProfileAvatar className="avatar mini-avatar" name={member.name} photoUrl={member.photoUrl}/>
            <span className="department-member-details">
              <b>{member.name}</b>
              <small>{[member.designation, member.email || member.loginId].filter(Boolean).join(' · ') || 'Team member'}</small>
            </span>
            <StatusBadge value={member.isActive ? 'Active' : 'Inactive'}/>
          </div>)}</div>
          : <div className="empty-note"><span className="empty-icon"><Users size={18}/></span><div><b>No members yet</b><p>Employees assigned to this department will appear here.</p></div></div>}
      </section>
    </div>}
  </>;
}
