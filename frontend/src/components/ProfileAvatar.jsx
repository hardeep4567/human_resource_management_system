import { initials } from '../utils/format';

export default function ProfileAvatar({ name, photoUrl, className }) {
  return <span className={className}>
    {photoUrl ? <img src={photoUrl} alt="" /> : initials(name)}
  </span>;
}
