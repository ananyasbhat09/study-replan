import { formatExamClash, formatTimeClash } from "@/lib/format";

// Shows the clashes from getClashes in lib/opportunity.js, or nothing.
export default function ClashWarnings({ clashes }) {
  const texts = [
    ...clashes.exams.map(formatExamClash),
    ...clashes.times.map(formatTimeClash),
  ];
  if (texts.length === 0) return null;

  return (
    <ul className="space-y-1 rounded-lg border border-red-700 bg-red-50 p-4 font-medium text-red-800 dark:border-red-400 dark:bg-red-950 dark:text-red-200">
      {texts.map((text, index) => (
        <li key={index} className="wrap-break-word">
          {text}
        </li>
      ))}
    </ul>
  );
}
