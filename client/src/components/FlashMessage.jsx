import { useFlash } from "../context/FlashContext.jsx";

export default function FlashMessage() {
  const { flash, clearFlash } = useFlash();
  if (!flash) return null;

  const isSuccess = flash.type === "success";
  return (
    <div
      className={`alert ${isSuccess ? "alert-success auth-flash-success" : "alert-danger auth-flash-error"} auth-flash`}
      role="alert"
      style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem" }}
    >
      <span style={{ display: "inline-flex", alignItems: "center", gap: "0.55rem" }}>
        <i className={`fa-solid ${isSuccess ? "fa-circle-check" : "fa-circle-exclamation"}`} aria-hidden="true" />
        <span>{flash.message}</span>
      </span>
      <button
        type="button"
        onClick={clearFlash}
        aria-label="Dismiss notification"
        style={{ border: 0, background: "transparent", color: "inherit", fontSize: "1.15rem", lineHeight: 1, cursor: "pointer" }}
      >
        &times;
      </button>
    </div>
  );
}
