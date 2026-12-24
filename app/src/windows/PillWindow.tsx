import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { FileTile } from "../components/Visuals";
import { WindowFrame } from "../components/WindowFrame";
import { Icon } from "../design/icons";
import { api, inTauri } from "../lib/api";
import { formatDuration, formatSpeed } from "../lib/format";
import { t } from "../lib/i18n";
import { formatPct, progressOf } from "../lib/present";
import { isActive, useApp } from "../lib/store";
import type { PillStyle } from "../lib/types";
import { attempt } from "../lib/ui";
import { win } from "../lib/win";

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

/**
 * Lightweight, GPU-composited OLED Dynamic-Island / Notch / Camera-Dot indicator.
 * - Zero Framer Motion JS physics loop: pure CSS spring-curve transitions on compositor.
 * - Dynamically resizes the OS window tightly to the visible pill/dot bounds so every
 *   pixel around the notch remains 100% clickable in underlying apps.
 */
export default function PillWindow() {
  const general = useApp((s) => s.settings?.general);
  const style: PillStyle = general?.downloadPillStyle ?? "notch";
  const prefWidth = clamp(general?.downloadPillWidth ?? 240, 150, 360);
  const prefHeight = clamp(general?.downloadPillHeight ?? 36, 22, 52);

  const seenActiveIdsRef = useRef<Set<string>>(new Set());

  const activeItems = useApp(
    useShallow((s) =>
      Object.values(s.items)
        .filter((i) => {
          if (i.trashed) return false;
          const st = s.progress[i.id]?.status ?? i.status;
          if (isActive(st) || st === "queued") {
            seenActiveIdsRef.current.add(i.id);
            return true;
          }
          // Keep downloads paused from the notch visible so the user can Resume or Cancel them.
          return st === "paused" && seenActiveIdsRef.current.has(i.id);
        })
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

  const hasActive = activeItems.length > 0;
  const hadActiveRef = useRef(hasActive);
  if (hasActive) hadActiveRef.current = true;

  // Preview mode: opened manually from Settings with no active downloads.
  const isPreview = !hasActive && !hadActiveRef.current;

  const [hovered, setHovered] = useState(false);
  const [previewPaused, setPreviewPaused] = useState(false);
  const [entered, setEntered] = useState(false);
  const [closing, setClosing] = useState(false);
  const shrinkTimerRef = useRef<number | null>(null);
  const pillRef = useRef<HTMLDivElement>(null);

  // Trigger smooth entrance animation on first paint.
  useEffect(() => {
    const raf = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  // Auto-hide 3.5s after downloads finish (never auto-hides in live preview mode or while hovered).
  useEffect(() => {
    if (hasActive || hovered || !hadActiveRef.current) return;
    const hideTimer = window.setTimeout(() => {
      setClosing(true);
      window.setTimeout(() => void win.close(), 200);
    }, 3500);
    return () => window.clearTimeout(hideTimer);
  }, [hasActive, hovered]);

  // Aggregate progress across active downloads (or sample 64% in live preview mode).
  const totalSpeed = isPreview
    ? 18.4 * 1024 * 1024
    : activeItems.reduce((sum, item) => sum + (progressMap[item.id]?.speed || 0), 0);
  const avgFraction = isPreview
    ? 0.64
    : activeItems.length > 0
      ? activeItems.reduce((sum, item) => sum + (progressOf(item, progressMap[item.id]).fraction ?? 0), 0) / activeItems.length
      : 1;
  const pct = Math.round(Math.max(0, Math.min(1, avgFraction)) * 100);

  const handlePauseResume = (e: React.MouseEvent, id: string, isPaused: boolean) => {
    e.stopPropagation();
    if (isPaused) {
      void attempt(api.startItems([id]), t("Could not resume"));
    } else {
      void attempt(api.pauseItems([id]), t("Could not pause"));
    }
  };

  const handleCancelDownload = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    seenActiveIdsRef.current.delete(id);
    const permanent = !(general?.useTrash ?? true);
    void attempt(api.deleteItems([id], false, permanent), t("Could not cancel"));
  };

  const leadItem = activeItems[0] ?? recentCompleted[0];
  const expanded = hovered;
  const isCompleted = !hasActive && hadActiveRef.current;

  // Tight geometry per style (minimal padding so surrounding desktop stays clickable)
  const isDot = style === "dot";
  const isCompact = style === "compact";
  const isCapsule = style === "capsule";
  const isNotch = style === "notch";

  const dotSize = clamp(prefHeight, 22, 48);
  const barHeight = isCompact ? clamp(Math.round(prefHeight * 0.78), 22, 34) : prefHeight;
  const collapsedWidth = isDot ? dotSize : isCompact ? clamp(Math.round(prefWidth * 0.82), 150, 320) : prefWidth;
  const collapsedHeight = isDot ? dotSize : barHeight;
  const expandedWidth = clamp(Math.max(344, prefWidth + 32), 344, 384);

  const topGap = isNotch ? 0 : isCapsule ? 6 : isDot ? 4 : 3;
  const padX = 4;
  const padBottom = 4;

  const visibleCount = Math.min(3, activeItems.length);
  const estimatedExpandedHeight = hasActive
    ? barHeight + 48 + visibleCount * 52
    : isPreview
      ? barHeight + 98
      : barHeight + 76;

  const collapsedWinW = collapsedWidth + padX;
  const collapsedWinH = collapsedHeight + topGap + padBottom;
  const expandedWinW = expandedWidth + padX;
  const expandedWinH = estimatedExpandedHeight + topGap + padBottom;

  // Keep the actual OS window tightly sized to the visible notch/dot/card.
  useLayoutEffect(() => {
    if (!inTauri) return;
    if (shrinkTimerRef.current !== null) {
      window.clearTimeout(shrinkTimerRef.current);
      shrinkTimerRef.current = null;
    }
    if (expanded) {
      void api.resizePill(expandedWinW, expandedWinH);
    } else {
      // Wait for the 200ms collapse transition before shrinking the OS window so nothing clips.
      shrinkTimerRef.current = window.setTimeout(() => {
        shrinkTimerRef.current = null;
        void api.resizePill(collapsedWinW, collapsedWinH);
      }, 210);
    }
    return () => {
      if (shrinkTimerRef.current !== null) {
        window.clearTimeout(shrinkTimerRef.current);
        shrinkTimerRef.current = null;
      }
    };
  }, [expanded, expandedWinW, expandedWinH, collapsedWinW, collapsedWinH]);

  // Immediately fit the OS window on initial mount and whenever settings resize the collapsed pill.
  useLayoutEffect(() => {
    if (!inTauri || expanded) return;
    void api.resizePill(collapsedWinW, collapsedWinH);
  }, [collapsedWinW, collapsedWinH, expanded]);

  // Re-measure expanded card height once mounted so there's zero wasted space below it.
  useLayoutEffect(() => {
    if (!inTauri || !expanded || !pillRef.current) return;
    const h = Math.ceil(pillRef.current.getBoundingClientRect().height) + topGap + padBottom;
    if (h > collapsedWinH && Math.abs(h - expandedWinH) > 4) {
      void api.resizePill(expandedWinW, h);
    }
  }, [expanded, visibleCount, expandedWinW, expandedWinH, collapsedWinH, topGap]);

  const topRadius = isNotch ? 0 : expanded ? 18 : isDot ? 999 : isCapsule ? 999 : 13;
  const bottomRadius = expanded ? 18 : isDot ? 999 : isCapsule ? 999 : isCompact ? 13 : 16;

  // SVG circular progress ring geometry for Camera Dot mode
  const ringR = Math.max(8, dotSize / 2 - 2.4);
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc * (1 - (isCompleted ? 1 : Math.max(0.05, pct / 100)));

  return (
    <WindowFrame kind="pill" bare className="pill-frame">
      <div className="pill-stage" style={{ paddingTop: topGap }}>
        <div
          ref={pillRef}
          className={`adm-pill adm-pill--${style}${expanded ? " is-expanded" : ""}${isCompleted ? " is-done" : ""}${entered && !closing ? " is-open" : ""}`}
          style={{
            width: expanded ? expandedWidth : collapsedWidth,
            borderTopLeftRadius: topRadius,
            borderTopRightRadius: topRadius,
            borderBottomLeftRadius: bottomRadius,
            borderBottomRightRadius: bottomRadius,
          }}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          role="region"
          aria-label={t("Download progress pill")}
        >
          {/* Progress glow + sleek 2px bottom accent hairline (hidden when collapsed in Camera Dot mode) */}
          {(!isDot || expanded) && (
            <>
              <div
                className="adm-pill__fill"
                style={{
                  transform: `scaleX(${isCompleted ? 1 : Math.max(0.04, pct / 100)})`,
                  height: expanded ? barHeight : "100%",
                }}
                aria-hidden="true"
              />
              {!expanded && (
                <div
                  className="adm-pill__line"
                  style={{ transform: `scaleX(${isCompleted ? 1 : Math.max(0.04, pct / 100)})` }}
                  aria-hidden="true"
                />
              )}
            </>
          )}

          {/* Collapsed Camera-Dot view vs Notch/Capsule/Compact bar */}
          {isDot && !expanded ? (
            <div className="adm-pill__camera" style={{ width: dotSize, height: dotSize }}>
              <svg className="adm-pill__ring" width={dotSize} height={dotSize} viewBox={`0 0 ${dotSize} ${dotSize}`} aria-hidden="true">
                <circle
                  cx={dotSize / 2}
                  cy={dotSize / 2}
                  r={ringR}
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth={2.2}
                />
                <circle
                  cx={dotSize / 2}
                  cy={dotSize / 2}
                  r={ringR}
                  fill="none"
                  stroke={isCompleted ? "#2ed3a9" : "#7c79ff"}
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                  transform={`rotate(-90 ${dotSize / 2} ${dotSize / 2})`}
                />
              </svg>
              <span className={`adm-pill__lens${isCompleted ? " is-done" : ""}`}>
                {isCompleted ? (
                  <Icon name="check" size={Math.max(10, Math.round(dotSize * 0.36))} strokeWidth={2.8} />
                ) : (
                  <span className="adm-pill__pulse" />
                )}
              </span>
            </div>
          ) : (
            <div className="adm-pill__bar" style={{ height: barHeight }}>
              <span className={`adm-pill__dot${isCompleted ? " is-done" : ""}`} aria-hidden="true">
                <Icon name={isCompleted ? "check" : "arrow-down"} size={isCompact ? 10 : 11} strokeWidth={2.6} />
              </span>

              {isCompact && !expanded ? (
                <>
                  <span className="adm-pill__label ellipsis">
                    {isCompleted
                      ? t("Done")
                      : totalSpeed > 0
                        ? formatSpeed(totalSpeed)
                        : activeItems.length > 1
                          ? t("{count} active", { count: activeItems.length })
                          : t("Downloading")}
                  </span>
                  <span className="adm-pill__stat tnum">
                    {isCompleted ? "100%" : `${pct}%`}
                  </span>
                </>
              ) : (
                <>
                  <span className="adm-pill__label ellipsis">
                    {isPreview
                      ? t("Live preview")
                      : isCompleted
                        ? leadItem
                          ? t("Completed · {name}", { name: leadItem.fileName })
                          : t("Download complete")
                        : activeItems.length > 1
                          ? t("{count} downloads", { count: activeItems.length })
                          : leadItem?.fileName ?? t("Downloading…")}
                  </span>

                  {!isCompleted && totalSpeed > 0 && (collapsedWidth >= 220 || expanded) && (
                    <span className="adm-pill__speed tnum">{formatSpeed(totalSpeed)}</span>
                  )}

                  <span className="adm-pill__stat tnum">
                    {isCompleted ? "100%" : `${pct}%`}
                  </span>
                </>
              )}
            </div>
          )}

          {/* Expanded panel: mounted only while hovered so collapsed state uses minimal DOM/CPU */}
          {expanded && (
            <div className="adm-pill__body">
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
                                : paused
                                  ? t("Paused")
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
                            onClick={(e) => handlePauseResume(e, item.id, paused)}
                          >
                            <Icon name={paused ? "play" : "pause"} size={12} />
                          </button>
                          <button
                            type="button"
                            className="adm-pill__btn"
                            title={t("Cancel")}
                            onClick={(e) => handleCancelDownload(e, item.id)}
                          >
                            <Icon name="close" size={12} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : isPreview ? (
                <div className="adm-pill__list">
                  <div className="adm-pill__item">
                    <span className="adm-pill__dot" aria-hidden="true">
                      <Icon name="arrow-down" size={12} strokeWidth={2.4} />
                    </span>
                    <div className="adm-pill__meta">
                      <div className="adm-pill__row1">
                        <span className="ellipsis">ADM-1.4.3-Preview.zip</span>
                        <span className="tnum">64%</span>
                      </div>
                      <div className="adm-pill__track">
                        <span style={{ width: "64%" }} />
                      </div>
                      <div className="adm-pill__row2 tnum">
                        <span>{previewPaused ? t("Paused") : "18.4 MB/s · 0:12"}</span>
                      </div>
                    </div>
                    <div className="adm-pill__actions">
                      <button
                        type="button"
                        className="adm-pill__btn"
                        title={previewPaused ? t("Resume") : t("Pause")}
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewPaused((v) => !v);
                        }}
                      >
                        <Icon name={previewPaused ? "play" : "pause"} size={12} />
                      </button>
                      <button
                        type="button"
                        className="adm-pill__btn"
                        title={t("Close preview")}
                        onClick={(e) => {
                          e.stopPropagation();
                          void win.close();
                        }}
                      >
                        <Icon name="close" size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="adm-pill__done-msg">
                  {leadItem ? leadItem.fileName : t("All downloads finished")}
                </div>
              )}

              <div className="adm-pill__foot">
                <span className="tnum">
                  {(hasActive || isPreview) && totalSpeed > 0 ? formatSpeed(totalSpeed) : "ADM"}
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
            </div>
          )}
        </div>
      </div>
    </WindowFrame>
  );
}
