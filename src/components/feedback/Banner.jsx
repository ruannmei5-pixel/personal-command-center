// Inline notice above the page. tone: "info" | "warning" | "error".
export default function Banner({ tone = "info", children, action }) {
  return (
    <div className={`app-banner app-banner-${tone}`} role={tone === "error" ? "alert" : "status"}>
      <span>{children}</span>
      {action}
    </div>
  );
}
