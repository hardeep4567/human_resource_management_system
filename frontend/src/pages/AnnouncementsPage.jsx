import { useState } from 'react';
import { MessageSquare, Sparkles, Trash2 } from 'lucide-react';
import * as api from '../services/api';
import useResource from '../hooks/useResource';
import { DataPage, FormModal } from '../components/WorkspaceUI';
import { initials } from '../utils/format';

const audienceLabels = {
  all: 'Everyone',
  admin: 'Admins',
  hr: 'HR',
  employee: 'Employees',
};

export default function AnnouncementsPage({ isAdmin, ctx }) {
  const resource = useResource(api.getAnnouncements, []);
  const [modal, setModal] = useState(false);
  const [actionError, setActionError] = useState('');
  const rows = resource.items.filter((item) => (
    `${item.title || ''} ${item.message || item.content || ''}`
      .toLowerCase()
      .includes(ctx.search.toLowerCase())
  ));

  const deleteAnnouncement = async (item) => {
    const id = item._id || item.id;
    if (!id || !window.confirm('Delete this announcement? This action cannot be undone.')) return;

    setActionError('');
    try {
      await api.deleteAnnouncement(id);
      resource.setItems((items) => items.filter((announcement) => (announcement._id || announcement.id) !== id));
      ctx.notify('Announcement deleted.');
    } catch (error) {
      setActionError(error?.response?.data?.message || error.message || 'Could not delete the announcement.');
    }
  };

  return <>
    <DataPage
      eyebrow="THE THINGS WE SHARE"
      title="Announcements"
      description="A shared space for the updates that bring your team together."
      actionLabel={isAdmin ? 'Write an update' : null}
      onAction={() => setModal(true)}
      loading={resource.loading}
      error={actionError || resource.error}
      empty={{ title: 'Nothing new, for now', text: 'When there’s something to share with your team, it’ll live here.' }}
      emptyIcon={MessageSquare}
    >
      <div className="announcement-list" count={rows.length} hasRows={rows.length > 0}>
        {rows.map((item, index) => {
          const createdAt = item.created_at || item.createdAt;
          const date = createdAt ? new Date(createdAt) : new Date();
          const author = item.postedBy?.name || item.author || item.created_by || 'People team';
          const message = item.message || item.content || item.body || '';

          return <article className="announcement-card" key={item.id || item._id || index}>
            <div className="announcement-date">
              <span>{date.toLocaleDateString('en', { month: 'short' }).toUpperCase()}</span>
              <b>{date.getDate()}</b>
            </div>
            <div className="announcement-content">
              <div className="announcement-meta">
                <span className="announcement-tag"><Sparkles size={12}/> {audienceLabels[item.targetRole] || 'TEAM UPDATE'}</span>
                <span>{createdAt ? date.toLocaleDateString() : 'Just shared'}</span>
                {isAdmin && (item._id || item.id) && <button
                  type="button"
                  className="secondary-button compact"
                  aria-label={`Delete announcement: ${item.title || 'Team announcement'}`}
                  onClick={() => deleteAnnouncement(item)}
                ><Trash2 size={14}/> Delete</button>}
              </div>
              <h3>{item.title || item.subject || 'Team announcement'}</h3>
              <p>{message}</p>
              <div className="announcement-author">
                <span className="avatar mini-avatar">{initials(author)}</span> Shared by {author}
              </div>
            </div>
          </article>;
        })}
      </div>
    </DataPage>
    {modal && <FormModal
      title="Share an update"
      description="Write a note for everyone in your workspace."
      onClose={() => setModal(false)}
      onSubmit={async (values) => {
        await api.postAnnouncement(values);
        await resource.refresh();
        ctx.notify('Announcement shared with your team.');
      }}
      submitLabel="Share announcement"
      fields={[
        { name: 'title', label: 'Headline', placeholder: 'A short, clear headline' },
        { name: 'content', label: 'Your announcement', type: 'textarea', placeholder: 'What would you like your team to know?' },
        {
          name: 'targetRole',
          label: 'Audience',
          type: 'select',
          defaultValue: 'all',
          options: Object.entries(audienceLabels).map(([value, label]) => ({ value, label })),
        },
      ]}
    />}
  </>;
}
