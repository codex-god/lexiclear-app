// Every third-party component is mounted inside <Part id="<component id>" role="<role>">.
// The wrapper marks which components are on screen (data-part), and its error boundary keeps one broken
// component from taking the whole page down.
import React from "react";

class Guard extends React.Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(err) {
    (window.__partErrors = window.__partErrors || {})[this.props.id] = String((err && err.message) || err);
  }
  render() { return this.state.failed ? null : this.props.children; }
}

export function Part({ id, role, className, style, children }) {
  return (
    <div data-part={id} data-role={role || ""} className={className} style={style}>
      <Guard id={id}>{children}</Guard>
    </div>
  );
}

export default Part;
