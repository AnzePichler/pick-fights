import Image from "next/image";
import { countryFlagSource } from "@/lib/country-flags";
import type { ReactNode } from "react";
import type { PicksFighter } from "./types";
import styles from "./interactions.module.css";

type Props = {
  fighter: PicksFighter;
  odds?: number | null;
  belowRecord?: ReactNode;
  align: "left" | "right";
  onSelect: () => void;
  isLocked?: boolean;
  isSelected?: boolean;
};

export default function FighterSide({
  fighter,
  odds,
  belowRecord,
  align,
  onSelect,
  isLocked = false,
  isSelected = false,
}: Props) {
  const isRight = align === "right";
  const rankLabel = getRankLabel(fighter);

  return (
    <button
      data-fighter-side={align}
      type="button"
      aria-disabled={isLocked}
      aria-pressed={isSelected}
      onClick={(event) => {
        if (isLocked) {
          return;
        }

        event.preventDefault();
        onSelect();
      }}
      className={`${styles.fighter} w-full rounded-2xl p-1.5 md:p-3 ${
        isLocked ? "cursor-default" : "cursor-pointer"
      } ${isRight ? "text-center md:text-right" : "text-center md:text-left"}`}
    >
      <div
        className={`flex min-w-0 flex-col items-center gap-2 md:flex-row md:gap-4 ${
          isRight ? "md:justify-end" : ""
        }`}
      >
        <FighterImage fighter={fighter} align={align} />

        <div className="min-w-0">
          {rankLabel && (
            <p data-fighter-rank
              className={`inline-flex items-center px-1 text-xs font-black md:text-md ${
                rankLabel === "C"
                  ? "mb-0.5 bg-[#ba922d] text-white"
                  : "bg-transparent text-sm text-[#BDBDBD] md:text-lg"
              }`}
            >
              {rankLabel}
            </p>
          )}

          <h2 data-fighter-name className="truncate text-sm font-bold leading-tight text-neutral-800 sm:text-base md:text-2xl">
            {fighter.name}
          </h2>

          <div data-fighter-record
            className={`mt-1 flex flex-wrap items-center justify-center gap-1 text-xs font-[510] text-neutral-500 md:gap-2 md:text-base ${
              isRight ? "md:justify-end" : "md:justify-start"
            }`}
          >
            {!isRight && <CountryFlag fighter={fighter} />}

            {isRight && (
              <span className="md:hidden">
                <CountryFlag fighter={fighter} />
              </span>
            )}

            <span>{fighter.record || "Record unavailable"}</span>
            {rankLabel === "C" && <span data-mobile-champion className={styles.mobileChampion} aria-label="Champion">C</span>}

            {isRight && (
              <span className="hidden md:inline-flex">
                <CountryFlag fighter={fighter} />
              </span>
            )}
          </div>
          {odds != null && <p data-fighter-odds aria-label={`Odds ${odds > 0 ? "+" : ""}${odds}`} className="mt-1.5 text-base font-bold tabular-nums text-neutral-800">{odds > 0 ? "+" : ""}{odds}</p>}
          {belowRecord}
        </div>

      </div>
    </button>
  );
}

function FighterImage({ fighter, align }: { fighter: PicksFighter; align: "left" | "right" }) {
  return (
    <div data-fighter-portrait className={`${styles.portrait} ${align === "right" ? "md:order-last" : ""} h-20 w-20 shrink-0 overflow-hidden rounded-xl sm:h-24 sm:w-24 md:h-36 md:w-36`}>
      <Image
        width={144}
        height={144}
        sizes="(min-width: 768px) 144px, 128px"
        unoptimized={Boolean(fighter.imageUrl && !fighter.imageUrl.startsWith("https://ufc.com/images/") && !fighter.imageUrl.startsWith("https://www.ufc.com/images/"))}
        src={fighter.imageUrl || "/fighter-placeholder.png"}
        alt={fighter.name}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover object-top"
      />
    </div>
  );
}

function CountryFlag({ fighter }: { fighter: PicksFighter }) {
  const flagSource = countryFlagSource(fighter.countryFlagUrl, fighter.country);
  if (!flagSource) return null;

  return (
    <span className="inline-flex h-[18px] w-6 shrink-0 overflow-hidden md:h-[21px] md:w-7">
      <img
        src={flagSource}
        alt={fighter.country || "Country flag"}
        title={fighter.country || undefined}
        width={28}
        height={21}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-contain"
      />
    </span>
  );
}

function getRankLabel(fighter: PicksFighter) {
  if (isChampion(fighter)) return "C";
  if (fighter.ranking != null) return `#${fighter.ranking}`;
  return null;
}

function isChampion(fighter: PicksFighter) {
  const imageUrl = (fighter.imageUrl || "").toUpperCase();
  return imageUrl.includes("BELT");
}
