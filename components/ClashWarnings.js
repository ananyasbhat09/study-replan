import { formatExamClash, formatTimeClash } from "@/lib/format";

// Shows the clashes from getClashes in lib/opportunity.js, or nothing.
export default function ClashWarnings({ clashes }) {
  const texts = [
    ...clashes.exams.map(formatExamClash),
    ...clashes.times.map(formatTimeClash),
  ];
  if (texts.length === 0) return null;

  return (
    <ul className="space-y-1 rounded-xl border border-bad-line bg-bad-soft p-4 font-medium text-bad">
      {texts.map((text, index) => (
        <li key={index} className="wrap-break-word">
          {text}
        </li>
      ))}
    </ul>
  );
}
