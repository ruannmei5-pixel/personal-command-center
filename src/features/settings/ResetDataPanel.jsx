import { useState } from "react";
import { Trash2 } from "lucide-react";
import { clearAllAppData, downloadBackup } from "../../services/backup";

const PHRASE = "RESET";

export default function ResetDataPanel() {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  function reset() {
    setBusy(true);
    clearAllAppData();
    window.location.reload();
  }

  function backupFirst() {
    setNote(`Downloaded ${downloadBackup()}.`);
  }

  return (
    <div className="danger-zone">
      <div>
        <h4>Reset all application data</h4>
        <p>
          Permanently deletes your tasks, notes, events, settings, profile and tool data from this browser, then
          reloads the app with defaults. This cannot be undone.
        </p>
      </div>

      <button type="button" className="secondary-button" onClick={backupFirst}>
        Download a backup first
      </button>
      {note && <p className="hint" role="status">{note}</p>}

      <label className="confirm-field">
        Type <strong>{PHRASE}</strong> to confirm
        <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck="false" />
      </label>

      <button type="button" className="danger-button" disabled={typed !== PHRASE || busy} onClick={reset}>
        <Trash2 size={16} />
        Delete all data
      </button>
    </div>
  );
}
