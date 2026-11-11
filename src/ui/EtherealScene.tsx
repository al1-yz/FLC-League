import { Snowfall } from "./Snowfall";

/**
 * Full-bleed image that is clear on the right and dissolves into blur and mist on the left
 * (D17.2, after `design-references/reference-ethereal-split.png` (private content repo)).
 * With an `opponent` image it becomes a duel: your champion clear on the right, the opponent
 * fading in from the mist on the left. Without an image it falls back to soft drifting light.
 * The mist takes the page's tint (`--tint-1`, `--tint-2`) when a `Tint` wraps it.
 */
export function EtherealScene({
  image,
  opponent,
  snow = false,
  focus = "70% 30%",
}: {
  image?: string;
  opponent?: string;
  snow?: boolean;
  focus?: string;
}) {
  return (
    <div className="ethereal" aria-hidden="true">
      <div className="ethereal__depth">
        {opponent && (
          // Mirrored, so the opponent stands on the left facing your champion.
          <div className="ethereal__opponent">
            <div className="ethereal__mirror">
              {/* eslint-disable-next-line @next/next/no-img-element -- local file */}
              <img src={opponent} alt="" />
            </div>
          </div>
        )}
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element -- local file
          <img src={image} alt="" className={`ethereal__image ${opponent ? "ethereal__image--duel" : ""}`} style={{ objectPosition: focus }} />
        ) : (
          <div className="ethereal__fallback" />
        )}
      </div>
      <div className={`ethereal__blur ${opponent ? "ethereal__blur--duel" : ""}`} />
      <div className="ethereal__mist ethereal__mist--a" />
      <div className="ethereal__mist ethereal__mist--b" />
      {snow && <Snowfall />}
      <div className="ethereal__veil" />
    </div>
  );
}
