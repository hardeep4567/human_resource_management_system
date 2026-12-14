import { useEffect, useState } from 'react';
import { Building2, Clock3, Save, ShieldCheck, XCircle } from 'lucide-react';
import * as api from '../services/api';
import { PageHeading } from '../components/WorkspaceUI';
import { errMsg } from '../utils/hrms';

const defaultSettings = {
  workspaceName: 'Northstar Studio',
  contactEmail: '',
  workHours: { start: '09:00', end: '17:00' },
  leaveQuotas: { sick: null, casual: null, paid: null },
};

const quotaTypes = [
  { key: 'sick', label: 'Sick leave' },
  { key: 'casual', label: 'Casual leave' },
  { key: 'paid', label: 'Paid leave' },
];

function normalizeSettings(settings) {
  return {
    ...defaultSettings,
    ...settings,
    workHours: { ...defaultSettings.workHours, ...settings.workHours },
    leaveQuotas: { ...defaultSettings.leaveQuotas, ...settings.leaveQuotas },
  };
}

export default function AdminSettingsPage({ ctx, onSettingsSaved }) {
  const [settings, setSettings] = useState(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    api.getWorkspaceSettings()
      .then((result) => {
        if (!result?.data) throw new Error('The server did not return workspace settings.');
        if (active) setSettings(normalizeSettings(result.data));
      })
      .catch((loadError) => {
        if (active) setError(errMsg(loadError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  const changeWorkHours = (key, value) => {
    setSettings((current) => ({ ...current, workHours: { ...current.workHours, [key]: value } }));
    setSaved(false);
  };

  const changeQuota = (key, value) => {
    setSettings((current) => ({
      ...current,
      leaveQuotas: { ...current.leaveQuotas, [key]: value === '' ? null : Number(value) },
    }));
    setSaved(false);
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const result = await api.updateWorkspaceSettings(settings);
      if (!result?.data) throw new Error('The server did not return saved workspace settings.');
      const updatedSettings = normalizeSettings(result.data);
      setSettings(updatedSettings);
      onSettingsSaved(updatedSettings.workspaceName);
      setSaved(true);
      ctx.notify('Admin settings saved.');
    } catch (saveError) {
      setError(errMsg(saveError));
    } finally {
      setSaving(false);
    }
  };

  const leaveLimitsConfigured = quotaTypes.every(({ key }) => (
    Number.isInteger(settings.leaveQuotas[key]) && settings.leaveQuotas[key] >= 0
  ));

  return <>
    <PageHeading eyebrow="ADMINISTRATION" title="Admin settings" subtitle="Configure workspace details and people policies."/>
    {loading ? <div className="loading-state"><span className="spinner dark-spinner"/> Loading settings…</div> : <form className="settings-form" onSubmit={save}>
      <section className="panel settings-section">
        <div className="settings-section-heading">
          <div className="settings-icon"><Building2 size={18}/></div>
          <div><h2>Workspace details</h2><p>Set the name and contact address shown to your team.</p></div>
        </div>
        <div className="settings-fields">
          <label>Workspace name
            <input required maxLength="100" value={settings.workspaceName} onChange={(event) => { setSettings({ ...settings, workspaceName: event.target.value }); setSaved(false); }}/>
          </label>
          <label>Contact email
            <input type="email" value={settings.contactEmail} placeholder="people@company.com" onChange={(event) => { setSettings({ ...settings, contactEmail: event.target.value }); setSaved(false); }}/>
          </label>
        </div>
      </section>

      <section className="panel settings-section">
        <div className="settings-section-heading">
          <div className="settings-icon"><Clock3 size={18}/></div>
          <div><h2>Work hours</h2><p>Reference schedule only; this does not block check-ins.</p></div>
        </div>
        <div className="settings-fields settings-hours">
          <label>Workday starts
            <input type="time" required value={settings.workHours.start} onChange={(event) => changeWorkHours('start', event.target.value)}/>
          </label>
          <label>Workday ends
            <input type="time" required value={settings.workHours.end} onChange={(event) => changeWorkHours('end', event.target.value)}/>
          </label>
        </div>
      </section>

      <section className="panel settings-section">
        <div className="settings-section-heading">
          <div className="settings-icon"><ShieldCheck size={18}/></div>
          <div><h2>Annual leave allowances</h2><p>Calendar days per employee anniversary year. Pending requests reserve days.</p></div>
        </div>
        <div className="settings-fields settings-quotas">
          {quotaTypes.map(({ key, label }) => <label key={key}>{label} days
            <input
              type="number"
              min="0"
              max="365"
              step="1"
              value={settings.leaveQuotas[key] ?? ''}
              placeholder="Set allowance"
              onChange={(event) => changeQuota(key, event.target.value)}
            />
          </label>)}
        </div>
        <div className={`settings-policy-note ${leaveLimitsConfigured ? 'configured' : ''}`}>
          <span className="status-dot"/>
          {leaveLimitsConfigured
            ? 'Leave limits are active. New requests are checked against approved and pending days.'
            : 'Leave limits are not active yet. Enter all three allowances to enforce them.'}
        </div>
      </section>

      {error && <div className="inline-error"><XCircle size={16}/><div><b>Settings unavailable</b><span>{error}</span></div></div>}
      {saved && <div className="success-note">Settings saved successfully.</div>}
      <div className="settings-actions"><button type="submit" className="primary-button" disabled={saving}>
        {saving ? <span className="spinner"/> : <Save size={16}/>} Save settings
      </button></div>
    </form>}
  </>;
}
