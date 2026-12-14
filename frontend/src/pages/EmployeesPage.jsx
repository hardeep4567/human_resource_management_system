import { useCallback, useState } from 'react';
import { Pencil, Trash2, Users } from 'lucide-react';
import * as api from '../services/api';
import useResource from '../hooks/useResource';
import { DataPage, DataTable, FormModal, StatusBadge } from '../components/WorkspaceUI';
import { errMsg, getName, toArray } from '../utils/hrms';
import ProfileAvatar from '../components/ProfileAvatar';
import ProfilePhotoUpload from '../components/ProfilePhotoUpload';

const dateInputValue = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
};

export default function EmployeesPage({ ctx, canSetSalary = false, canManageEmployees = false }) {
  const loadPeople = useCallback(async () => {
    const [employeeAccounts, hrAccounts, employeeProfiles] = await Promise.all([
      api.getEmployeeAccounts(),
      api.getHRAccounts(),
      api.getEmployees(),
    ]);
    const profilesByUserId = new Map(toArray(employeeProfiles)
      .filter((profile) => profile.User)
      .map((profile) => [String(profile.User._id || profile.User), profile]));
    const employees = toArray(employeeAccounts).map((employee) => {
      const profile = profilesByUserId.get(String(employee._id));
      const department = profile?.Department;
      return {
        ...employee,
        department: department?.name || department || 'Not assigned',
        departmentId: department?._id || (typeof department === 'string' ? department : ''),
        firstName: profile?.firstName || '',
        lastName: profile?.lastName || '',
        salary: profile?.salary ?? '',
      };
    });

    return [...employees, ...toArray(hrAccounts).map((account) => ({ ...account, department: '—' }))];
  }, []);
  const resource = useResource(loadPeople, [loadPeople]);
  const departmentsResource = useResource(api.getDepartments, []);
  const [modal, setModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [actionError, setActionError] = useState('');
  const search = ctx.search.toLowerCase();
  const employees = resource.items.filter((employee) => [
    getName(employee),
    employee.loginId,
    employee.email,
    employee.designation,
    employee.profileRole,
    employee.department,
  ].filter(Boolean).join(' ').toLowerCase().includes(search));

  const closeModal = () => {
    setModal(false);
    setEditingEmployee(null);
  };

  const create = async (values) => {
    await api.createEmployeeAccount(values);
    await resource.refresh();
    ctx.notify('Team member added successfully.');
  };

  const update = async (values) => {
    await api.updateEmployeeAccount(editingEmployee._id, values);
    await resource.refresh();
    ctx.notify('Employee updated successfully.');
  };

  const deleteEmployee = async (employee) => {
    const confirmed = window.confirm(
      `Permanently delete ${getName(employee)} and their attendance, leave, and payroll history? This cannot be undone.`
    );
    if (!confirmed) return;

    setActionError('');
    try {
      await api.deleteEmployeeAccount(employee._id);
      await resource.refresh();
      ctx.notify('Employee and related records deleted.');
    } catch (error) {
      setActionError(errMsg(error));
    }
  };

  const employeeFields = [
    { name: 'loginId', label: 'Employee ID', placeholder: 'e.g. EMP001', defaultValue: editingEmployee?.loginId },
    { name: 'name', label: 'Full name', placeholder: 'e.g. Olivia Rhye', defaultValue: editingEmployee ? getName(editingEmployee) : '' },
    { name: 'email', label: 'Work email', type: 'email', required: false, placeholder: 'olivia@company.com', defaultValue: editingEmployee?.email },
    {
      name: 'password',
      label: editingEmployee ? 'New password (optional)' : 'Temporary password',
      type: 'password',
      required: !editingEmployee,
      placeholder: editingEmployee ? 'Leave blank to keep current password' : '',
    },
    { name: 'designation', label: 'Job title', placeholder: 'e.g. Product designer', defaultValue: editingEmployee?.designation || '' },
    { name: 'profileRole', label: 'Profile role', required: false, placeholder: 'e.g. Designer', defaultValue: editingEmployee?.profileRole || '' },
    {
      name: 'department',
      label: 'Department',
      type: 'select',
      required: false,
      defaultValue: editingEmployee?.departmentId || '',
      options: departmentsResource.items.map((department) => ({
        value: department._id,
        label: department.name,
      })),
    },
    ...(canSetSalary ? [{
      name: 'salary',
      label: 'Salary',
      type: 'number',
      required: false,
      placeholder: 'e.g. 50000',
      defaultValue: editingEmployee?.salary ?? '',
    }] : []),
    {
      name: 'joinDate',
      label: 'Join date',
      type: 'date',
      required: false,
      defaultValue: dateInputValue(editingEmployee?.joinDate),
    },
    {
      name: 'status',
      label: 'Status',
      type: 'select',
      defaultValue: editingEmployee?.isActive === false ? 'Inactive' : 'Active',
      options: ['Active', 'Inactive'],
    },
  ];

  const columns = [
    {
      key: 'person',
      label: 'TEAM MEMBER',
      render: (employee) => <div className="person-cell">
        <ProfileAvatar className="avatar table-avatar" name={getName(employee)} photoUrl={employee.photoUrl}/>
        <span><b>{getName(employee)}</b><small>{employee.email || 'No email provided'}</small></span>
      </div>,
    },
    {
      key: 'loginId',
      label: 'EMPLOYEE ID',
      render: (employee) => employee.loginId || '—',
    },
    {
      key: 'designation',
      label: 'ROLE / ACCESS',
      render: (employee) => employee.designation || employee.profileRole || employee.role || 'Employee',
    },
    {
      key: 'department',
      label: 'DEPARTMENT',
      render: (employee) => employee.department,
    },
    {
      key: 'joinDate',
      label: 'JOINED',
      render: (employee) => {
        const joined = employee.joinDate || employee.createdAt;
        return joined ? new Date(joined).toLocaleDateString() : '—';
      },
    },
    {
      key: 'status',
      label: 'STATUS',
      render: (employee) => <StatusBadge value={employee.isActive === false ? 'Inactive' : 'Active'}/>,
    },
    ...(canManageEmployees ? [{
      key: 'actions',
      label: 'ACTIONS',
      render: (employee) => employee.role === 'employee' && <div className="table-actions">
        <ProfilePhotoUpload
          compact
          label={`Upload ${getName(employee)}'s photo`}
          onUpload={async (file) => {
            await api.uploadEmployeeProfilePhoto(employee._id, file);
            await resource.refresh();
            ctx.notify(`${getName(employee)}'s photo updated.`);
          }}
        />
        <button
          type="button"
          className="row-action approve-action"
          title="Edit employee"
          aria-label={`Edit ${getName(employee)}`}
          onClick={() => { setActionError(''); setEditingEmployee(employee); setModal(true); }}
        ><Pencil size={14}/></button>
        <button
          type="button"
          className="row-action decline-action"
          title="Delete employee and related records"
          aria-label={`Delete ${getName(employee)} and related records`}
          onClick={() => deleteEmployee(employee)}
        ><Trash2 size={14}/></button>
      </div>,
    }] : []),
  ];

  return <>
    <DataPage
      eyebrow="YOUR PEOPLE"
      title="People"
      description="Meet the people who make your team what it is."
      actionLabel="Add team member"
      onAction={() => { setActionError(''); setEditingEmployee(null); setModal(true); }}
      loading={resource.loading}
      error={actionError || resource.error}
      empty={{ title: 'Your team starts here', text: 'Add your first team member to start building your people directory.' }}
      emptyIcon={Users}
    >
      <DataTable columns={columns} rows={employees} count={employees.length} hasRows={employees.length > 0}/>
    </DataPage>
    {modal && <FormModal
      title={editingEmployee ? 'Edit employee' : 'Add a team member'}
      description={departmentsResource.error
        ? `Create or update an employee account. Departments could not be loaded: ${departmentsResource.error}`
        : editingEmployee
          ? 'Update the employee login, profile, department, and status.'
          : 'Create an employee account and complete their employee profile.'}
      onClose={closeModal}
      onSubmit={editingEmployee ? update : create}
      submitLabel={editingEmployee ? 'Save employee' : 'Add team member'}
      fields={employeeFields}
    />}
  </>;
}
