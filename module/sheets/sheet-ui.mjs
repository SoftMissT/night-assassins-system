/** Visual helpers shared by the Slayer and Oni sheets. No rules here. */

/**
 * Tab navigation for the Slayer and Oni sheets. Pure: `nav` gets the `active` flag, and `tabs[id]` carries the
 * `active` flag and `cssClass` the templates read as `tabs.<id>.cssClass`.
 */
export function makeTabs(nav, active) {
    return {
        nav: nav.map((n) => ({
            ...n,
            active: n.id === active,
        })),
        tabs: Object.fromEntries(
            nav.map((n) => [
                n.id,
                {
                    active: n.id === active,
                    cssClass: n.id === active ? 'active' : '',
                },
            ])
        ),
    };
}

/**
 * Height to apply when a minimized sheet is restored, or null to keep the window as it is. The sheet's panels use
 * height: 100% with overflow hidden, so an "auto" or header-only window collapses to its frame (empty sheet).
 * `renderedHeight` 0 means "not measured": the stored height is trusted then.
 */
export function restoredSheetHeight(storedHeight, renderedHeight, fallback) {
    const storedUsable = Number.isFinite(storedHeight) && storedHeight >= 300;
    const collapsed = renderedHeight > 0 && renderedHeight < 300;
    return storedUsable && !collapsed ? null : fallback;
}

/**
 * A re-render replaces the DOM, so CSS alone never sees the previous value of a bar.
 * Start each changed bar from the last drawn percentage; the CSS transition does the rest.
 */
export function animateBars(app) {
    const last = app._nasBars ?? {};
    const now = {};
    const moved = [];
    for (const fill of app.element.querySelectorAll('.nas-bar-fill')) {
        const to = fill.style.getPropertyValue('--nas-bar');
        const from = last[fill.dataset.bar];
        now[fill.dataset.bar] = to;
        if (from === undefined || from === to) continue;
        // Core may already have styled the new value: without this, going back starts a transition that the next step cancels.
        fill.style.transition = 'none';
        fill.style.setProperty('--nas-bar', from);
        moved.push([fill, to]);
    }
    app._nasBars = now;
    if (!moved.length) return;
    void app.element.offsetWidth; // paint the old value first
    for (const [fill, to] of moved) {
        fill.style.transition = '';
        fill.style.setProperty('--nas-bar', to);
    }
}
