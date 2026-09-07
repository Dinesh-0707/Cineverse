export default function StarRating({
  value,
  size = "sm",
}: {
  value: number;
  size?: "sm" | "md";
}) {
  const rounded = Math.round(value);
  const cls = size === "sm" ? "text-sm" : "text-lg";

  return (
    <span className={`${cls} tracking-tight`} aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= rounded ? "text-accent" : "text-border"}>
          ★
        </span>
      ))}
    </span>
  );
}
