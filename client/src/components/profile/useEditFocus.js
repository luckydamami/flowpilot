import { useEffect, useRef } from "react";

// Move focus only on edit transitions, never on the initial page load.
export default function useEditFocus(isEditing, setFocus, field) {
  const trigger = useRef(null);
  const wasEditing = useRef(false);

  useEffect(() => {
    if (isEditing) setFocus(field);
    else if (wasEditing.current) trigger.current?.focus();
    wasEditing.current = isEditing;
  }, [isEditing, setFocus, field]);

  return trigger;
}
