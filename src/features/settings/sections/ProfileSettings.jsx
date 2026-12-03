import { PROFILE_LIMITS, profileInitials } from "../../../services/preferences";

export default function ProfileSettings({ profile }) {
  const { value, update, reset } = profile;
  const name = value.displayName.trim();

  return (
    <div className="settings-section">
      <div className="panel-heading">
        <div>
          <h3>Profile</h3>
          <p>Saved automatically on this device. This is a local profile, not an account or login.</p>
        </div>
        <button type="button" className="secondary-button" onClick={reset}>Clear profile</button>
      </div>

      <div className="profile-preview">
        <div className="avatar large" aria-hidden="true">{profileInitials(value)}</div>
        <div>
          <strong>{name || "Your Workspace"}</strong>
          <span>{value.bio.trim() || "No bio yet."}</span>
        </div>
      </div>

      <div className="task-form">
        <label>
          Display name
          <input
            value={value.displayName}
            maxLength={PROFILE_LIMITS.name}
            onChange={(e) => update({ displayName: e.target.value })}
            placeholder="How should the app greet you?"
          />
        </label>

        <label>
          Avatar initials
          <input
            value={value.initials}
            maxLength={PROFILE_LIMITS.initials}
            onChange={(e) => update({ initials: e.target.value })}
            placeholder="Leave empty to use your name"
            style={{ maxWidth: 220 }}
          />
          <span className="hint">Up to 2 characters. Empty means initials are taken from your display name.</span>
        </label>

        <label>
          Short bio
          <textarea
            value={value.bio}
            maxLength={PROFILE_LIMITS.bio}
            rows={3}
            onChange={(e) => update({ bio: e.target.value })}
            placeholder="A line about you or what this workspace is for"
          />
          <span className="hint">{value.bio.length}/{PROFILE_LIMITS.bio}</span>
        </label>
      </div>
    </div>
  );
}
