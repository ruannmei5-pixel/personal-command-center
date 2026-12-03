import { useMemo, useRef, useState } from "react";
import { Download, Upload, FileJson } from "lucide-react";
import { applyPlan, downloadBackup, planRestore, readForBackup, validateBackup } from "../../../services/backup";
import { STORAGE_KEYS } from "../../../services/storage/storageService";
import ResetDataPanel from "../ResetDataPanel";

const MAX_FILE = 5 * 1024 * 1024;
const count = (key) => {
  const v = readForBackup(key);
  return Array.isArray(v) ? v.length : 0;
};

export default function DataSettings() {
  const fileInput = useRef(null);
  const [preview, setPreview] = useState(null); // { name, result }
  const [mode, setMode] = useState("merge");
  const [backupFirst, setBackupFirst] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null); // { type: "ok" | "error", text }

  const plan = useMemo(
    () => (preview?.result.ok ? planRestore(preview.result.payload, mode, readForBackup) : null),
    [preview, mode]
  );
  const nothingToDo = plan !== null && plan.every((p) => !p.write);

  function exportNow() {
    setMessage({ type: "ok", text: `Downloaded ${downloadBackup()}.` });
  }

  async function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow choosing the same file again
    if (!file) return;
    setMessage(null);
    if (file.size > MAX_FILE) {
      setPreview({ name: file.name, result: { ok: false, error: "The file is larger than 5 MB, which is far more than a Command Center backup." } });
      return;
    }
    try {
      setPreview({ name: file.name, result: validateBackup(await file.text()) });
    } catch {
      setPreview({ name: file.name, result: { ok: false, error: "The file could not be read." } });
    }
  }

  function apply() {
    if (!plan || busy) return;
    if (mode === "replace" && !window.confirm("Replace your current data with the backup? Items in the backup will overwrite what you have now.")) return;
    setBusy(true);
    try {
      if (backupFirst) downloadBackup();
    } catch {
      /* a failed safety download must not block the restore the user asked for */
    }
    const res = applyPlan(plan);
    if (!res.ok) {
      setMessage({ type: "error", text: res.error });
      setBusy(false);
      return;
    }
    setMessage({ type: "ok", text: "Backup restored. Reloading..." });
    setTimeout(() => window.location.reload(), 900);
  }

  function cancel() {
    setPreview(null);
    setMessage(null);
  }

  const result = preview?.result;

  return (
    <div className="settings-section">
      <div className="panel-heading">
        <div>
          <h3>Data & Backup</h3>
          <p>Export your data, restore it from a file, or start over. Everything stays on this device.</p>
        </div>
      </div>

      <div className="data-card">
        <div>
          <h4>Export</h4>
          <p>
            Downloads a JSON file with {count(STORAGE_KEYS.tasks)} tasks, {count(STORAGE_KEYS.notes)} notes,{" "}
            {count(STORAGE_KEYS.events)} events, and your settings and preferences. The timer and calculator
            history are not included.
          </p>
        </div>
        <button type="button" className="primary-button" onClick={exportNow}>
          <Download size={16} />
          Download backup
        </button>
      </div>

      <div className="data-card column">
        <div>
          <h4>Import</h4>
          <p>Choose a backup file. You will see exactly what it contains before anything changes.</p>
        </div>
        <div>
          <input ref={fileInput} type="file" accept="application/json,.json" onChange={onFile} hidden />
          <button type="button" className="secondary-button" onClick={() => fileInput.current?.click()}>
            <Upload size={16} />
            Choose backup file
          </button>
        </div>

        {message && (
          <p className={`banner ${message.type}`} role="status">{message.text}</p>
        )}

        {result && !result.ok && (
          <div className="banner error" role="alert">
            <strong>Cannot import {preview.name}</strong>
            <span>{result.error}</span>
          </div>
        )}

        {result?.ok && plan && (
          <div className="import-preview">
            <div className="preview-title">
              <FileJson size={17} />
              <div>
                <strong>{preview.name}</strong>
                {result.exportedAt && <small>Exported {new Date(result.exportedAt).toLocaleString()}</small>}
              </div>
            </div>

            {result.warnings.length > 0 && (
              <ul className="warn-list">
                {result.warnings.map((w) => <li key={w}>{w}</li>)}
              </ul>
            )}

            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr><th>Item</th><th>In backup</th><th>You have now</th><th>After restore</th></tr>
                </thead>
                <tbody>
                  {plan.map((step) => {
                    const row = result.report.find((r) => r.key === step.key);
                    const isList = row.kind === "list";
                    const delta = step.after - step.before;
                    return (
                      <tr key={step.key}>
                        <td>{step.name}</td>
                        <td>{isList ? row.incoming : "Yes"}</td>
                        <td>{isList ? step.before : step.before ? "Yes" : "—"}</td>
                        <td>
                          {!step.write
                            ? "Unchanged"
                            : isList
                            ? `${step.after}${delta !== 0 ? ` (${delta > 0 ? "+" : ""}${delta})` : ""}`
                            : "Replaced"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <fieldset className="mode-group">
              <legend>How should it be restored?</legend>
              <label className="mode-option">
                <input type="radio" name="restore-mode" checked={mode === "merge"} onChange={() => setMode("merge")} />
                <span>
                  <strong>Merge (recommended)</strong>
                  <small>Adds tasks, notes and events you don't have yet. Nothing you have is changed or removed, and settings stay as they are.</small>
                </span>
              </label>
              <label className="mode-option">
                <input type="radio" name="restore-mode" checked={mode === "replace"} onChange={() => setMode("replace")} />
                <span>
                  <strong>Replace</strong>
                  <small>Overwrites everything the backup contains, including settings. Things not in the backup are kept.</small>
                </span>
              </label>
            </fieldset>

            <label className="check-item inline">
              <input type="checkbox" checked={backupFirst} onChange={(e) => setBackupFirst(e.target.checked)} />
              <span><strong>Download a backup of my current data first</strong></span>
            </label>

            {nothingToDo && <p className="hint">Nothing new to add: everything in this file already exists here.</p>}

            <div className="form-actions">
              <button type="button" className="primary-button" onClick={apply} disabled={busy || nothingToDo}>
                {mode === "replace" ? "Replace my data" : "Merge into my data"}
              </button>
              <button type="button" className="secondary-button" onClick={cancel} disabled={busy}>Cancel</button>
            </div>
          </div>
        )}
      </div>

      <ResetDataPanel />
    </div>
  );
}
