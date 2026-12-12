export const toArray = (result) => {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.data)) return result.data;
  if (Array.isArray(result?.items)) return result.items;
  if (Array.isArray(result?.results)) return result.results;
  if (Array.isArray(result?.employees)) return result.employees;
  if (Array.isArray(result?.leaves)) return result.leaves;
  if (Array.isArray(result?.records)) return result.records;
  return [];
};

export const errMsg = (error) => error?.response?.data?.detail || error?.response?.data?.message || error?.message || 'Something went wrong. Please try again.';

export const money = (n) => Number.isFinite(Number(n)) ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(n)) : '—';

export function getName(item) { return item.name || item.full_name || item.fullName || [item.first_name, item.last_name].filter(Boolean).join(' ') || item.employee_name || item.email || 'Team member'; }

export function getId(item) { return item.id || item._id || item.employee_id || ''; }
