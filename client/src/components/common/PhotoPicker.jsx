
import { useRef, useState } from "react";
import { Camera, Trash2 } from "lucide-react";
import Avatar from "./Avatar";
import { prepareAvatar } from "../../services/photoService.js";

export default function PhotoPicker({
  name,
  value,
  onChange,
  disabled = false,
  onBusyChange
}) {

  const input = useRef(null);

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function pick(e) {

    const file = e.target.files?.[0];

    e.target.value = "";

    if (!file || disabled) return;

    setError("");
    setBusy(true);
    onBusyChange?.(true);

    try {

      const photo = await prepareAvatar(file);

      onChange(photo);

    } catch (err) {

      setError(
        err.message || "Unable to prepare photo."
      );

    } finally {

      setBusy(false);
      onBusyChange?.(false);

    }

  }

  function removePhoto() {

    onChange("");
    setError("");

  }

  return (

    <div className="cf-photo-picker">

      <Avatar
        user={{
          fullName: name,
          avatar: value
        }}
        size="large"
      />

      <div className="cf-photo-copy">

        <strong>
          Profile photo <small>Optional</small>
        </strong>

        <p>JPG, PNG or WebP · up to 10 MB</p>

        <div className="cf-photo-actions">

          <button
            type="button"
            className="cf-button cf-secondary-button"
            disabled={busy || disabled}
            onClick={() => input.current?.click()}
          >

            <Camera size={17} />

            {busy
              ? "Preparing..."
              : value
                ? "Change photo"
                : "Add photo"}

          </button>

          {value && (

            <button
              type="button"
              className="cf-remove-photo"
              disabled={busy || disabled}
              onClick={removePhoto}
            >

              <Trash2 size={16} />
              Remove

            </button>

          )}

        </div>

        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={pick}
          disabled={busy || disabled}
          hidden
        />

        {error && (

          <p className="cf-error" role="alert">
            {error}
          </p>

        )}

      </div>

    </div>

  );

}
