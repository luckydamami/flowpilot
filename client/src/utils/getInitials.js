export const getInitials = (name) => {
  if (typeof name !== "string" || !name.trim()) {
    return "U";
  }

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0].toUpperCase())
    .join("");
};
