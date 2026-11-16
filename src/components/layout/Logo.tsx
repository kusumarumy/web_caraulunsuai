
export function Logo({ size = 34 }: { size?: number }) {
  return (
    <img
      src="/logos/timorleste.png"
      alt="Timor-Leste"
      width={size}
      height={size}
      style={{
        objectFit: "contain",
        display: "block",
        flexShrink: 0,
      }}
    />
  );
}
