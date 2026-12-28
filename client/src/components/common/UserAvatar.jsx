import { useState } from "react";
import { getInitials } from "../../utils/getInitials.js";

function UserAvatar({ user, className }) {
  const [failed, setFailed] = useState(null);

  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary/10 font-bold text-primary-text ${className}`}
    >
      {user?.avatar && user.avatar !== failed ? (
        <img
          src={user.avatar}
          alt=""
          onError={() => setFailed(user.avatar)}
          className="size-full object-cover"
        />
      ) : (
        getInitials(user?.name)
      )}
    </span>
  );
}

export default UserAvatar;
