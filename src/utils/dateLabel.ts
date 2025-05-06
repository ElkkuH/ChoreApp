// Utility to get a human-friendly date label
export function getRelativeDateLabel(dateInput: Date | string): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  const diffDays = Math.floor((today.getTime() - target.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7 && diffDays > 1) {
    // Return weekday name
    return target.toLocaleDateString(undefined, { weekday: 'long' });
  }
  // Otherwise, return formatted date (e.g., Apr 10)
  return target.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
} 