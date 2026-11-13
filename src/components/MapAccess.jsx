import React, { useState } from 'react';
import { Map as MapIcon, X } from 'lucide-react';

const MAP_PASSWORD = 'hebrews';
const MAP_URL = '/mabuhay-map.html';

export default function MapAccess() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const close = () => {
    setOpen(false);
    setPassword('');
    setError('');
  };

  const submit = (e) => {
    e.preventDefault();
    if (password.trim().toLowerCase() === MAP_PASSWORD) {
      close();
      window.open(MAP_URL, '_blank', 'noopener');
    } else {
      setError('Incorrect password.');
    }
  };

  return (
    <>
      <button className="map-fab" onClick={() => setOpen(true)} title="Map">
        <MapIcon size={20} />
      </button>

      {open && (
        <div className="modal" onClick={close}>
          <form className="modal-content map-modal-content" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
            <button type="button" className="btn-icon donation-close" onClick={close} title="Close">
              <X size={18} />
            </button>
            <h2>Subdivision Map</h2>
            <input
              type="password"
              className="map-password-input"
              placeholder="Enter password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(''); }}
              autoFocus
            />
            {error && <p className="tuner-error map-error">{error}</p>}
            <button type="submit" className="btn-primary map-submit">Open Map</button>
          </form>
        </div>
      )}
    </>
  );
}
