export default function Avatar({user, className='', size='normal'}) {
  return <span className={`cf-avatar cf-avatar--${size} ${className}`} aria-hidden="true">{user?.avatar ? <img src={user.avatar} alt=""/> : (user?.fullName?.trim()?.[0] ?? '?').toUpperCase()}</span>;
}
