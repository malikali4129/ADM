import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { FileTile } from "../components/Visuals";
import { WindowFrame } from "../components/WindowFrame";
import { Icon } from "../design/icons";
import { actions } from "../lib/actions";
import { api } from "../lib/api";
import { formatDuration, formatSpeed } from "../lib/format";
import { t } from "../lib/i18n";
import { formatPct, progressOf } from "../lib/present";
import { isActive, useApp } from "../lib/store";
import { attempt } from "../lib/ui";
import { win } from "../lib/win";

/**
 * OLED-black Dynamic-Island-style floating pill at the top-center of the screen.
 * Starts as a brief progress card and docks upward into a compact pill with a
 * live progress fill; hovering expands it to show active downloads and controls.
 */
export default function PillWindow() {
  const activeItems = useApp(
    useShallow((s) =>
      Object.values(s.items)
        .filter((i) => !i.trashed && (isActive(s.progress[i.id]?.status ?? i.status) || i.status === "queued"))
        .sort((a, b) => a.position - b.position),
    ),
  );
  const progressMap = useApp((s) => s.progress);
  const recentCompleted = useApp(
    useShallow((s) =>
      Object.values(s.items)
        .filter((i) => !i.trashed && (s.progress[i.id]?.status ?? i.status) === "completed")
        .sort((a, b) => b.position - a.position)
        .slice(0, 1),
    ),
  );

  const [hovered, setHovered] = useState(false);
  const [docked, setDocked] = useState(false);
  const [closing, setClosing] = useState(false);
  const hadActiveRef = useRef(false);

  // Brief initial "starting" progress card -> animates/docks upward into the top pill.
  useEffect(() => {
    const timer = window.setTimeout(() => setDocked(true), 420);
    return () => window.clearTimeout(timer);
  }, []);

  const hasActive = activeItems.length > 0;
  if (hasActive) {
    hadActiveRef.current = true;
  }

  // Auto-hide 3.5s after downloads finish (paused while hovered).
  useEffect(() => {
    if (hasActive || hovered || !hadActiveRef.current) return;
    const hideTimer = window.setTimeout(() => {
      setClosing(true);
      window.setTimeout(() => void win.close(), 220);
    }, 3500);
    return () => window.clearTimeout(hideTimer);
  }, [hasActive, hovered]);

  // Aggregate progress across active downloads.
  const totalSpeed = activeItems.reduce((sum, item) => sum + (progressMap[item.id]?.speed || 0), 0);
  const avgFraction =
    activeItems.length > 0
      ? activeItems.reduce((sum, item) => sum + (progressOf(item, progressMap[item.id]).fraction ?? 0), 0) / activeItems.length
      : 1;
  const pct = Math.round(Math.max(0, Math.min(1, avgFraction)) * 100);

  const leadItem = activeItems[0] ?? recentCompleted[0];
  const expanded = hovered || !docked;
  const isCompleted = !hasActive && hadActiveRef.current;

  return (
    <WindowFrame kind="pill" bare className="pill-frame">
      <div className="pill-stage">
        <motion.div
          className={`adm-pill${expanded ? " is-expanded" : ""}${isCompleted ? " is-done" : ""}`}
          initial={{
            opacity: 0,
            y: -14,
            width: 320,
            borderTopLeftRadius: 0,
            borderTopRightRadius: 0,
            borderBottomLeftRadius: 18,
            borderBottomRightRadius: 18,
          }}
          animate={
            closing
              ? { opacity: 0, y: -18 }
              : {
                  opacity: 1,
                  y: 0,
                  width: expanded ? 348 : 240,
                  borderTopLeftRadius: 0,
                  borderTopRightRadius: 0,
                  borderBottomLeftRadius: expanded ? 18 : 16,
                  borderBottomRightRadius: expanded ? 18 : 16,
                }
          }
          transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          role="region"
          aria-label={t("Download progress pill")}
        >
          {/* Progress fill layer behind content */}
          <div
            className="adm-pill__fill"
            style={{ width: `${isCompleted ? 100 : Math.max(4, pct)}%` }}
            aria-hidden="true"
          />

          {/* Compact pill bar (always visible at top of pill) */}
          <div className="adm-pill__bar">
            <span className={`adm-pill__dot${isCompleted ? " is-done" : ""}`} aria-hidden="true">
              <Icon name={isCompleted ? "check" : "arrow-down"} size={11} strokeWidth={2.6} />
            </span>

            <span className="adm-pill__label ellipsis">
              {isCompleted
                ? leadItem
                  ? t("Completed · {name}", { name: leadItem.fileName })
                  : t("Download complete")
                : activeItems.length > 1
                  ? t("{count} downloads", { count: activeItems.length })
                  : leadItem?.fileName ?? t("Downloading…")}
            </span>

            <span className="adm-pill__stat tnum">
              {isCompleted ? "100%" : `${pct}%`}
            </span>
          </div>

          {/* Expanded view on hover or during initial start animation */}
          <AnimatePresence initial={false}>
            {expanded && (
              <motion.div
                className="adm-pill__body"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                {hasActive ? (
                  <div className="adm-pill__list">
                    {activeItems.slice(0, 3).map((item) => {
                      const pr = progressMap[item.id];
                      const p = progressOf(item, pr);
                      const status = pr?.status ?? item.status;
                      const paused = status === "paused";
                      return (
                        <div key={item.id} className="adm-pill__item">
                          <FileTile item={item} size={22} thumbWidth={28} />
                          <div className="adm-pill__meta">
                            <div className="adm-pill__row1">
                              <span className="ellipsis">{item.fileName}</span>
                              <span className="tnum">{formatPct(p.pct)}</span>
                            </div>
                            <div className="adm-pill__track">
                              <span style={{ width: `${Math.max(3, (p.fraction ?? 0) * 100)}%` }} />
                            </div>
                            <div className="adm-pill__row2 tnum">
                              <span>
                                {pr?.speed
                                  ? `${formatSpeed(pr.speed)} · ${t("{time} left", { time: formatDuration(pr.etaSecs) })}`
                                  : status === "queued"
                                    ? t("Queued")
                                    : t("Connecting…")}
                              </span>
                            </div>
                          </div>
                          <div className="adm-pill__actions">
                            <button
                              type="button"
                              className="adm-pill__btn"
                              title={paused ? t("Resume") : t("Pause")}
                              onClick={() => void (paused ? actions.resume([item.id]) : actions.pause([item.id]))}
                            >
                              <Icon name={paused ? "play" : "pause"} size={12} />
                            </button>
                            <button
                              type="button"
                              className="adm-pill__btn"
                              title={t("Cancel")}
                              onClick={() => actions.requestDelete([item.id])}
                            >
                              <Icon name="close" size={12} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="adm-pill__done-msg">
                    {leadItem ? leadItem.fileName : t("All downloads finished")}
                  </div>
                )}

                <div className="adm-pill__foot">
                  <span className="tnum">
                    {hasActive && totalSpeed > 0 ? formatSpeed(totalSpeed) : "ADM"}
                  </span>
                  <div className="adm-pill__foot-btns">
                    <button
                      type="button"
                      className="adm-pill__link"
                      onClick={() => void attempt(api.showMain())}
                    >
                      {t("Open ADM")}
                    </button>
                    <button
                      type="button"
                      className="adm-pill__btn"
                      title={t("Hide pill")}
                      onClick={() => void win.close()}
                    >
                      <Icon name="close" size={11} />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </WindowFrame>
  );
}
