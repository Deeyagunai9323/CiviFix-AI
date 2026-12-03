
import { useEffect, useState } from 'react';

import {
  ShieldCheck,
  UserRound,
  LockKeyhole,
  Eye,
  EyeOff,
  Save
} from 'lucide-react';

import { useNavigate } from 'react-router-dom';

import { useAuth } from '../../context/AuthContext';

import PhotoPicker from '../../components/common/PhotoPicker';

import {
  getProfile
} from '../../services/authService.js';


// ==========================================
// INITIAL PASSWORD STATE
// ==========================================

const emptyPasswords = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
};


// ==========================================
// PROFILE PAGE
// ==========================================

export default function ProfilePage() {

  const { user } = useAuth();

  if (!user) return null;

  return (
    <ProfileForm key={user.id} />
  );

}


// ==========================================
// PROFILE FORM
// ==========================================

function ProfileForm() {

  const {
    user,
    saveProfile,
    changePassword
  } = useAuth();

  const navigate = useNavigate();

  const [name, setName] = useState(
    user.fullName || ''
  );

  const [phone, setPhone] = useState(
    user.phone || ''
  );

  const [address, setAddress] = useState(
    user.address || ''
  );

  const [avatar, setAvatar] = useState(
    user.avatar || ''
  );

  const [profileStatus, setProfileStatus] =
    useState({});

  const [passwordStatus, setPasswordStatus] =
    useState({});

  const [passwords, setPasswords] =
    useState(emptyPasswords);

  const [visible, setVisible] = useState({});

  const [loading, setLoading] = useState(true);

  const [profileBusy, setProfileBusy] =
    useState(false);

  const [passwordBusy, setPasswordBusy] =
    useState(false);

  const [photoBusy, setPhotoBusy] =
    useState(false);

  const [reload, setReload] = useState(0);

  const [loadFailed, setLoadFailed] =
    useState(false);

  const busy =
    profileBusy || passwordBusy || photoBusy;


// ==========================================
// RETRIEVE PROFILE FROM BACKEND
// ==========================================

  useEffect(() => {

    let active = true;

    async function loadProfile() {

      setLoading(true);
      setLoadFailed(false);
      setProfileStatus({});

      try {

        const profile = await getProfile();

        if (!active) return;

        setName(profile.fullName || '');
        setPhone(profile.phone || '');
        setAddress(profile.address || '');
        setAvatar(profile.avatar || '');

      } catch (error) {

        if (active) {

          setLoadFailed(true);

          setProfileStatus({
            error:
              error.message ||
              'Unable to retrieve profile.'
          });

        }

      } finally {

        if (active) {
          setLoading(false);
        }

      }

    }

    loadProfile();

    return () => {
      active = false;
    };

  }, [user.id, reload]);


// ==========================================
// SAVE PROFILE
// ==========================================

  async function save(e) {

    e.preventDefault();

    if (busy || loading || loadFailed) return;

    setProfileStatus({});
    setProfileBusy(true);

    try {

      const details = {
        fullName: name.trim(),
        address: address.trim(),
        avatar
      };

      if (user.role !== 'officer') {

        details.phone = phone.trim();

      }

      const updated = await saveProfile(details);

      setName(updated.fullName || '');
      setPhone(updated.phone || '');
      setAddress(updated.address || '');
      setAvatar(updated.avatar || '');

      setProfileStatus({
        message:
          'Your profile has been updated successfully.'
      });

    } catch (error) {

      setProfileStatus({
        error:
          error.message ||
          'Unable to update profile.'
      });

    } finally {

      setProfileBusy(false);

    }

  }


// ==========================================
// CHANGE PASSWORD
// ==========================================

  async function updatePassword(e) {

    e.preventDefault();

    if (busy || loading) return;

    setPasswordStatus({});
    setPasswordBusy(true);

    try {

      await changePassword(passwords);

      setPasswords(emptyPasswords);
      setVisible({});

      navigate('/login', {
        replace: true,
        state: {
          message:
            'Password changed successfully. Please sign in using your new password.'
        }
      });

    } catch (error) {

      setPasswordStatus({
        error:
          error.message ||
          'Unable to change password.'
      });

    } finally {

      setPasswordBusy(false);

    }

  }


// ==========================================
// STATUS MESSAGES
// ==========================================

  function status(value) {

    return (

      <>

        {value.error && (

          <p className="cf-error" role="alert">

            {value.error}

          </p>

        )}

        {value.message && (

          <p className="cf-success" role="status">

            {value.message}

          </p>

        )}

      </>

    );

  }


// ==========================================
// PROFILE UI
// ==========================================

  return (

    <>

      <header className="cf-page-heading cf-profile-heading">

        <span className="cf-eyebrow">
          ACCOUNT SETTINGS
        </span>

        <h1>My profile</h1>

        <p>
          Personalize your account and manage your password.
        </p>

      </header>


      <div className="cf-profile-grid">


        {/* PERSONAL INFORMATION */}

        <section className="cf-panel cf-profile-panel">

          <div className="cf-panel-heading">

            <span className="cf-stat-icon">

              <UserRound size={23} />

            </span>

            <div>

              <h2>Personal information</h2>

              <p>
                Manage your name, contact and photo.
              </p>

            </div>

          </div>


          {loading && (

            <p role="status">
              Loading profile...
            </p>

          )}


          <form
            className="cf-form"
            onSubmit={save}
          >

            {/* PROFILE PHOTOGRAPH */}

            <PhotoPicker
              name={name}
              value={avatar}
              onChange={setAvatar}
              disabled={
                profileBusy ||
                passwordBusy ||
                loading ||
                loadFailed
              }
              onBusyChange={setPhotoBusy}
            />


            {/* FULL NAME */}

            <label>

              Full name

              <input
                value={name}
                onChange={e =>
                  setName(e.target.value)
                }
                minLength={2}
                maxLength={80}
                autoComplete="name"
                disabled={busy || loading || loadFailed}
                required
              />

            </label>


            {/* EMAIL */}

            <label>

              Email address

              <input
                value={user.email || ''}
                readOnly
                aria-readonly="true"
              />

            </label>


            {/* PHONE */}

            {user.role !== 'officer' && (

              <label>

                Contact number

                <input
                  type="tel"
                  value={phone}
                  onChange={e =>
                    setPhone(e.target.value)
                  }
                  maxLength={20}
                  autoComplete="tel"
                  disabled={busy || loading || loadFailed}
                />

              </label>

            )}


            {/* ADDRESS */}

            <label>

              Address

              <input
                type="text"
                value={address}
                onChange={e =>
                  setAddress(e.target.value)
                }
                maxLength={500}
                autoComplete="street-address"
                placeholder="Enter your address"
                disabled={busy || loading || loadFailed}
              />

            </label>


            {/* ACCOUNT ROLE */}

            <div className="cf-account-role">

              <ShieldCheck size={18} />

              <div>

                <strong>Account role</strong>

                <p>
                  {user.role[0].toUpperCase() +
                    user.role.slice(1)}
                </p>

              </div>

            </div>


            {status(profileStatus)}


            {loadFailed && (

              <button
                type="button"
                className="cf-button cf-secondary-button"
                disabled={busy}
                onClick={() =>
                  setReload(value => value + 1)
                }
              >

                Retry loading profile

              </button>

            )}


            {/* SAVE BUTTON */}

            <button
              type="submit"
              className="cf-button cf-save-button"
              disabled={
                busy || loading || loadFailed
              }
            >

              <Save size={17} />

              {profileBusy
                ? 'Saving...'
                : 'Save changes'}

            </button>

          </form>

        </section>


        {/* PASSWORD AND SECURITY */}

        <section className="cf-panel cf-profile-panel">

          <div className="cf-panel-heading">

            <span className="cf-stat-icon cf-security-icon">

              <LockKeyhole size={23} />

            </span>

            <div>

              <h2>Password & security</h2>

              <p>
                Choose a strong, unique password.
              </p>

            </div>

          </div>


          <form
            className="cf-form"
            onSubmit={updatePassword}
          >

            {[
              [
                'currentPassword',
                'Current password'
              ],
              [
                'newPassword',
                'New password'
              ],
              [
                'confirmPassword',
                'Confirm new password'
              ]
            ].map(([key, label]) => (

              <div
                className="cf-password-field"
                key={key}
              >

                <label htmlFor={`profile-${key}`}>

                  {label}

                </label>


                <div className="cf-password">

                  <input
                    id={`profile-${key}`}
                    type={
                      visible[key]
                        ? 'text'
                        : 'password'
                    }
                    autoComplete={
                      key === 'currentPassword'
                        ? 'current-password'
                        : 'new-password'
                    }
                    minLength={
                      key === 'currentPassword'
                        ? undefined
                        : 8
                    }
                    maxLength={72}
                    required
                    disabled={busy || loading}
                    value={passwords[key]}
                    onChange={e =>
                      setPasswords(old => ({
                        ...old,
                        [key]: e.target.value
                      }))
                    }
                  />


                  <button
                    type="button"
                    className="cf-icon-button"
                    aria-label={`${
                      visible[key] ? 'Hide' : 'Show'
                    } ${label.toLowerCase()}`}
                    onClick={() =>
                      setVisible(old => ({
                        ...old,
                        [key]: !old[key]
                      }))
                    }
                  >

                    {visible[key]
                      ? <EyeOff size={18} />
                      : <Eye size={18} />}

                  </button>

                </div>

              </div>

            ))}


            <p className="cf-small">

              Use at least 8 characters. Your current
              password is required to make changes.
              You will need to sign in again after
              updating your password.

            </p>


            {status(passwordStatus)}


            <button
              type="submit"
              className="cf-button cf-secondary-button cf-save-button"
              disabled={busy || loading}
            >

              <LockKeyhole size={17} />

              {passwordBusy
                ? 'Updating...'
                : 'Update password'}

            </button>

          </form>

        </section>

      </div>

    </>

  );

}
