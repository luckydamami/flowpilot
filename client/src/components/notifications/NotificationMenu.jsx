import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import NotificationBell from "./NotificationBell.jsx";
import NotificationDropdown from "./NotificationDropdown.jsx";
import NotificationList from "./NotificationList.jsx";
import NotificationActions from "./NotificationActions.jsx";
import { requestCountRefresh } from "../../features/notifications/notificationSlice.js";

function NotificationMenu() {
  const dispatch = useDispatch();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);
  const unreadCount = useSelector((state) => state.notifications.unreadCount);

  const closeMenu = () => {
    setIsOpen(false);
    menuRef.current?.querySelector("button")?.focus();
  };

  const toggleMenu = () => {
    if (!isOpen) dispatch(requestCountRefresh());
    setIsOpen((previous) => !previous);
  };

  // Handle dropdown interactions
  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event) => {
      if (!menuRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        closeMenu();
      }
    };

    const handleFocusOutside = (event) => {
      if (!menuRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    document.addEventListener("focusin", handleFocusOutside);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
      document.removeEventListener("focusin", handleFocusOutside);
    };
  }, [isOpen]);

  return (
    <div ref={menuRef} className="relative">
      <NotificationBell isOpen={isOpen} onClick={toggleMenu} />

      {/* Screen reader notification updates */}
      <span
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {unreadCount === 0
          ? "No unread notifications"
          : `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}`}
      </span>

      {isOpen && (
        <NotificationDropdown onClose={closeMenu}>
          {unreadCount > 0 && (
            <div className="flex justify-end border-b border-border px-4 py-2">
              <NotificationActions compact />
            </div>
          )}
          <NotificationList />
        </NotificationDropdown>
      )}
    </div>
  );
}

export default NotificationMenu;
