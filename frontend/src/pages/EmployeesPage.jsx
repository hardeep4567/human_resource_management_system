import { useCallback, useState } from 'react';
import { Users } from 'lucide-react';
import * as api from '../services/api';
import useResource from '../hooks/useResource';
import { DataPage, DataTable, FormModal, StatusBadge } from '../components/WorkspaceUI';
import { getName, toArray } from '../utils/hrms';
import { initials } from '../utils/format';

export default function EmployeesPage({ ctx, canSetSalary = false }) {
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
      return {
        ...employee,
        department: profile?.Department?.name || profile?.Department || 'Not assigned',
      };
    });

    return [...employees, ...toArray(hrAccounts).map((account) => ({ ...account, department: '—' }))];
  }, []);
  const resource = useResource(loadPeople, [loadPeople]);
  const departmentsResource = useResource(api.getDepartments, []);
  const [modal, setModal] = useState(false);
  const search = ctx.search.toLowerCase();
  const employees = resource.items.filter((employee) => [
    getName(employee),
    employee.loginId,
    employee.email,
    employee.designation,
    employee.profileRole,
    employee.department,
  ].filter(Boolean).join(' ').toLowerCase().includes(search));

  const create = async (values) => {
    await api.createEmployeeAccount(values);
    await resource.refresh();
    ctx.notify('Team member added successfully.');
  };

  const columns = [
    {
      key: 'person',
      label: 'TEAM MEMBER',
      render: (employee) => <div className="person-cell">
        <span className="avatar table-avatar">{initials(getName(employee))}</span>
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
  ];

  return <>
    <DataPage
      eyebrow="YOUR PEOPLE"
      title="People"
      description="Meet the people who make your team what it is."
      actionLabel="Add team member"
      onAction={() => setModal(true)}
      loading={resource.loading}
      error={resource.error}
      empty={{ title: 'Your team starts here', text: 'Add your first team member to start building your people directory.' }}
      emptyIcon={Users}
    >
      <DataTable columns={columns} rows={employees} count={employees.length} hasRows={employees.length > 0}/>
    </DataPage>
    {modal && <FormModal
      title="Add a team member"
      description={departmentsResource.error
        ? `Create an employee account and profile. Departments could not be loaded: ${departmentsResource.error}`
        : 'Create an employee account and complete their employee profile.'}
      onClose={() => setModal(false)}
      onSubmit={create}
      fields={[
        { name: 'loginId', label: 'Employee ID', placeholder: 'e.g. EMP001' },
        { name: 'name', label: 'Full name', placeholder: 'e.g. Olivia Rhye' },
        { name: 'email', label: 'Work email', type: 'email', required: false, placeholder: 'olivia@company.com' },
        { name: 'password', label: 'Temporary password', type: 'password' },
        { name: 'designation', label: 'Job title', placeholder: 'e.g. Product designer' },
        { name: 'profileRole', label: 'Profile role', required: false, placeholder: 'e.g. Designer' },
        {
          name: 'department',
          label: 'Department',
          type: 'select',
          required: false,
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
        }] : []),
        { name: 'joinDate', label: 'Join date', type: 'date', required: false },
        { name: 'status', label: 'Status', type: 'select', defaultValue: 'Active', options: ['Active', 'Inactive'] },
      ]}
    />}
  </>;
}
