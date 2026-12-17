* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html,
body {
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #7ec0ee;
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  color: #ffffff;
}

#canvas-container {
  position: fixed;
  inset: 0;
  z-index: 1;
}

.menu-btn {
  position: fixed;
  top: 18px;
  right: 18px;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: rgba(15, 27, 21, 0.68);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.25);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  z-index: 100;
  transition: background 0.2s, transform 0.15s;
}

.menu-btn:hover {
  background: rgba(15, 27, 21, 0.88);
  transform: scale(1.05);
}

.menu-btn span {
  width: 4px;
  height: 4px;
  background-color: #ffd43b;
  border-radius: 50%;
}

.hud {
  position: fixed;
  top: 74px;
  right: 18px;
  width: 300px;
  max-height: calc(100vh - 92px);
  overflow-y: auto;
  padding: 18px;
  border-radius: 16px;
  background: rgba(12, 24, 16, 0.84);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.18);
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.38);
  z-index: 99;
  opacity: 1;
  transform: translateY(0);
  transition: opacity 0.25s ease, transform 0.25s ease, visibility 0.25s;
  visibility: visible;
}

.hud.hidden {
  opacity: 0;
  transform: translateY(-10px);
  pointer-events: none;
  visibility: hidden;
}

.hud-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
  padding-bottom: 8px;
}

.hud-header h2 {
  font-size: 1.08rem;
  font-weight: 700;
  color: #ffd43b;
}

.close-btn {
  background: none;
  border: none;
  color: #fff;
  font-size: 1.5rem;
  cursor: pointer;
  line-height: 1;
  padding: 2px 6px;
}

.close-btn:hover {
  color: #ffd43b;
}

.control-group {
  margin-bottom: 13px;
}

.control-group label {
  display: flex;
  justify-content: space-between;
  font-size: 0.82rem;
  margin-bottom: 6px;
  color: #e2ece4;
}

select {
  width: 100%;
  padding: 7px 10px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: rgba(24, 42, 30, 0.95);
  color: #fff;
  font-size: 0.84rem;
  cursor: pointer;
}

.music-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.music-row button {
  flex: 0 0 auto;
  padding: 7px 12px;
}

.music-row input[type="range"] {
  flex: 1;
}

.status-msg {
  margin-top: 6px;
  font-size: 0.72rem;
  color: #c8dacb;
}

.status-msg code {
  color: #ffd43b;
}

.control-group input[type="range"] {
  width: 100%;
  accent-color: #fcc419;
  cursor: pointer;
}

.actions {
  display: flex;
  gap: 8px;
  margin-top: 14px;
}

button[type="button"] {
  flex: 1;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid rgba(252, 196, 25, 0.35);
  background: rgba(252, 196, 25, 0.14);
  color: #fff4ca;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease, transform 0.1s ease;
}

button[type="button"]:hover {
  background: rgba(252, 196, 25, 0.26);
}

button[type="button"]:active {
  transform: scale(0.97);
}

.hint {
  margin-top: 12px;
  font-size: 0.72rem;
  line-height: 1.35;
  color: #b8c8bc;
  text-align: center;
}

@media (max-width: 600px) {
  .hud {
    right: 14px;
    left: 14px;
    width: auto;
    top: 74px;
  }
    }
