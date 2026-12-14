import { useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { errMsg } from '../utils/hrms';

const acceptedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const maximumSize = 5 * 1024 * 1024;

export default function ProfilePhotoUpload({ onUpload, compact = false, label = 'Upload photo' }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!acceptedTypes.has(file.type)) {
      setError('Choose a JPG, PNG, or WebP image.');
      return;
    }

    if (file.size > maximumSize) {
      setError('Profile photos must be 5 MB or smaller.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      await onUpload(file);
    } catch (uploadError) {
      setError(errMsg(uploadError));
    } finally {
      setBusy(false);
    }
  };

  return <span className={`profile-photo-upload${compact ? ' compact' : ''}`}>
    <button
      type="button"
      className={compact ? 'row-action approve-action' : 'secondary-button compact'}
      aria-label={label}
      title={label}
      disabled={busy}
      onClick={() => inputRef.current?.click()}
    >
      {busy ? <span className="spinner"/> : <Camera size={compact ? 14 : 15}/>}
      {!compact && (busy ? 'Uploading…' : label)}
    </button>
    <input
      ref={inputRef}
      type="file"
      accept="image/jpeg,image/png,image/webp"
      hidden
      onChange={handleChange}
    />
    {error && <span className="photo-upload-error" role="alert">{error}</span>}
  </span>;
}
