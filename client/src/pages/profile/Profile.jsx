import { useEffect, useRef } from "react";
import { useDispatch, useSelector, useStore } from "react-redux";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { AlertCircle, UserRound } from "lucide-react";
import { changePasswordApi } from "../../api/userApi.js";
import { ROUTES } from "../../constants/routes.js";
import { clearSession } from "../../features/auth/authSlice.js";
import {
  fetchProfile,
  updateProfile,
  uploadAvatar,
  deleteAvatar,
} from "../../features/profile/profileThunks.js";
import Button from "../../components/ui/Button.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import Spinner from "../../components/ui/Spinner.jsx";
import ChangePasswordForm from "../../components/profile/ChangePasswordForm.jsx";
import Card from "../../components/ui/Card.jsx";

import ProfileHeader from "../../components/profile/ProfileHeader.jsx";

import PersonalInfoForm from "../../components/profile/PersonalInfoForm.jsx";

function Profile() {
  const dispatch = useDispatch();
  const store = useStore();
  const navigate = useNavigate();
  const changingPassword = useRef(false);
  const { user, profile, sessionId } = useSelector((state) => state.auth);

  useEffect(() => {
    if (sessionId) dispatch(fetchProfile());
  }, [dispatch, sessionId]);

  const save = async (request, message) => {
    const result = await dispatch(request).unwrap();
    if (store.getState().auth.sessionId === sessionId) toast.success(message);
    return result;
  };

  // Passwords stay inside the form and HTTP request, outside Redux actions.
  const changePassword = async (values) => {
    if (changingPassword.current) throw new Error("Password change in progress.");
    changingPassword.current = true;
    try {
      await changePasswordApi(values);
      if (store.getState().auth.sessionId !== sessionId) return;
      dispatch(clearSession());
      navigate(ROUTES.LOGIN, { replace: true });
      toast.success("Password changed. Please sign in again.");
    } finally {
      changingPassword.current = false;
    }
  };

  if (profile.fetch.error) {
    return (
      <Card>
        <EmptyState
          icon={AlertCircle}
          title="Unable to load your profile"
          description={<span role="alert">{profile.fetch.error}</span>}
          action={<Button onClick={() => dispatch(fetchProfile())}>Try Again</Button>}
        />
      </Card>
    );
  }

  if (!profile.fetch.loaded || !user) {
    return <Spinner className="min-h-64 w-full" label="Loading your profile..." />;
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-6xl space-y-4 wrap-anywhere sm:space-y-6 [&_input]:scroll-mt-24 [&_button]:scroll-mt-24">
      {/* Page Heading */}
      <Card>
        <div className="flex items-center gap-4">
          <div
            className="
              flex size-14 shrink-0
              items-center justify-center
              rounded-2xl bg-primary/10
              text-primary-text sm:size-16
            "
          >
            <UserRound size={30} aria-hidden="true" />
          </div>

          <div className="min-w-0">
            <h1
              className="
                text-2xl font-extrabold
                tracking-tight text-text-primary
                sm:text-3xl
              "
            >
              My Profile
            </h1>

            <p className="mt-1 text-sm text-text-secondary">
              Manage your personal information and account security.
            </p>
          </div>
        </div>
      </Card>

      {/* Profile Header */}
      <ProfileHeader
        key={user._id}
        user={user}
        busy={Boolean(profile.avatar.requestId)}
        onUpload={(file) => save(uploadAvatar(file), "Profile picture updated.")}
        onRemove={() => save(deleteAvatar(), "Profile picture removed.")}
      />

      {/* Personal Information */}
      <PersonalInfoForm
        key={`personal-info-${user._id}`}
        user={user}
        busy={Boolean(profile.name.requestId)}
        onSave={(name) => save(updateProfile(name), "Profile updated.")}
      />

      {/* Account Security */}
      <ChangePasswordForm key={`security-${user._id}`} onChangePassword={changePassword} />
    </div>
  );
}

export default Profile;
