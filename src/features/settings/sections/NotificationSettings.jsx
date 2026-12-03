import { useState } from "react";
import { Bell } from "lucide-react";
import Switch from "../../../components/common/Switch";
import { LEAD_MINUTES } from "../../../services/preferences";
import { playBeep, showNotification } from "../../../services/notifications";

const PERMISSION_TEXT = {
  unsupported: "This browser or page cannot show notifications. They need a modern browser and an https:// or localhost address.",
  default: "Browser notifications are off. Turn them on to enable reminders.",
  granted: "Browser notifications are allowed.",
  denied: "Notifications are blocked for this site. Allow them in your browser's site settings, then come back.",
};

export default function NotificationSettings({ notifications, permission, requestPermission }) {
  const { value, update, reset } = notifications;
  const [testResult, setTestResult] = useState("");
  const granted = permission === "granted";

  // A switch only shows as on when it can actually fire.
  const on = (flag) => granted && flag;

  function sendTest() {
    const shown = showNotification("Command Center", "This is a test notification.", `test-${Date.now()}`);
    if (shown && value.sound) playBeep();
    setTestResult(shown ? "Test notification sent." : "The browser did not show the notification. Check your system notification settings.");
  }

  return (
    <div className="settings-section">
      <div className="panel-heading">
        <div>
          <h3>Notifications</h3>
          <p>Reminders use your browser's notifications and are saved on this device.</p>
        </div>
        <button type="button" className="secondary-button" onClick={reset}>Reset</button>
      </div>

      <div className={`notice-card ${granted ? "ok" : ""}`}>
        <Bell size={18} />
        <div>
          <strong>Browser permission: {permission === "default" ? "not requested" : permission}</strong>
          <span>{PERMISSION_TEXT[permission]}</span>
        </div>
        {permission === "default" && (
          <button type="button" className="primary-button" onClick={requestPermission}>
            Enable notifications
          </button>
        )}
        {granted && (
          <button type="button" className="secondary-button" onClick={sendTest}>
            Send test
          </button>
        )}
      </div>
      {testResult && <p className="hint" role="status">{testResult}</p>}

      <p className="limit-note">
        Reminders only fire while Command Center is open in a browser tab. There is no background service, so
        nothing is delivered when the tab or browser is closed.
      </p>

      <div className="switch-group">
        <h4>Tasks</h4>
        <Switch
          label="Task reminders"
          description="A reminder for open tasks that have a deadline."
          checked={on(value.tasks.enabled)}
          disabled={!granted}
          onChange={(enabled) => update({ tasks: { ...value.tasks, enabled } })}
        />
        {on(value.tasks.enabled) && (
          <div className="inline-fields">
            <label>
              Remind me
              <select value={value.tasks.leadDays} onChange={(e) => update({ tasks: { ...value.tasks, leadDays: Number(e.target.value) } })}>
                <option value={0}>On the due date</option>
                <option value={1}>The day before</option>
              </select>
            </label>
            <label>
              At
              <input type="time" value={value.tasks.time} onChange={(e) => e.target.value && update({ tasks: { ...value.tasks, time: e.target.value } })} />
            </label>
          </div>
        )}
      </div>

      <div className="switch-group">
        <h4>Calendar</h4>
        <Switch
          label="Calendar reminders"
          description="A reminder before events that have a start time. All-day events are not reminded."
          checked={on(value.calendar.enabled)}
          disabled={!granted}
          onChange={(enabled) => update({ calendar: { ...value.calendar, enabled } })}
        />
        {on(value.calendar.enabled) && (
          <div className="inline-fields">
            <label>
              Remind me
              <select value={value.calendar.leadMinutes} onChange={(e) => update({ calendar: { ...value.calendar, leadMinutes: Number(e.target.value) } })}>
                {LEAD_MINUTES.map((m) => (
                  <option key={m} value={m}>{m === 0 ? "When it starts" : `${m} minutes before`}</option>
                ))}
              </select>
            </label>
          </div>
        )}
      </div>

      <div className="switch-group">
        <h4>Focus Timer</h4>
        <Switch
          label="Timer notifications"
          description="Notify when a Pomodoro phase or countdown finishes."
          checked={on(value.timer.enabled)}
          disabled={!granted}
          onChange={(enabled) => update({ timer: { enabled } })}
        />
      </div>

      <div className="switch-group">
        <h4>Sound</h4>
        <Switch
          label="Play a sound with reminders"
          description="A short beep when a notification is shown. Some browsers only allow sound after you have interacted with the page."
          checked={on(value.sound)}
          disabled={!granted}
          onChange={(sound) => update({ sound })}
        />
      </div>
    </div>
  );
}
