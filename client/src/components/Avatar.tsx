export function Avatar({ name }: { name: string }) {
  return (
    <span aria-hidden className="avatar">
      {name
        .split(" ")
        .map((s) => s[0])
        .join("")}
    </span>
  );
}
