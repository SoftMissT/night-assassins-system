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
 * Size to give back to a restored sheet: the size it had before minimizing, or the default one when that size is
 * "auto", missing or header-only (the panels use height: 100%, so a short window shows an empty sheet).
 */
export function restoredSheetSize(prior, fallback) {
    const usable = (v) => Number.isFinite(v) && v >= 300;
    return {
        width: usable(prior?.width) ? prior.width : fallback.width,
        height: usable(prior?.height) ? prior.height : fallback.height,
    };
}
/**
 * Ends the window's own CSS transitions (max-width/max-height of minimize/maximize). Core waits for them with a
 * 1 s timeout; on a slow frame rate a late `transitionend` from minimize releases maximize early, and core then
 * clamps the restored height to the still-collapsed max-height (36 px, header only).
 */
function settleTransitions(element) {
    for (const anim of element.getAnimations?.() ?? []) {
        if (anim.transitionProperty) anim.finish();
    }
}
/**
 * Runs minimize/maximize one at a time per window. Core flags the app as minimized at once but adds `.minimized`
 * only after the transition: a restore in that gap (double-click twice, or reopening the sheet) removed the class
 * first, then the pending minimize added it back. Result: `minimized` false, full-size window, content hidden.
 */
function queueWindowOp(app, op) {
    const prev = app._nasWindowOp;
    const next = prev ? prev.then(op, op) : op();
    app._nasWindowOp = next;
    const clear = () => {
        if (app._nasWindowOp === next) app._nasWindowOp = null;
    };
    next.then(clear, clear);
    return next;
}
/**
 * Minimize wrapper. Core unsets min-width/min-height on `.minimized` inside a CSS layer, and the sheet's own
 * min-width/min-height are unlayered, so they win: the window stayed 720x520 with the content hidden (only the
 * title and the X). Inline styles beat both, so they hold the minimum at 0 until the sheet is restored.
 */
export function minimizeSheet(app, minimize) {
    return queueWindowOp(app, async () => {
        const el = app.element;
        if (!el || !app.rendered || app.minimized || !app.options?.window?.minimizable)
            return minimize();
        app._nasPriorSize = {
            width: app.position?.width,
            height: app.position?.height,
        };
        el.style.minWidth = '0px';
        el.style.minHeight = '0px';
        const result = await minimize();
        settleTransitions(el);
        return result;
    });
}
/** Maximize wrapper: brings back the minimums and the size the sheet had before minimizing. */
export function maximizeSheet(app, maximize, fallback) {
    return queueWindowOp(app, async () => {
        if (!app.minimized) return maximize();
        const result = await maximize();
        const el = app.element;
        // Still minimized (core skipped the restore): keep the minimums off.
        if (!el || app.minimized) return result;
        settleTransitions(el);
        el.style.minWidth = '';
        el.style.minHeight = '';
        app.setPosition(restoredSheetSize(app._nasPriorSize, fallback));
        return result;
    });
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
