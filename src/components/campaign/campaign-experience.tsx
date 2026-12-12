"use client";

import Image from "next/image";
import {
  Activity,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Copy,
  FileSearch,
  LockKeyhole,
  Minus,
  Plus,
  RotateCcw,
  ShieldAlert,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
  Search,
  Users,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

function runViewTransition(update: () => void, afterUpdate?: () => void) {
  if (
    typeof document === "undefined"
    || !("startViewTransition" in document)
    || window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    update();
    if (afterUpdate) window.requestAnimationFrame(afterUpdate);
    return;
  }
  const transition = (document as Document & {
    startViewTransition: (cb: () => void) => { updateCallbackDone?: Promise<void> };
  }).startViewTransition(() => {
    flushSync(update);
  });
  if (afterUpdate) {
    if (transition?.updateCallbackDone) {
      transition.updateCallbackDone.then(() => window.requestAnimationFrame(afterUpdate)).catch(() => undefined);
    } else {
      window.requestAnimationFrame(afterUpdate);
    }
  }
}

import "./campaign-mobile.css";

import type { CampaignDefinition, CampaignStrategy, CampaignTurn } from "@/lib/campaign/schema";
import {
  CAMPAIGN_GRADE_BANDS,
  CAMPAIGN_STORAGE_PREFIX,
  advanceCampaign,
  canCommitStrategy,
  commitStrategy,
  createCampaignState,
  getCampaignEnding,
  getCampaignScore,
  getCampaignTurnCopy,
  getChanceBreakdown,
  getObjectiveProgress,
  getStrategyChance,
  investigate,
  objectiveComplete,
  ownerTrustCollapsed,
  resolveCounteroffer,
  restoreCampaignState,
  riskLabel,
  signFreeAgent,
  strategyRequirementsMet,
  type CampaignBanner,
  type CampaignChange,
  type CampaignState,
} from "@/lib/campaign/engine";
import { LAKERS_FREE_AGENTS, freeAgentProfiles, type FreeAgent } from "@/content/lakers-free-agents";

const art: Record<string, string> = {
  "war-room": "/campaign/war-room.png",
  "deadline-board": "/campaign/contract-table.png",
  "contract-table": "/campaign/contract-table.png",
  "playoff-tunnel": "/campaign/playoff-tunnel.png",
  "cp3-lakers": "/campaign/cp3-lakers.webp",
};

const depthChartPositions = ["PG", "SG", "SF", "PF", "C"] as const;

type FocusView = "brief" | "decision";
const focusStepLabel: Record<FocusView, string> = { brief: "Brief", decision: "Decide" };

type PlayerProfile = { height: string; college: string; birthDate: string; href: string };

const playerProfiles: Record<string, PlayerProfile> = {
  "Russell Westbrook": { height: "6'3\"", college: "UCLA", birthDate: "1988-11-12", href: "https://www.basketball-reference.com/players/w/westbru01.html" },
  "Victor Oladipo": { height: "6'4\"", college: "Indiana", birthDate: "1992-05-04", href: "https://www.basketball-reference.com/players/o/oladivi01.html" },
  "Andre Roberson": { height: "6'7\"", college: "Colorado", birthDate: "1991-12-04", href: "https://www.basketball-reference.com/players/r/roberan03.html" },
  "Kevin Durant": { height: "6'9\"", college: "Texas", birthDate: "1988-09-29", href: "https://www.basketball-reference.com/players/d/duranke01.html" },
  "Steven Adams": { height: "7'0\"", college: "Pittsburgh", birthDate: "1993-07-20", href: "https://www.basketball-reference.com/players/a/adamsst01.html" },
  "Chauncey Billups": { height: "6'3\"", college: "Colorado", birthDate: "1976-09-25", href: "https://www.basketball-reference.com/players/b/billuch01.html" },
  "Richard Hamilton": { height: "6'7\"", college: "UConn", birthDate: "1978-02-14", href: "https://www.basketball-reference.com/players/h/hamilri01.html" },
  "Tayshaun Prince": { height: "6'9\"", college: "Kentucky", birthDate: "1980-02-28", href: "https://www.basketball-reference.com/players/p/princta01.html" },
  "Mehmet Okur": { height: "6'11\"", college: "International", birthDate: "1979-05-26", href: "https://www.basketball-reference.com/players/o/okurme01.html" },
  "Ben Wallace": { height: "6'9\"", college: "Virginia Union", birthDate: "1974-09-10", href: "https://www.basketball-reference.com/players/w/wallabe01.html" },
  "Lou Williams": { height: "6'1\"", college: "South Gwinnett HS", birthDate: "1986-10-27", href: "https://www.basketball-reference.com/players/w/willilo02.html" },
  "P.J. Tucker": { height: "6'5\"", college: "Texas", birthDate: "1985-05-05", href: "https://www.basketball-reference.com/players/t/tuckepj01.html" },
  "Josh Huestis": { height: "6'7\"", college: "Stanford", birthDate: "1991-12-19", href: "https://www.basketball-reference.com/players/h/huestjo01.html" },
  "Rodney Hood": { height: "6'8\"", college: "Duke", birthDate: "1992-10-20", href: "https://www.basketball-reference.com/players/h/hoodro01.html" },
  "Carmelo Anthony": { height: "6'7\"", college: "Syracuse", birthDate: "1984-05-29", href: "https://www.basketball-reference.com/players/a/anthoca01.html" },
  "Dwyane Wade": { height: "6'4\"", college: "Marquette", birthDate: "1982-01-17", href: "https://www.basketball-reference.com/players/w/wadedw01.html" },
  "Chris Bosh": { height: "6'11\"", college: "Georgia Tech", birthDate: "1984-03-24", href: "https://www.basketball-reference.com/players/b/boshch01.html" },
  "Rasheed Wallace": { height: "6'11\"", college: "North Carolina", birthDate: "1974-09-17", href: "https://www.basketball-reference.com/players/w/wallara01.html" },
  "George Lynch": { height: "6'8\"", college: "North Carolina", birthDate: "1970-09-03", href: "https://www.basketball-reference.com/players/l/lynchge01.html" },
  "Nazr Mohammed": { height: "6'10\"", college: "Kentucky", birthDate: "1977-09-05", href: "https://www.basketball-reference.com/players/m/mohamna01.html" },
  "Tyson Chandler": { height: "7'1\"", college: "Dominguez HS", birthDate: "1982-10-02", href: "https://www.basketball-reference.com/players/c/chandty01.html" },
  "Shane Battier": { height: "6'8\"", college: "Duke", birthDate: "1978-09-09", href: "https://www.basketball-reference.com/players/b/battish01.html" },
  "Derrick Rose": { height: "6'2\"", college: "Memphis", birthDate: "1988-10-04", href: "https://www.basketball-reference.com/players/r/rosede01.html" },
  "Jimmy Butler": { height: "6'7\"", college: "Marquette", birthDate: "1989-09-14", href: "https://www.basketball-reference.com/players/b/butleji01.html" },
  "Luol Deng": { height: "6'9\"", college: "Duke", birthDate: "1985-04-16", href: "https://www.basketball-reference.com/players/d/denglu01.html" },
  "Carlos Boozer": { height: "6'9\"", college: "Duke", birthDate: "1981-11-20", href: "https://www.basketball-reference.com/players/b/boozeca01.html" },
  "Joakim Noah": { height: "6'11\"", college: "Florida", birthDate: "1985-02-25", href: "https://www.basketball-reference.com/players/n/noahjo01.html" },
  "Taj Gibson": { height: "6'9\"", college: "USC", birthDate: "1985-06-24", href: "https://www.basketball-reference.com/players/g/gibsota01.html" },
  "Kyle Korver": { height: "6'7\"", college: "Creighton", birthDate: "1981-03-17", href: "https://www.basketball-reference.com/players/k/korveky01.html" },
  "C.J. Watson": { height: "6'2\"", college: "Tennessee", birthDate: "1984-04-17", href: "https://www.basketball-reference.com/players/w/watsocj01.html" },
  "Omer Asik": { height: "7'0\"", college: "International", birthDate: "1986-07-04", href: "https://www.basketball-reference.com/players/a/asikom01.html" },
  "Jamal Crawford": { height: "6'5\"", college: "Michigan", birthDate: "1980-03-20", href: "https://www.basketball-reference.com/players/c/crawfja01.html" },
  "Pau Gasol": { height: "7'0\"", college: "International", birthDate: "1980-07-06", href: "https://www.basketball-reference.com/players/g/gasolpa01.html" },
  "Nikola Mirotic": { height: "6'10\"", college: "International", birthDate: "1991-02-11", href: "https://www.basketball-reference.com/players/m/mirotni01.html" },
  "Kirk Hinrich": { height: "6'4\"", college: "Kansas", birthDate: "1981-01-02", href: "https://www.basketball-reference.com/players/h/hinriki01.html" },
  "Mike Dunleavy": { height: "6'9\"", college: "Duke", birthDate: "1980-09-15", href: "https://www.basketball-reference.com/players/d/dunlemi02.html" },
  "Ronnie Brewer": { height: "6'7\"", college: "Arkansas", birthDate: "1985-03-20", href: "https://www.basketball-reference.com/players/b/brewero02.html" },
  "Chris Paul": { height: "6'0\"", college: "Wake Forest", birthDate: "1985-05-06", href: "https://www.basketball-reference.com/players/p/paulch01.html" },
  "Kobe Bryant": { height: "6'6\"", college: "Lower Merion HS", birthDate: "1978-08-23", href: "https://www.basketball-reference.com/players/b/bryanko01.html" },
  "Metta World Peace": { height: "6'7\"", college: "St. John's", birthDate: "1979-11-13", href: "https://www.basketball-reference.com/players/a/artesro01.html" },
  "Andrew Bynum": { height: "7'0\"", college: "St. Joseph HS", birthDate: "1987-10-27", href: "https://www.basketball-reference.com/players/b/bynuman01.html" },
  "Dwight Howard": { height: "6'10\"", college: "SW Atlanta Christian HS", birthDate: "1985-12-08", href: "https://www.basketball-reference.com/players/h/howardw01.html" },
  "Josh McRoberts": { height: "6'10\"", college: "Duke", birthDate: "1987-02-28", href: "https://www.basketball-reference.com/players/m/mcrobjo01.html" },
  "Earl Clark": { height: "6'10\"", college: "Louisville", birthDate: "1988-01-17", href: "https://www.basketball-reference.com/players/c/clarkea01.html" },
  "Anthony Morrow": { height: "6'5\"", college: "Georgia Tech", birthDate: "1985-09-27", href: "https://www.basketball-reference.com/players/m/morroan01.html" },
  "Jodie Meeks": { height: "6'4\"", college: "Kentucky", birthDate: "1987-08-21", href: "https://www.basketball-reference.com/players/m/meeksjo01.html" },

  // Cleveland, 2009-2014 - The Decision
  "Mo Williams": { height: "6'1\"", college: "Alabama", birthDate: "1982-12-19", href: "https://www.basketball-reference.com/players/w/willima01.html" },
  "Daniel Gibson": { height: "6'2\"", college: "Texas", birthDate: "1986-02-27", href: "https://www.basketball-reference.com/players/g/gibsoda01.html" },
  "Delonte West": { height: "6'3\"", college: "Saint Joseph's", birthDate: "1983-07-26", href: "https://www.basketball-reference.com/players/w/westde01.html" },
  "Sasha Pavlovic": { height: "6'7\"", college: "International", birthDate: "1983-11-15", href: "https://www.basketball-reference.com/players/p/pavloal01.html" },
  "Tarence Kinsey": { height: "6'6\"", college: "South Carolina", birthDate: "1984-03-21", href: "https://www.basketball-reference.com/players/k/kinseta01.html" },
  "LeBron James": { height: "6'8\"", college: "St. Vincent-St. Mary HS", birthDate: "1984-12-30", href: "https://www.basketball-reference.com/players/j/jamesle01.html" },
  "Jawad Williams": { height: "6'9\"", college: "North Carolina", birthDate: "1983-02-19", href: "https://www.basketball-reference.com/players/w/willija04.html" },
  "Wally Szczerbiak": { height: "6'7\"", college: "Miami (OH)", birthDate: "1977-03-05", href: "https://www.basketball-reference.com/players/s/szczewa02.html" },
  "Anderson Varejao": { height: "6'11\"", college: "International", birthDate: "1982-09-28", href: "https://www.basketball-reference.com/players/v/varejan01.html" },
  "J.J. Hickson": { height: "6'9\"", college: "NC State", birthDate: "1988-09-04", href: "https://www.basketball-reference.com/players/h/hicksjj01.html" },
  "Joe Smith": { height: "6'10\"", college: "Maryland", birthDate: "1975-07-26", href: "https://www.basketball-reference.com/players/s/smithjo02.html" },
  "Zydrunas Ilgauskas": { height: "7'3\"", college: "International", birthDate: "1975-06-05", href: "https://www.basketball-reference.com/players/i/ilgauzy01.html" },
  "Lorenzen Wright": { height: "6'11\"", college: "Memphis", birthDate: "1975-11-04", href: "https://www.basketball-reference.com/players/w/wrighlo02.html" },
  "Anthony Parker": { height: "6'6\"", college: "Bradley", birthDate: "1975-06-19", href: "https://www.basketball-reference.com/players/p/parkean01.html" },
  "Jamario Moon": { height: "6'8\"", college: "Meridian CC", birthDate: "1980-06-13", href: "https://www.basketball-reference.com/players/m/moonja01.html" },
  "Leon Powe": { height: "6'8\"", college: "California", birthDate: "1984-01-22", href: "https://www.basketball-reference.com/players/p/powele01.html" },
  "Shaquille O'Neal": { height: "7'1\"", college: "LSU", birthDate: "1972-03-06", href: "https://www.basketball-reference.com/players/o/onealsh01.html" },
  "Jarrett Jack": { height: "6'3\"", college: "Georgia Tech", birthDate: "1983-10-28", href: "https://www.basketball-reference.com/players/j/jackja01.html" },
  "Matthew Dellavedova": { height: "6'4\"", college: "Saint Mary's", birthDate: "1990-09-08", href: "https://www.basketball-reference.com/players/d/dellama01.html" },
  "C.J. Miles": { height: "6'6\"", college: "Skyline HS", birthDate: "1987-03-18", href: "https://www.basketball-reference.com/players/m/milescj01.html" },
  "Sergey Karasev": { height: "6'7\"", college: "International", birthDate: "1993-10-26", href: "https://www.basketball-reference.com/players/k/karasse01.html" },
  "Alonzo Gee": { height: "6'6\"", college: "Alabama", birthDate: "1987-05-29", href: "https://www.basketball-reference.com/players/g/geeal01.html" },
  "Spencer Hawes": { height: "7'1\"", college: "Washington", birthDate: "1988-04-28", href: "https://www.basketball-reference.com/players/h/hawessp01.html" },
  "Tyler Zeller": { height: "7'0\"", college: "North Carolina", birthDate: "1990-01-17", href: "https://www.basketball-reference.com/players/z/zellety01.html" },
  "Vince Carter": { height: "6'6\"", college: "North Carolina", birthDate: "1977-01-26", href: "https://www.basketball-reference.com/players/c/cartevi01.html" },
  "Amar'e Stoudemire": { height: "6'10\"", college: "Cypress Creek HS", birthDate: "1982-11-16", href: "https://www.basketball-reference.com/players/s/stoudam01.html" },
  "Antawn Jamison": { height: "6'9\"", college: "North Carolina", birthDate: "1976-06-12", href: "https://www.basketball-reference.com/players/j/jamisan01.html" },
};

const depthChartPlayerProfiles: Record<string, PlayerProfile> = {
  "Cameron Payne": { height: "6'3\"", college: "Murray State", birthDate: "1994-08-08", href: "https://www.basketball-reference.com/players/p/payneca01.html" },
  "Semaj Christon": { height: "6'3\"", college: "Xavier", birthDate: "1992-11-01", href: "https://www.basketball-reference.com/players/c/chrisse01.html" },
  "Alex Abrines": { height: "6'6\"", college: "International", birthDate: "1993-08-01", href: "https://www.basketball-reference.com/players/a/abrinal01.html" },
  "Anthony Morrow": { height: "6'5\"", college: "Georgia Tech", birthDate: "1985-09-27", href: "https://www.basketball-reference.com/players/m/morroan01.html" },
  "Jerami Grant": { height: "6'8\"", college: "Syracuse", birthDate: "1994-03-12", href: "https://www.basketball-reference.com/players/g/grantje01.html" },
  "Kyle Singler": { height: "6'8\"", college: "Duke", birthDate: "1988-05-04", href: "https://www.basketball-reference.com/players/s/singlky01.html" },
  "Domantas Sabonis": { height: "6'11\"", college: "Gonzaga", birthDate: "1996-05-03", href: "https://www.basketball-reference.com/players/s/sabondo01.html" },
  "Nick Collison": { height: "6'10\"", college: "Kansas", birthDate: "1980-10-26", href: "https://www.basketball-reference.com/players/c/collini01.html" },
  "Enes Kanter": { height: "6'10\"", college: "Kentucky", birthDate: "1992-05-20", href: "https://www.basketball-reference.com/players/k/kanteen01.html" },
  "Joffrey Lauvergne": { height: "6'11\"", college: "International", birthDate: "1991-09-30", href: "https://www.basketball-reference.com/players/l/lauvejo01.html" },
  "Chucky Atkins": { height: "5'11\"", college: "South Florida", birthDate: "1974-08-14", href: "https://www.basketball-reference.com/players/a/atkinch01.html" },
  "Lindsey Hunter": { height: "6'2\"", college: "Jackson State", birthDate: "1970-12-03", href: "https://www.basketball-reference.com/players/h/hunteli01.html" },
  "Corliss Williamson": { height: "6'7\"", college: "Arkansas", birthDate: "1973-12-04", href: "https://www.basketball-reference.com/players/w/willico02.html" },
  "Elden Campbell": { height: "6'11\"", college: "Clemson", birthDate: "1968-07-23", href: "https://www.basketball-reference.com/players/c/campbel01.html" },
  "Zeljko Rebraca": { height: "7'0\"", college: "International", birthDate: "1972-04-09", href: "https://www.basketball-reference.com/players/r/rebraze01.html" },
  "Antonio McDyess": { height: "6'9\"", college: "Alabama", birthDate: "1974-09-07", href: "https://www.basketball-reference.com/players/m/mcdyean01.html" },
  "Steve Blake": { height: "6'3\"", college: "Maryland", birthDate: "1980-02-26", href: "https://www.basketball-reference.com/players/b/blakest01.html" },
  "Andrew Goudelock": { height: "6'3\"", college: "Charleston", birthDate: "1988-12-05", href: "https://www.basketball-reference.com/players/g/goudean01.html" },
  "Matt Barnes": { height: "6'7\"", college: "UCLA", birthDate: "1980-03-09", href: "https://www.basketball-reference.com/players/b/barnema02.html" },
  "Troy Murphy": { height: "6'11\"", college: "Notre Dame", birthDate: "1980-05-02", href: "https://www.basketball-reference.com/players/m/murphtr01.html" },
  "Jordan Hill": { height: "6'10\"", college: "Arizona", birthDate: "1987-07-27", href: "https://www.basketball-reference.com/players/h/hilljo01.html" },
  "Antawn Jamison": { height: "6'9\"", college: "North Carolina", birthDate: "1976-06-12", href: "https://www.basketball-reference.com/players/j/jamisan01.html" },
  "Robert Sacre": { height: "7'0\"", college: "Gonzaga", birthDate: "1989-05-06", href: "https://www.basketball-reference.com/players/s/sacrero01.html" },
};

function playerHeadshotUrl(href?: string) {
  const match = href?.match(/\/players\/[a-z]\/([a-z0-9]+)\.html$/i);
  return match ? `https://www.basketball-reference.com/req/202106291/images/headshots/${match[1]}.jpg` : null;
}

function StarterAvatar({ name, position, href }: { name: string; position: string; href?: string }) {
  const [failed, setFailed] = useState(false);
  const src = playerHeadshotUrl(href);
  if (!src || failed) return <b className="player-position">{position}</b>;
  return (
    <span className="player-avatar">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={name} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
      <b className="player-position-tag">{position}</b>
    </span>
  );
}

function ageOnDate(birthDate: string, dateLabel: string) {
  const date = new Date(`${dateLabel} 12:00:00`);
  const [birthYear, birthMonth, birthDay] = birthDate.split("-").map(Number);
  let age = date.getFullYear() - birthYear;
  if (date.getMonth() + 1 < birthMonth || (date.getMonth() + 1 === birthMonth && date.getDate() < birthDay)) age -= 1;
  return age;
}

function mergedRoster(turn: CampaignTurn, state: CampaignState, campaign: CampaignDefinition) {
  const arrivals = state.acquiredPlayers
    .filter((player) => !state.departedPlayers.includes(player.name) && !turn.roster.some((existing) => existing.name === player.name))
    .map((player) => {
      const acquiredTurn = campaign.turns.find((item) => item.id === player.acquiredTurnId);
      const developedStarter = acquiredTurn?.phase.toLowerCase().includes("draft") && turn.year > acquiredTurn.year;
      return { ...player, depth: developedStarter ? 1 : player.depth, status: developedStarter ? "Developed starter" : player.status ?? "New arrival" };
    });
  return [...arrivals, ...turn.roster.filter((player) => !state.departedPlayers.includes(player.name))];
}

export function CampaignExperience({ campaign, sessionId }: { campaign: CampaignDefinition; sessionId: string }) {
  const [state, setState] = useState(() => createCampaignState(campaign, sessionId));
  const [hydrated, setHydrated] = useState(false);
  const [restored, setRestored] = useState(false);
  const [selectedStrategyId, setSelectedStrategyId] = useState<string | null>(null);
  const [influence, setInfluence] = useState(0);
  const [activeAdvisor, setActiveAdvisor] = useState<string | null>(null);
  const [view, setView] = useState<FocusView>("brief");
  const [showObjectives, setShowObjectives] = useState(false);
  const [showBench, setShowBench] = useState(false);
  const [showDecisionTitle, setShowDecisionTitle] = useState(false);
  const [decisionCursor, setDecisionCursor] = useState(0);
  const [mobileAdvisorIndex, setMobileAdvisorIndex] = useState(0);
  const [mobileStrategyIndex, setMobileStrategyIndex] = useState(0);
  const [entering, setEntering] = useState(true);
  const decisionTitleRef = useRef<HTMLHeadingElement>(null);
  const mobileAdvisorListRef = useRef<HTMLDivElement>(null);
  const mobileStrategyListRef = useRef<HTMLDivElement>(null);
  const pendingTimelineAdvanceRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    let saved: CampaignState | null = null;
    try {
      saved = restoreCampaignState(window.localStorage.getItem(`${CAMPAIGN_STORAGE_PREFIX}${sessionId}`), campaign, sessionId);
    } catch {
      // Safari can deny storage in private or restricted browsing. The campaign
      // should still open and play normally for the current tab.
    }
    Promise.resolve().then(() => {
      if (cancelled) return;
      if (saved) {
        setState(saved);
        setDecisionCursor(saved.turnIndex);
        setRestored(saved.decisions.length > 0);
      }
      setHydrated(true);
    });
    return () => { cancelled = true; };
  }, [campaign, sessionId]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(`${CAMPAIGN_STORAGE_PREFIX}${sessionId}`, JSON.stringify(state));
    } catch {
      // Keep the live session playable when persistent storage is unavailable.
    }
  }, [hydrated, sessionId, state]);

  useEffect(() => {
    if (!hydrated || state.stage !== "fallout" || !state.currentOutcome) return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById("campaign-active-desk")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [hydrated, state.currentOutcome, state.stage]);

  useEffect(() => {
    if (!pendingTimelineAdvanceRef.current || (state.stage !== "briefing" && state.stage !== "completed")) return;
    pendingTimelineAdvanceRef.current = false;
    let secondFrame = 0;
    const firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
    return () => {
      window.cancelAnimationFrame(firstFrame);
      window.cancelAnimationFrame(secondFrame);
    };
  }, [state.stage, state.turnIndex]);

  const turn = campaign.turns[state.turnIndex];
  const turnCopy = getCampaignTurnCopy(state, turn);
  const requiresFreeAgentSelection = campaign.id === "lakers-war-room" && turn.id === "dwight-summit";
  const freeAgentSelected = state.flags["free-agent-signed"] === true;
  const focusSteps: FocusView[] = ["brief", "decision"];
  const cursorTurn = campaign.turns[decisionCursor];
  const cursorCopy = getCampaignTurnCopy(state, cursorTurn);
  const strategy = turn.strategies.find((item) => item.id === selectedStrategyId) ?? null;
  const availableStrategies = turn.strategies.filter((item) => strategyRequirementsMet(state, item));
  const freeAgentStrategies = availableStrategies.filter((item) => item.freeAgent);
  const counterofferStrategy = state.pendingStrategyId ? turn.strategies.find((item) => item.id === state.pendingStrategyId) : null;
  const completedObjectives = campaign.objectives.filter((item) => objectiveComplete(state, item.condition)).length;
  const roster = mergedRoster(turn, state, campaign);
  const titleObservationKey = hydrated ? state.turnIndex : -1;
  const visibleMobileAdvisorIndex = Math.min(mobileAdvisorIndex, Math.max(turn.advisors.length - 1, 0));
  const visibleMobileStrategyIndex = Math.min(mobileStrategyIndex, Math.max(availableStrategies.length - 1, 0));

  useEffect(() => {
    const title = decisionTitleRef.current;
    if (!title) return;

    let frame = 0;
    const updateTitle = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const commandBar = document.querySelector<HTMLElement>(".campaign-command-bar");
        const commandBottom = commandBar?.getBoundingClientRect().bottom ?? 0;
        setShowDecisionTitle(title.getBoundingClientRect().bottom <= commandBottom);
      });
    };

    updateTitle();
    window.addEventListener("scroll", updateTitle, { passive: true });
    window.addEventListener("resize", updateTitle);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateTitle);
      window.removeEventListener("resize", updateTitle);
    };
  }, [titleObservationKey]);

  function selectStrategy(id: string) {
    runViewTransition(() => {
      setSelectedStrategyId(id);
      setInfluence(0);
    });
    window.setTimeout(() => document.getElementById("commit-panel")?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
  }

  function browseDecision(direction: -1 | 1) {
    const next = Math.max(0, Math.min(state.turnIndex, decisionCursor + direction));
    if (next === decisionCursor) return;
    runViewTransition(() => {
      setDecisionCursor(next);
      setSelectedStrategyId(null);
      setActiveAdvisor(null);
      setMobileAdvisorIndex(0);
      setMobileStrategyIndex(0);
      setEntering(false);
    });
    window.setTimeout(() => document.getElementById("campaign-active-desk")?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
  }

  function browseMobileStrategy(direction: -1 | 1) {
    const next = Math.max(0, Math.min(availableStrategies.length - 1, visibleMobileStrategyIndex + direction));
    setMobileStrategyIndex(next);
    const list = mobileStrategyListRef.current;
    const item = list?.children.item(next) as HTMLElement | null;
    item?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "start" });
  }

  function browseMobileAdvisor(direction: -1 | 1) {
    const next = Math.max(0, Math.min(turn.advisors.length - 1, visibleMobileAdvisorIndex + direction));
    setMobileAdvisorIndex(next);
    const items = mobileAdvisorListRef.current?.querySelectorAll<HTMLElement>(":scope > button");
    items?.item(next)?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "start" });
  }

  function showFocusView(nextView: FocusView) {
    if (nextView === view) return;
    runViewTransition(
      () => {
        if (nextView === "decision") setEntering(false);
        setView(nextView);
        if (nextView === "decision") setMobileStrategyIndex(0);
      },
      () => {
        document.getElementById("campaign-active-desk")?.scrollIntoView({ behavior: "smooth", block: "start" });
      },
    );
  }

  function commit() {
    if (!strategy) return;
    runViewTransition(() => {
      setState((current) => commitStrategy(current, campaign, strategy.id, influence));
      setSelectedStrategyId(null);
      setInfluence(0);
      setRestored(false);
    });
  }

  function respond(response: "accept" | "decline") {
    runViewTransition(() => {
      setState((current) => resolveCounteroffer(current, campaign, response));
    });
  }

  function signFreeAgentPlayer(agent: FreeAgent) {
    runViewTransition(() => {
      setState((current) => signFreeAgent(current, campaign, {
        name: agent.name,
        number: agent.number,
        position: agent.position,
        blurb: agent.blurb,
        capCost: agent.capCost,
        effects: agent.effects,
      }));
      setRestored(false);
    });
  }

  function nextTurn() {
    const next = advanceCampaign(state, campaign);
    pendingTimelineAdvanceRef.current = true;
    runViewTransition(() => {
      setState(next);
      setDecisionCursor(next.turnIndex);
      setSelectedStrategyId(null);
      setInfluence(0);
      setActiveAdvisor(null);
      setShowBench(false);
      setMobileAdvisorIndex(0);
      setMobileStrategyIndex(0);
      setEntering(false);
      setView("brief");
    });
  }

  function restart() {
    try {
      window.localStorage.removeItem(`${CAMPAIGN_STORAGE_PREFIX}${sessionId}`);
    } catch {
      // The in-memory reset below is enough when Safari blocks storage.
    }
    runViewTransition(() => {
      setState(createCampaignState(campaign, sessionId));
      setSelectedStrategyId(null);
      setInfluence(0);
      setRestored(false);
      setDecisionCursor(0);
      setMobileAdvisorIndex(0);
      setMobileStrategyIndex(0);
      setView("brief");
    });
  }

  if (state.stage === "completed") return <CampaignEndingView campaign={campaign} state={state} onRestart={restart} />;

  return (
    <main id="main-content" className={`campaign-page${entering ? " campaign-entering" : ""}`} data-campaign={campaign.id}>
      <header className="campaign-command-bar campaign-command-simple">
        <div className={`command-identity${showDecisionTitle || view === "decision" || decisionCursor !== state.turnIndex ? " showing-decision" : ""}`}><div>{showDecisionTitle || view === "decision" || decisionCursor !== state.turnIndex ? <><strong>{cursorCopy.headline}</strong><small>Decision {decisionCursor + 1} · {cursorTurn.phase}</small></> : <><strong>{campaign.role}</strong><small>{campaign.organization}</small></>}</div><b className="command-mobile-turn">Decision {decisionCursor + 1} of {campaign.turns.length}</b></div>
        <div className="command-decision-nav">
          <button type="button" aria-label="Previous decision" title="Previous decision" disabled={decisionCursor === 0} onClick={() => browseDecision(-1)}><ChevronLeft size={19} /></button>
          <div className="command-progress" aria-label={`Decision ${decisionCursor + 1} of ${campaign.turns.length}`}><span>Decision {decisionCursor + 1} / {campaign.turns.length}</span><span className="progress-track"><span className="progress-fill" style={{ width: `${((decisionCursor + 1) / campaign.turns.length) * 100}%` }} /></span></div>
          <button type="button" aria-label="Next decision" title="Next decision" disabled={decisionCursor === state.turnIndex} onClick={() => browseDecision(1)}><ChevronRight size={19} /></button>
        </div>
        {state.banners.length ? <div className="command-banners" aria-label={`${state.banners.length} championship${state.banners.length === 1 ? "" : "s"} won`}><Trophy size={15} /><b>{state.banners.length}</b><span>{state.banners.length === 1 ? "title" : "titles"}</span></div> : null}
        <button
          type="button"
          className="campaign-scorebug"
          aria-label={`View objectives: ${completedObjectives} of ${campaign.objectives.length} on track`}
          aria-expanded={showObjectives}
          aria-controls="campaign-objectives"
          onClick={() => setShowObjectives((open) => !open)}
        >
          <Target size={15} aria-hidden="true" />
          <strong>{completedObjectives}/{campaign.objectives.length}</strong>
        </button>
        <button type="button" onClick={restart} aria-label="Restart campaign"><RotateCcw size={16} /><span>Restart</span></button>
      </header>

      {restored ? <div className="campaign-resume"><Check size={15} /> Operations room restored at {turn.date}.<button type="button" aria-label="Dismiss restore notice" onClick={() => setRestored(false)}><X size={15} /></button></div> : null}

      <section id="campaign-story-header" className="campaign-hero campaign-hero-simple" data-art={turn.artKey}>
        <Image src={art[turn.artKey]} alt="" fill priority={state.turnIndex === 0} sizes="100vw" />
        <div className="campaign-hero-scrim" />
        <div className="campaign-hero-content">
          <div className="campaign-date">{turn.date} · {turn.phase}</div>
          <h1 ref={decisionTitleRef}>{turnCopy.headline}</h1>
          <div className="campaign-deadline"><Clock3 size={15} /><span>Decision window:</span><strong>{turn.deadline}</strong></div>
          <div className="campaign-roster" aria-label="Team roster">
            <p>Starting five <button type="button" className="depth-toggle" aria-expanded={showBench} onClick={() => setShowBench((open) => !open)}><Users size={13} /> {showBench ? "Hide depth chart" : "Full depth chart"}</button></p>
            <div className="starting-five">
              {depthChartPositions.map((position) => {
                const starter = roster.filter((player) => player.position === position).sort((a, b) => (a.depth ?? 1) - (b.depth ?? 1))[0];
                if (!starter) return null;
                const profile = playerProfiles[starter.name];
                return <article key={position}>
                  <a href={profile?.href} target="_blank" rel="noreferrer" aria-label={`View ${starter.name} on Basketball Reference`}>
                    <StarterAvatar name={starter.name} position={position} href={profile?.href} />
                    <span>
                      <strong>{starter.name}</strong>
                      <small className="starter-meta">
                        {profile ? <><span>{profile.height} · {profile.college}</span><span>Age {ageOnDate(profile.birthDate, turn.date)}{starter.status ? ` · ${starter.status}` : ""}</span></> : <span>Player profile{starter.status ? ` · ${starter.status}` : ""}</span>}
                      </small>
                    </span>
                  </a>
                </article>;
              })}
            </div>
            <div className={`bench-panel-shell${showBench ? " open" : ""}`} aria-hidden={!showBench}>
              <div className="bench-panel" aria-label="Second unit and reserves">
                {depthChartPositions.map((position) => {
                const bench = roster.filter((player) => player.position === position).sort((a, b) => (a.depth ?? 1) - (b.depth ?? 1)).slice(1);
                  return bench.map((player, benchIndex) => {
                    const profile = playerProfiles[player.name] ?? depthChartPlayerProfiles[player.name] ?? freeAgentProfiles[player.name];
                    return <a href={profile?.href} target="_blank" rel="noreferrer" tabIndex={showBench ? 0 : -1} aria-label={`View ${player.name} on Basketball Reference`} key={player.name}>
                      <b>{position}</b>
                      <strong>{player.name}</strong>
                      <small>#{player.number}{profile ? ` · ${profile.height} · ${profile.college} · Age ${ageOnDate(profile.birthDate, turn.date)}` : ""} · {benchIndex === 0 ? "Second unit" : "Reserve"}{player.status ? ` · ${player.status}` : ""}</small>
                    </a>;
                  });
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className={`mobile-depth-drawer-layer${showBench ? " open" : ""}`} aria-hidden={!showBench}>
        <button type="button" className="mobile-depth-backdrop" aria-label="Close depth chart" tabIndex={showBench ? 0 : -1} onClick={() => setShowBench(false)} />
        <section className="mobile-depth-drawer" role="dialog" aria-modal={showBench} aria-label="Full depth chart">
          <header>
            <div><h2>Full depth chart</h2></div>
            <button type="button" aria-label="Close depth chart" tabIndex={showBench ? 0 : -1} onClick={() => setShowBench(false)}><X size={18} /></button>
          </header>
          <div className="mobile-depth-list">
            {depthChartPositions.map((position) => {
              const players = roster.filter((player) => player.position === position).sort((a, b) => (a.depth ?? 1) - (b.depth ?? 1));
              return <div className="mobile-depth-group" key={position}>
                <b>{position}</b>
                <div>
                  {players.map((player, playerIndex) => {
                    const profile = playerProfiles[player.name] ?? depthChartPlayerProfiles[player.name] ?? freeAgentProfiles[player.name];
                    return <a href={profile?.href} target="_blank" rel="noreferrer" tabIndex={showBench ? 0 : -1} aria-label={`View ${player.name} on Basketball Reference`} key={player.name}>
                      <span><strong>{player.name}</strong><small>#{player.number}{profile ? ` · ${profile.height} · ${profile.college} · Age ${ageOnDate(profile.birthDate, turn.date)}` : ""}{player.status ? ` · ${player.status}` : ""}</small></span>
                      <em>{playerIndex === 0 ? "Starter" : playerIndex === 1 ? "Second unit" : "Reserve"}</em>
                    </a>;
                  })}
                </div>
              </div>;
            })}
          </div>
        </section>
      </div>

      <div className={`objective-drawer-layer${showObjectives ? " open" : ""}`} aria-hidden={!showObjectives}>
        <button type="button" className="objective-drawer-backdrop" aria-label="Close objectives" tabIndex={showObjectives ? 0 : -1} onClick={() => setShowObjectives(false)} />
        <section id="campaign-objectives" className="objective-drawer" role="dialog" aria-modal={showObjectives} aria-label="Campaign objectives">
          <div className="objective-drawer-head"><p className="campaign-label"><Target size={15} /> What you&apos;re aiming for</p><button type="button" aria-label="Close objectives" tabIndex={showObjectives ? 0 : -1} onClick={() => setShowObjectives(false)}><X size={16} /></button></div>
          <p className="objective-drawer-progress"><strong>{completedObjectives}/{campaign.objectives.length}</strong> objectives currently on track</p>
          <ObjectiveTracker campaign={campaign} state={state} />
          <MetricLegend campaign={campaign} />
        </section>
      </div>

      {decisionCursor < state.turnIndex ? (
        <DecisionReview campaign={campaign} state={state} decisionIndex={decisionCursor} />
      ) : state.stage === "fallout" && state.currentOutcome ? (
        <FalloutView state={state} campaign={campaign} onContinue={nextTurn} />
      ) : (
        <div id="campaign-active-desk" className="campaign-focus-shell">
          <nav className="campaign-stepper" aria-label="Decision steps">
            {focusSteps.map((step, index) => <button type="button" aria-label={focusStepLabel[step]} key={step} className={view === step ? "active" : ""} onClick={() => showFocusView(step)}><span aria-hidden="true">{index + 1}</span>{focusStepLabel[step]}</button>)}
          </nav>

          {view === "brief" ? <section id="campaign-brief-step" className="focus-stage focus-brief" aria-labelledby="focus-brief-title">
            <div className="focus-stage-heading"><h2 id="focus-brief-title">{turnCopy.brief}</h2></div>
            {state.briefingNews.length ? <div className="focus-news">{state.briefingNews.map((news) => {
              const isBanner = news.changes.some((change) => change.scope === "banner");
              return <article key={news.headline} className={isBanner ? "news-banner" : news.acquiredPlayer ? "news-player" : ""}>{isBanner ? <b className="news-trophy"><Trophy size={16} /></b> : news.acquiredPlayer ? <b className="news-player-position">{news.acquiredPlayer.position}</b> : null}<strong>{news.headline}</strong><p>{news.detail}</p></article>;
            })}</div> : null}
            <div className="mobile-advisor-nav" aria-label="Advisor navigation">
              <span>{visibleMobileAdvisorIndex + 1} of {turn.advisors.length}</span>
              <div><button type="button" aria-label="Previous advisor" disabled={visibleMobileAdvisorIndex === 0} onClick={() => browseMobileAdvisor(-1)}><ChevronLeft size={17} /></button><button type="button" aria-label="Next advisor" disabled={visibleMobileAdvisorIndex === turn.advisors.length - 1} onClick={() => browseMobileAdvisor(1)}><ChevronRight size={17} /></button></div>
            </div>
            <div className="focus-advisors" ref={mobileAdvisorListRef} onScroll={(event) => {
              const list = event.currentTarget;
              const items = Array.from(list.querySelectorAll<HTMLElement>(":scope > button"));
              if (items.length <= 1) return;
              const nearest = items.reduce((best, item, index) => Math.abs(item.offsetLeft - list.scrollLeft) < Math.abs(items[best].offsetLeft - list.scrollLeft) ? index : best, 0);
              setMobileAdvisorIndex(nearest);
            }}>
              <p className="campaign-label"><Users size={14} /> What your advisors see</p>
              {turn.advisors.map((message) => {
                const advisor = campaign.relationships.find((item) => item.key === message.advisorId);
                const open = activeAdvisor === message.advisorId;
                return <button type="button" className={open ? "open" : ""} aria-expanded={open} onClick={() => setActiveAdvisor(open ? null : message.advisorId)} key={message.advisorId}><span className={`advisor-avatar ${message.stance}`}>{initials(advisor?.name ?? "Advisor")}</span><span><small>{advisor?.role}</small><strong>{message.subject}</strong><span className="advisor-detail" aria-hidden={!open}><span>{message.body}</span></span></span><ChevronRight size={16} /></button>;
              })}
            </div>
            <details className="focus-history"><summary>What happened in our history</summary><p>{turnCopy.historicalContext}</p></details>
            <button className="button button-primary focus-next" type="button" onClick={() => showFocusView("decision")}>Continue to decision <ArrowRight size={17} /></button>
          </section> : null}

          {view === "decision" ? <section id="campaign-decision-step" className="focus-stage focus-decision" aria-labelledby="strategy-heading">
            <div className="focus-stage-heading"><h2 id="strategy-heading">{requiresFreeAgentSelection ? "Build the 2012–13 roster" : "Choose one direction"}</h2></div>
            {requiresFreeAgentSelection ? <section className="free-agent-decision" aria-labelledby="free-agent-market-title">
              <div><p className="campaign-label">Part 1 of 2 · Required</p><h3 id="free-agent-market-title">Choose one free agent</h3><p>Your signing joins the roster immediately and changes the cap available for the Howard decision.</p></div>
              <FreeAgentWire state={state} onSign={signFreeAgentPlayer} />
            </section> : null}
            {!requiresFreeAgentSelection || freeAgentSelected ? <>
              {requiresFreeAgentSelection ? <div id="lakers-decision-part-two" className="decision-part-heading"><p className="campaign-label">Part 2 of 2 · Required</p><h3>Set the franchise direction</h3><p>Now decide whether to chase Dwight Howard or commit to the core around your new signing.</p></div> : null}
              <details className="focus-decision-intel">
                <summary><span><FileSearch size={16} /> Optional scouting reports</span><b>{state.resources.intel} {state.resources.intel === 1 ? "report" : "reports"} left <ChevronRight size={16} /></b></summary>
                <div>
                  <p>Opening a report costs intel that never resets. Revealed information immediately updates the forecasts below.</p>
                  <div className="intel-actions focus-intel-actions">
                    {turn.investigations.map((item) => {
                      const revealed = state.investigatedIds.includes(item.id);
                      return <button type="button" className={revealed ? "revealed" : ""} disabled={revealed || state.resources.intel < item.intelCost} onClick={() => runViewTransition(() => setState((current) => investigate(current, campaign, item.id)))} key={item.id}><span>{revealed ? <Check size={17} /> : <FileSearch size={17} />}</span><span><strong>{item.label}</strong><small>{revealed ? item.reveal : item.description}</small></span><b>{revealed ? "Revealed" : `${item.intelCost} intel`}</b></button>;
                    })}
                  </div>
                </div>
              </details>
              {freeAgentStrategies.length ? <section className="free-agent-board" aria-labelledby="free-agent-title"><div><h3 id="free-agent-title">Choose the player attached to your direction</h3><p>This board only appears when the market can materially change the timeline.</p></div><div>{freeAgentStrategies.map((item) => <button type="button" className={selectedStrategyId === item.id ? "selected" : ""} onClick={() => selectStrategy(item.id)} key={item.id}><span>{item.freeAgent!.position}</span><strong>{item.freeAgent!.name}</strong><small>{item.freeAgent!.note}</small><ChevronRight size={17} /></button>)}</div></section> : null}
              <div className="mobile-strategy-nav" aria-label="Strategy navigation">
                <span>Option {visibleMobileStrategyIndex + 1} of {availableStrategies.length}</span>
                <div><button type="button" aria-label="Previous strategy" disabled={visibleMobileStrategyIndex === 0} onClick={() => browseMobileStrategy(-1)}><ChevronLeft size={17} /></button><button type="button" aria-label="Next strategy" disabled={visibleMobileStrategyIndex === availableStrategies.length - 1} onClick={() => browseMobileStrategy(1)}><ChevronRight size={17} /></button></div>
              </div>
              <div className="strategy-list focus-strategy-list" ref={mobileStrategyListRef} onScroll={(event) => {
                const list = event.currentTarget;
                const maximum = list.scrollWidth - list.clientWidth;
                if (maximum <= 0 || availableStrategies.length <= 1) return;
                setMobileStrategyIndex(Math.round((list.scrollLeft / maximum) * (availableStrategies.length - 1)));
              }}>
                {availableStrategies.map((item) => {
                  const chance = getStrategyChance(state, campaign, item, 0);
                  return <button type="button" className={selectedStrategyId === item.id ? "selected" : ""} onClick={() => selectStrategy(item.id)} key={item.id}><span className="strategy-copy"><small>{item.approach}</small><strong>{item.title}</strong><p>{item.summary}</p>{item.acquisition ? <em className="strategy-scout">{item.acquisition.hint}</em> : null}</span><span className={`strategy-risk risk-${riskLabel(chance).toLowerCase()}`}><small>Forecast</small><strong>{chance}%</strong></span><ChevronRight size={20} /></button>;
                })}
              </div>
              {strategy ? <CommitPanel strategy={strategy} state={state} campaign={campaign} influence={influence} onInfluence={setInfluence} onCancel={() => runViewTransition(() => setSelectedStrategyId(null))} onCommit={commit} /> : null}
            </> : <div className="decision-part-locked"><LockKeyhole size={17} /><span><strong>Part 2 unlocks after your signing</strong><small>Choose a free agent above to continue the decision.</small></span></div>}
            <div className="focus-snapshot" aria-label="Current campaign state">
              {campaign.resources.slice(0, 4).map((item) => <span key={item.key} title={item.description}><small>{item.shortLabel}</small><strong>{state.resources[item.key]}</strong></span>)}
            </div>
            <MetricLegend campaign={campaign} />
            <button className="focus-back-link" type="button" onClick={() => showFocusView("brief")}><ChevronLeft size={15} /> Back to brief</button>
          </section> : null}
        </div>
      )}

      {decisionCursor === state.turnIndex && state.stage === "negotiation" && counterofferStrategy?.counteroffer ? <NegotiationOverlay campaign={campaign} state={state} strategy={counterofferStrategy} onResponse={respond} /> : null}
    </main>
  );
}

// The Lakers' August 2012 decision includes a searchable free-agent pool. The
// user can sign exactly one player before committing the summer's main choice.
function FreeAgentWire({ state, onSign }: { state: CampaignState; onSign: (agent: FreeAgent) => void }) {
  const [query, setQuery] = useState("");
  const signed = state.flags["free-agent-signed"] === true;
  const signedName = state.acquiredPlayers.find((player) => player.status === "Free-agent signing")?.name;
  const cap = state.resources["cap-flexibility"] ?? 0;
  const normalized = query.trim().toLowerCase();
  const results = LAKERS_FREE_AGENTS.filter((agent) =>
    !normalized
    || agent.name.toLowerCase().includes(normalized)
    || agent.position.toLowerCase().includes(normalized)
    || agent.tag.toLowerCase().includes(normalized),
  );

  return (
    <section className="free-agent-wire" aria-label="Free agent market">
      {signed ? (
        <div className="free-agent-signed-card">
          <Check size={16} aria-hidden="true" />
          <div><strong>Signed: {signedName}</strong><small>You have used your one free-agent signing for this campaign.</small></div>
        </div>
      ) : (
        <>
          <div className="free-agent-search">
            <Search size={15} aria-hidden="true" />
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name, position, or role…" aria-label="Search free agents" />
            <span>{cap} cap left</span>
          </div>
          <ul className="free-agent-list">
            {results.map((agent) => {
              const affordable = cap >= agent.capCost;
              return (
                <li key={agent.id}>
                  <div className="free-agent-meta">
                    <b className="free-agent-position">{agent.position}</b>
                    <div>
                      <a href={agent.href} target="_blank" rel="noreferrer" aria-label={`View ${agent.name} on Basketball Reference`}>{agent.name}</a>
                      <small>{agent.tag} · OVR {agent.rating} · {agent.height} · {agent.college}</small>
                      <p>{agent.blurb}</p>
                    </div>
                  </div>
                  <div className="free-agent-actions">
                    <span className="free-agent-terms"><b>+{agent.power} power</b><em>−{agent.capCost} cap</em></span>
                    <button type="button" className="button button-primary" disabled={!affordable} onClick={() => onSign(agent)}>{affordable ? "Sign" : "No cap"}</button>
                  </div>
                </li>
              );
            })}
            {results.length === 0 ? <li className="free-agent-empty">No free agents match &ldquo;{query}&rdquo;.</li> : null}
          </ul>
        </>
      )}
    </section>
  );
}

function ObjectiveTracker({ campaign, state }: { campaign: CampaignDefinition; state: CampaignState }) {
  const progress = getObjectiveProgress(state, campaign);
  return (
    <div className="objective-tracker">
      {progress.map((item) => {
        const percent = item.current !== null && item.target !== null ? Math.max(0, Math.min(100, (item.current / item.target) * 100)) : null;
        return <div className={item.met ? "met" : ""} key={item.id}>
          <span className="objective-check">{item.met ? <Check size={14} /> : <Activity size={14} />}</span>
          <div>
            <strong>{item.label}{item.primary ? <b>Primary</b> : null}</strong>
            <small>{item.description}</small>
            {percent !== null ? <span className="objective-meter"><span className="progress-track"><span className="progress-fill" style={{ width: `${percent}%` }} /></span><em>{item.current} / {item.target}</em></span> : <span className="objective-status">{item.met ? "Secured" : "Not yet"}</span>}
          </div>
        </div>;
      })}
    </div>
  );
}

function MetricLegend({ campaign }: { campaign: CampaignDefinition }) {
  return (
    <details className="metric-legend">
      <summary>What do these numbers mean?</summary>
      <ul>
        {campaign.resources.map((item) => <li key={item.key}><strong>{item.label}</strong><span>{item.description}</span></li>)}
        {campaign.relationships.map((item) => <li key={item.key}><strong>{item.name} trust</strong><span>{item.role}. Relationships run 0–100 and shape which endings and objectives you can reach.</span></li>)}
      </ul>
    </details>
  );
}

function CommitPanel({ strategy, state, campaign, influence, onInfluence, onCancel, onCommit }: { strategy: CampaignStrategy; state: CampaignState; campaign: CampaignDefinition; influence: number; onInfluence: (value: number) => void; onCancel: () => void; onCommit: () => void }) {
  const breakdown = getChanceBreakdown(state, campaign, strategy, influence);
  const chance = breakdown.total;
  const influenceBudget = state.resources.influence ?? 0;
  const maxInfluence = Math.min(2, Math.max(0, influenceBudget - (strategy.costs.influence ?? 0)));
  const canCommit = canCommitStrategy(state, strategy, influence, campaign);
  const requiredResources = { ...strategy.costs, influence: (strategy.costs.influence ?? 0) + influence };
  const shortfalls = Object.entries(requiredResources).flatMap(([key, cost]) => {
    const missing = cost - (state.resources[key] ?? 0);
    return missing > 0 ? [`${missing} more ${resourceLabel(campaign, key)}`] : [];
  });
  const needsFreeAgent = campaign.id === "lakers-war-room" && campaign.turns[state.turnIndex]?.id === "dwight-summit" && state.flags["free-agent-signed"] !== true;
  const unavailableReason = needsFreeAgent ? "Choose a free agent in Part 1 before committing this direction." : shortfalls.length ? `You need ${shortfalls.join(" and ")} to commit this strategy.` : "This strategy's campaign requirement has not been met.";
  const breakdownText = [
    `${breakdown.base}% base`,
    ...[
      { label: "intel", value: breakdown.investigation },
      { label: "cohesion", value: breakdown.cohesion },
      { label: "influence", value: breakdown.influence },
    ].filter((part) => part.value !== 0).map((part) => `${part.value > 0 ? "+" : "−"} ${Math.abs(part.value)}% ${part.label}`),
  ].join(" ");
  const rawSum = breakdown.base + breakdown.investigation + breakdown.cohesion + breakdown.influence;
  const capNote = rawSum !== chance ? (rawSum > chance ? " (capped at 98%)" : " (floor of 5%)") : "";
  return <section id="commit-panel" className="commit-panel"><div className="commit-heading"><div><p className="campaign-label">Commitment desk</p><h2>{strategy.title}</h2></div><button type="button" onClick={onCancel} aria-label="Close commitment desk"><X size={18} /></button></div>{strategy.acquisition ? <p className="commit-scout">Scouting whisper: {strategy.acquisition.hint} {strategy.acquisition.always ? "Commit" : "Succeed"}, and you&apos;ll find out who it is.</p> : null}<div className="commit-grid"><div className="forecast-dial"><span>Modeled success</span><strong>{chance}%</strong><span className="progress-track"><span className="progress-fill" style={{ width: `${chance}%` }} /></span><small>{riskLabel(chance)} risk profile</small><p className="chance-breakdown" aria-label="How this forecast is calculated">{breakdownText} = {chance}%{capNote}</p></div><div className="influence-control"><span>Spend influence to raise the odds</span><div><button type="button" disabled={influence <= 0} onClick={() => onInfluence(influence - 1)} aria-label="Decrease influence"><Minus size={16} /></button><strong>{influence}</strong><button type="button" disabled={influence >= maxInfluence} onClick={() => onInfluence(influence + 1)} aria-label="Increase influence"><Plus size={16} /></button></div><small>Each point adds 12% to this forecast and is gone for the rest of the campaign. You have {influenceBudget} influence left{strategy.costs.influence ? ` (this strategy already costs ${strategy.costs.influence})` : ""}.</small></div><div className="commit-costs"><span>Immediate cost</span>{Object.keys(strategy.costs).length ? Object.entries(strategy.costs).map(([key, value]) => <strong key={key}>−{value} {resourceLabel(campaign, key)}</strong>) : <strong>No fixed cost</strong>}{influence ? <strong>−{influence} influence boost</strong> : null}</div></div>{!canCommit ? <p className="commit-warning" role="status"><ShieldAlert size={16} />{unavailableReason}</p> : null}<button className="button button-primary commit-action" type="button" disabled={!canCommit} onClick={onCommit}><LockKeyhole size={17} /> {canCommit ? "Commit strategy" : "Resources required"} <ArrowRight size={17} /></button></section>;
}

function FalloutView({ state, campaign, onContinue }: { state: CampaignState; campaign: CampaignDefinition; onContinue: () => void }) {
  const outcome = state.currentOutcome!;
  const acquiredPlayers = outcome.acquiredPlayers ?? (outcome.acquiredPlayer ? [outcome.acquiredPlayer] : []);
  const ownershipEndedRun = ownerTrustCollapsed(state, campaign);
  const final = state.turnIndex === campaign.turns.length - 1 || ownershipEndedRun;
  const advanceLabel = ownershipEndedRun ? "Face ownership" : final ? "See your legacy" : "Advance the timeline";
  const bannerChange = outcome.changes.find((change) => change.scope === "banner");
  const progress = getObjectiveProgress(state, campaign);
  const changedKeys = new Map(outcome.changes.filter((change) => typeof change.before === "number" && typeof change.after === "number").map((change) => [`${change.scope}:${change.key}`, (change.after as number) - (change.before as number)]));
  return <section id="campaign-active-desk" className="campaign-fallout" aria-live="polite">
    {bannerChange ? <div className="banner-celebration"><span className="banner-trophy"><Trophy size={26} /></span><p>Championship won</p><strong>{String(bannerChange.value)}</strong><small>The banner goes to the rafters. It counts toward your objectives and legacy score.</small></div> : null}
    {acquiredPlayers.length ? <div id="new-arrival" className="player-reveal"><p>{acquiredPlayers.length === 1 ? "Your new arrival" : "Your new arrivals"}</p><div className="player-reveal-list">{acquiredPlayers.map((player) => {
      const profile = playerProfiles[player.name] ?? depthChartPlayerProfiles[player.name] ?? freeAgentProfiles[player.name];
      return <div className="player-reveal-card" key={player.name}><span className="reveal-player-position">{player.position}</span><div><small>{profile ? `${profile.height} · ${profile.college} · Age ${ageOnDate(profile.birthDate, campaign.turns[state.turnIndex].date)}` : "Joins the depth chart"}</small>{profile ? <a className="player-reveal-link" href={profile.href} target="_blank" rel="noreferrer" aria-label={`View ${player.name} on Basketball Reference`}>{player.name}</a> : <strong>{player.name}</strong>}<p>{player.blurb}</p></div></div>;
    })}</div></div> : null}
    <div className="fallout-broadcast"><p>Timeline update</p><h1>{outcome.headline}</h1><p>{outcome.detail}</p></div>
    <button className="button button-primary fallout-advance-mobile" type="button" onClick={onContinue}>{advanceLabel}<ArrowRight size={17} /></button>
    <div className="fallout-lower">
      <div>
        <p className="campaign-label">Immediate movement</p>
        <ChangeList changes={outcome.changes} />
        <div className="fallout-pulse" aria-label="Objective progress after this decision">
          <p className="campaign-label"><Target size={14} /> Campaign pulse</p>
          {progress.map((item) => {
            const condition = campaign.objectives.find((objective) => objective.id === item.id)?.condition;
            const delta = condition ? changedKeys.get(`${condition.scope}:${condition.key}`) : undefined;
            return <div className={item.met ? "met" : ""} key={item.id}><span>{item.met ? <Check size={13} /> : <Activity size={13} />}</span><strong>{item.label}</strong>{item.current !== null && item.target !== null ? <em>{item.current} / {item.target}</em> : <em>{item.met ? "Secured" : "Not yet"}</em>}{delta ? <b className={delta > 0 ? "up" : "down"}>{delta > 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}{delta > 0 ? `+${delta}` : delta}</b> : null}</div>;
          })}
        </div>
      </div>
      <div className="decision-receipt"><span>Decision {state.turnIndex + 1} resolved</span><strong>{state.decisions[state.decisions.length - 1]?.strategyTitle}</strong><small>Forecast {state.decisions[state.decisions.length - 1]?.chance}% · Resolution {state.decisions[state.decisions.length - 1]?.roll}</small><button className="button button-primary" type="button" onClick={onContinue}>{advanceLabel}<ArrowRight size={17} /></button></div>
    </div>
  </section>;
}

function DecisionReview({ campaign, state, decisionIndex }: { campaign: CampaignDefinition; state: CampaignState; decisionIndex: number }) {
  const turn = campaign.turns[decisionIndex];
  const turnCopy = getCampaignTurnCopy(state, turn);
  const decision = state.decisions.find((item) => item.turnId === turn.id);
  if (!decision) return null;
  return <section id="campaign-active-desk" className="decision-review" aria-labelledby="decision-review-title">
    <header><p className="campaign-label">Decision {decisionIndex + 1} recap · {turn.date}</p><span className={decision.success ? "success" : "setback"}>{decision.success ? "Call landed" : "Setback"}</span><h1 id="decision-review-title">{decision.headline}</h1><p>{turnCopy.headline}</p></header>
    <div className="decision-review-grid"><div><span>Your call</span><strong>{decision.strategyTitle}</strong><small>Forecast {decision.chance}% · Resolution {decision.roll}</small></div><div><span>Immediate movement</span><ChangeList changes={decision.changes} /></div></div>
  </section>;
}

function NegotiationOverlay({ campaign, state, strategy, onResponse }: { campaign: CampaignDefinition; state: CampaignState; strategy: CampaignStrategy; onResponse: (value: "accept" | "decline") => void }) {
  const offer = strategy.counteroffer!;
  const advisor = campaign.relationships.find((item) => item.key === offer.advisorId);
  return <div className="negotiation-overlay" role="dialog" aria-modal="true" aria-labelledby="counteroffer-title"><div className="negotiation-room"><div className="negotiation-visual"><Image src="/campaign/contract-table.png" alt="" fill sizes="45vw" /><div /></div><article><div className="negotiation-person"><span>{initials(advisor?.name ?? "Advisor")}</span><div><strong>{advisor?.name}</strong><small>{advisor?.role}</small></div></div><h1 id="counteroffer-title">{offer.title}</h1><p>{offer.detail}</p><div className="negotiation-state"><span>Current leverage</span><strong>{state.pendingResolution?.chance}%</strong><small>The first move landed. This term decides what the agreement costs.</small></div><div className="negotiation-actions"><button className="button button-primary" type="button" onClick={() => onResponse("accept")}><Check size={17} /> {offer.acceptLabel}</button><button className="button button-quiet" type="button" onClick={() => onResponse("decline")}><ShieldAlert size={17} /> {offer.declineLabel}</button></div></article></div></div>;
}

function ObjectiveBoard({ campaign, state }: { campaign: CampaignDefinition; state: CampaignState }) {
  return <section className="ops-panel"><div className="campaign-panel-heading"><span><Target size={15} /> Objectives</span></div><div className="campaign-objectives">{campaign.objectives.map((item) => { const complete = objectiveComplete(state, item.condition); return <div className={complete ? "complete" : ""} key={item.id}><span>{complete ? <Check size={14} /> : <Activity size={14} />}</span><div><strong>{item.label}{item.primary ? <b>Primary</b> : null}</strong><small>{item.description}</small></div></div>; })}</div></section>;
}

type DecisionIdentity = "bold" | "collaborative" | "patient" | "adaptive" | "disciplined";

function decisionIdentity(approach: string): DecisionIdentity {
  const value = approach.toLowerCase();
  if (/shared|player|trust|loyal|transparent|continuity/.test(value)) return "collaborative";
  if (/patient|future|controlled|balanced|low risk|financial|depth|system/.test(value)) return "patient";
  if (/spacing|modern|structural|matchup|film|offense|your timeline/.test(value)) return "adaptive";
  if (/discipline|right way|defen|rim protection|anchor/.test(value)) return "disciplined";
  return "bold";
}

function alternateHistoryParagraphs(campaign: CampaignDefinition, state: CampaignState, endingSummary: string) {
  const choices = state.decisions.flatMap((decision) => {
    const turn = campaign.turns.find((item) => item.id === decision.turnId);
    const strategy = turn?.strategies.find((item) => item.id === decision.strategyId);
    return strategy ? [{ decision, strategy }] : [];
  });
  if (!choices.length) return [endingSummary];

  const identityCounts = choices.reduce<Record<DecisionIdentity, number>>((counts, choice) => {
    const identity = decisionIdentity(choice.strategy.approach);
    counts[identity] += 1;
    return counts;
  }, { bold: 0, collaborative: 0, patient: 0, adaptive: 0, disciplined: 0 });
  const identity = (Object.entries(identityCounts) as [DecisionIdentity, number][]).sort((a, b) => b[1] - a[1])[0][0];
  const failed = state.decisions.filter((decision) => !decision.success);
  const bannerCount = state.banners.length;
  const relationshipValues = campaign.relationships.map((item) => state.relationships[item.key] ?? item.initialValue);
  const averageTrust = relationshipValues.reduce((total, value) => total + value, 0) / Math.max(relationshipValues.length, 1);
  const cohesion = state.resources["team-cohesion"] ?? 50;
  const competitivePower = state.resources["competitive-power"] ?? 50;
  const capFlexibility = state.resources["cap-flexibility"] ?? 50;
  const aligned = averageTrust >= 62 && cohesion >= 62;
  const powerfulButFractured = competitivePower >= 78 && averageTrust < 52;
  const flexible = capFlexibility >= 32;

  const voices: Record<string, Record<DecisionIdentity, string>> = {
    "pistons-war-room": {
      bold: "You ran Detroit's front office like an assembly line with the safety guards removed: if a move added horsepower, you pulled the lever.",
      collaborative: "You built Detroit the way its best teams defend—five people moving like one machine, with no passenger bigger than the rotation.",
      patient: "You kept the Motor City engine below the redline, saving enough fuel for May while everyone else begged you to floor it in February.",
      adaptive: "You treated every series like Woodward Avenue under construction: reroute early, ignore the horns, and make sure your lane is open in June.",
      disciplined: "This was Detroit basketball with every bolt tightened: protect the paint, trust the work, and let prettier teams explain the loss afterward.",
    },
    "rose-war-room": {
      bold: "You managed Chicago with lake-wind nerve—cold in the face, loud around the edges, and never interested in waiting for calmer weather.",
      collaborative: "You gave Chicago's stars a shared steering wheel and discovered that the city of broad shoulders looks better when nobody carries it alone.",
      patient: "You refused to let Chicago turn another superstar into a ghost story, protecting tomorrow even while the United Center demanded tonight.",
      adaptive: "You rebuilt the Bulls like an L map: every route looked strange until the connections started delivering people exactly where they needed to be.",
      disciplined: "You ran the Bulls on Chicago winter rules—layer up, guard every inch, and never confuse discomfort with an emergency.",
    },
    "kd-war-room": {
      bold: "You tried to outrun the storm on open prairie, betting that enough speed and nerve could make Oklahoma City feel like the center of the league.",
      collaborative: "In a town where every whisper crosses Bricktown by lunch, you made shared trust the Thunder's most important small-market advantage.",
      patient: "You treated Oklahoma City's window like water on the plains: precious, finite, and too important to spill for one loud night.",
      adaptive: "You kept moving the Thunder's pressure system until opponents stopped knowing where the next strike—or the next lineup—would come from.",
      disciplined: "You put hard borders around a team built on emotion, proving that thunder is louder when somebody knows exactly when to call the storm.",
    },
    "lakers-war-room": {
      bold: "You ran the Lakers like a studio betting the whole slate on one franchise picture—loud, expensive, and impossible to ignore anywhere on Figueroa.",
      collaborative: "You made two alpha guards co-authors instead of rivals, and the most watched locker room in sports learned to share a marquee.",
      patient: "You treated Kobe's remaining miles like water in a drought—rationed, guarded, and never spent on a night that didn't matter.",
      adaptive: "You kept redrawing the plan like the 405 at rush hour—new lanes, new exits, whatever kept the era moving toward June.",
      disciplined: "You ran the purple and gold on house rules: defend the glamour with structure, and let the highlights take care of themselves.",
    },
  };
  const neutralVoice: Record<DecisionIdentity, string> = {
    bold: "You chose momentum over escape routes and made every decision with the window already moving.",
    collaborative: "You treated shared trust as seriously as talent and cap space.",
    patient: "You protected the long view when the room wanted an immediate answer.",
    adaptive: "You kept changing the plan until the roster finally fit the moment.",
    disciplined: "You built clear rules and trusted them when the pressure arrived.",
  };
  const identitySentence = (voices[campaign.id] ?? neutralVoice)[identity];

  let resultSentence: string;
  if (campaign.id === "pistons-war-room") {
    resultSentence = bannerCount >= 2 ? `${bannerCount} banners rolled off the line—enough chrome to turn an experiment into a Detroit model.` : bannerCount === 1 ? `One banner made it out of the factory${failed.length ? ", dents and all" : " without a recall"}.` : "The factory kept humming, but no banner came off the line.";
  } else if (campaign.id === "rose-war-room") {
    resultSentence = bannerCount >= 2 ? `${bannerCount} banners climbed into the United Center rafters, and Chicago finally got a dynasty without first writing an elegy.` : bannerCount === 1 ? `One banner reached the United Center rafters${failed.length ? ", carrying every bruise from the road up" : " before doubt could catch the parade"}.` : "The United Center rafters stayed unchanged, but the Rose era no longer reads like an obituary.";
  } else if (campaign.id === "kd-war-room") {
    resultSentence = bannerCount >= 2 ? `${bannerCount} storms ended in confetti, and the prairie stopped being treated like a temporary address for superstars.` : bannerCount === 1 ? `One storm ended in confetti${failed.length ? ", after the forecast missed more than once" : " and before the coast could call anyone away"}.` : "The storm never ended in confetti, but Oklahoma City kept control of its own forecast.";
  } else if (campaign.id === "lakers-war-room") {
    resultSentence = bannerCount >= 2 ? `${bannerCount} banners joined the Forum blue and gold in the rafters, and the veto that never happened became the league's sorest subject.` : bannerCount === 1 ? `One banner reached the Staples Center rafters${failed.length ? ", scuffed from the climb up Figueroa" : " right on the December 2011 schedule"}.` : "No new banner reached the rafters, but the Chris Paul Lakers stopped being a hypothetical.";
  } else {
    resultSentence = bannerCount >= 2 ? `${bannerCount} championships turned the branch into an era.` : bannerCount === 1 ? "One championship made the alternate timeline real." : "No championship closed the argument.";
  }

  let costSentence: string;
  if (campaign.id === "pistons-war-room") {
    costSentence = aligned ? "Better yet, the locker room finished tuned to the same frequency." : powerfulButFractured ? "The engine was fast; the bolts holding the room together were another story." : flexible ? "You even left the next mechanic a stocked toolbox." : "The horsepower was real, and so was the bill under the hood.";
  } else if (campaign.id === "rose-war-room") {
    costSentence = aligned ? "For once, Chicago's basketball argument ended with everyone pulling in the same direction." : powerfulButFractured ? "The contender survived; another Chicago feud moved into the building with it." : flexible ? "You left the next move loaded on the card instead of charging it to the future." : "Chicago got the run, then found the receipt tucked beneath the confetti.";
  } else if (campaign.id === "kd-war-room") {
    costSentence = aligned ? "Durant, Westbrook, and the room still shared the same sky when it was over." : powerfulButFractured ? "The Thunder stayed dangerous even after the room stopped agreeing on where the lightning belonged." : flexible ? "The smallest market in the fight still had one more move in its pocket." : "The window stayed open, but the prairie wind carried away trust, money, or both.";
  } else if (campaign.id === "lakers-war-room") {
    costSentence = aligned ? "And for once, the drama stayed on the court instead of in the hallways." : powerfulButFractured ? "The team stayed a monster; the marriage behind it quietly filed for separation." : flexible ? "You even left the next blockbuster loaded on the table instead of charging it to the future." : "The stars got their era, and the invoice followed them down Figueroa.";
  } else {
    costSentence = aligned ? "The organization still believed in the method." : powerfulButFractured ? "Winning power grew faster than shared belief." : flexible ? "Another move remained available." : "The final ledger carried a real cost.";
  }

  return [`${identitySentence} ${resultSentence} ${costSentence}`];
}

const RECAP_SLIDES = 5;
const RECAP_HOLD_MS = 5500;

// Eases toward the target so the legacy score ticks up like a broadcast counter.
function useCountUp(target: number, active: boolean, reduced: boolean) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active || reduced) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / 1400, 1);
      setValue(Math.round(target * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, target, reduced]);
  // Reduced motion lands on the total immediately instead of animating to it.
  if (reduced) return active ? target : 0;
  return value;
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(callback: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(subscribeReducedMotion, () => window.matchMedia(REDUCED_MOTION_QUERY).matches, () => false);
}

// Wrapped-style reveal: the verdict lands one beat at a time before the full
// record opens. Auto-advances like a story reel; reduced motion clicks through.
function EndingRecap({ campaign, state, onFinish }: { campaign: CampaignDefinition; state: CampaignState; onFinish: () => void }) {
  const ending = getCampaignEnding(state, campaign);
  const score = getCampaignScore(state, campaign);
  const wins = state.decisions.filter((decision) => decision.success).length;
  const [slide, setSlide] = useState(0);
  const reduced = usePrefersReducedMotion();
  const last = slide === RECAP_SLIDES - 1;
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  useEffect(() => {
    if (reduced || last) return;
    const timer = window.setTimeout(() => setSlide((value) => value + 1), RECAP_HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [slide, reduced, last]);
  const total = useCountUp(score.total, slide === 3, reduced);
  const advance = () => runViewTransition(() => (last ? onFinish() : setSlide((value) => value + 1)));
  return (
    <main id="main-content" className="ending-recap">
      <Image src="/campaign/war-room.png" alt="" fill priority sizes="100vw" />
      <div className="ending-recap-scrim" aria-hidden="true" />
      <div className="ending-recap-progress" aria-hidden="true">{Array.from({ length: RECAP_SLIDES }, (_, index) => <i key={index} className={index < slide ? "done" : index === slide ? "live" : undefined} />)}</div>
      <button className="ending-recap-skip" type="button" onClick={onFinish}>Skip to the record</button>
      {/* The stage is a tap target like a story reel; the buttons carry keyboard access. */}
      <div className="ending-recap-stage" onClick={advance}>
        <div className="ending-recap-card" key={slide} aria-live="polite">
          {slide === 0 ? <><p className="campaign-label">Final edition</p><h1>{campaign.title}</h1><p className="ending-recap-line">The room went quiet. Here is what history says.</p></> : null}
          {slide === 1 ? <><p className="campaign-label">The calls</p><span className="ending-recap-big">{wins}</span><p className="ending-recap-line">{wins} of {state.decisions.length} calls landed the way you drew them up.</p></> : null}
          {slide === 2 ? <><p className="campaign-label">The banners</p>{state.banners.length ? <><div className="ending-banners">{state.banners.map((banner) => <span key={banner.id}><Trophy size={15} /> {banner.label}</span>)}</div><p className="ending-recap-line">The rafters remember.</p></> : <><span className="ending-recap-big ending-recap-zero">0</span><p className="ending-recap-line">No banner in this timeline. The argument stays open.</p></>}</> : null}
          {slide === 3 ? <><p className="campaign-label">Legacy score</p><span className="ending-recap-big">{total.toLocaleString()}</span><span className={`legacy-grade legacy-grade-${score.grade[0].toLowerCase()}`}>{score.grade}</span><p className="ending-recap-line">{score.percent}% of everything this timeline had on the table.</p></> : null}
          {slide === 4 ? <><p className="campaign-label">{ending.eyebrow}</p><h1>{ending.title}</h1><button className="button ending-recap-open" type="button" onClick={onFinish}>Open the full record <ArrowRight size={17} /></button></> : null}
        </div>
        {last ? null : <p className="ending-recap-hint" aria-hidden="true">Tap to continue</p>}
      </div>
    </main>
  );
}

// Pennants show the year big on its own line, so drop it from the label.
function bannerTitle(banner: CampaignBanner) {
  return banner.label.replace(String(banner.year), "").trim() || banner.label;
}

function CampaignEndingView({ campaign, state, onRestart }: { campaign: CampaignDefinition; state: CampaignState; onRestart: () => void }) {
  const ending = getCampaignEnding(state, campaign);
  const alternateHistory = alternateHistoryParagraphs(campaign, state, ending.summary);
  const score = getCampaignScore(state, campaign);
  const completed = campaign.objectives.filter((item) => objectiveComplete(state, item.condition));
  const [copyingPng, setCopyingPng] = useState(false);
  const [pngCopied, setPngCopied] = useState(false);
  const [pngSaved, setPngSaved] = useState(false);
  const [pngCopyFailed, setPngCopyFailed] = useState(false);
  const [recapDone, setRecapDone] = useState(false);
  async function copyPng() {
    setCopyingPng(true);
    setPngCopied(false);
    setPngCopyFailed(false);
    try {
      // Safari only honours a clipboard write inside the tap that triggered it.
      // Awaiting the poster first spends that activation and the write is denied,
      // so hand ClipboardItem the pending render and let it resolve afterwards.
      const png = buildCampaignResultPng(campaign, state).then((blob) => {
        if (!blob) throw new Error("The result poster produced no image.");
        return blob;
      });
      await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
      setPngCopied(true);
      window.setTimeout(() => setPngCopied(false), 2500);
    } catch {
      // Clipboard images are unavailable in some browsers and in private modes.
      // Save the poster instead so the run is still shareable.
      const saved = await downloadCampaignResultPng(campaign, state);
      if (saved) {
        setPngSaved(true);
        window.setTimeout(() => setPngSaved(false), 2500);
      } else {
        setPngCopyFailed(true);
      }
    } finally { setCopyingPng(false); }
  }
  if (!recapDone) return <EndingRecap campaign={campaign} state={state} onFinish={() => setRecapDone(true)} />;
  return <main id="main-content" className="campaign-ending"><section className="ending-image"><Image src="/campaign/war-room.png" alt="An empty basketball operations room overlooking the arena" fill priority sizes="100vw" /><div />{state.banners.length ? <div className="ending-rafters" aria-label={`${state.banners.length} championship banner${state.banners.length === 1 ? "" : "s"} raised`}>{state.banners.map((banner) => <div key={banner.id} className="rafter-banner"><strong>{banner.year}</strong><span>{bannerTitle(banner)}</span></div>)}</div> : null}<article><p>{ending.eyebrow}</p><h1>{ending.title}</h1></article><div className={completed.length === campaign.objectives.length ? "ending-strip ending-strip-complete" : "ending-strip"}><div className="ending-strip-row"><span>{completed.length} of {campaign.objectives.length} objectives secured</span><span>{state.banners.length ? `${state.banners.length} banner${state.banners.length === 1 ? "" : "s"} in the rafters` : "No banner raised in this timeline"}</span></div></div></section><section className="ending-report"><div className="ending-summary"><div className="legacy-score" aria-label={`Legacy score ${score.total}, grade ${score.grade}`}><div className="legacy-score-head"><div><p className="campaign-label">Legacy score</p><strong>{score.total.toLocaleString()}</strong></div><span className={`legacy-grade legacy-grade-${score.grade[0].toLowerCase()}`}>{score.grade}</span></div><p className="legacy-grade-scale">{score.percent}% of {score.max.toLocaleString()} possible · {CAMPAIGN_GRADE_BANDS.filter((band) => band.grade.length === 1).map((band) => `${band.grade} ${band.minimum}%+`).join(" · ")}</p><ul>{score.lines.map((line) => <li key={line.label}><span><strong>{line.label}</strong><small>{line.detail}</small></span><b>{line.points > 0 ? `+${line.points.toLocaleString()}` : "0"}</b></li>)}</ul></div><div className="ending-share-dock"><button className="button result-copy-png ending-copy-action" type="button" disabled={copyingPng} onClick={copyPng}><Copy size={16} /> {copyingPng ? "Copying PNG…" : pngCopied ? "PNG copied" : pngSaved ? "Saved to your device" : pngCopyFailed ? "Try again" : "Copy result as PNG"}</button></div><div className="ending-alternate-history"><p className="campaign-label">Your alternate history</p><div className="ending-alternate-copy">{alternateHistory.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div></div>{state.acquiredPlayers.length ? <div className="ending-signings"><p className="campaign-label">New acquisitions</p><ul>{state.acquiredPlayers.map((player) => { const profile = playerProfiles[player.name] ?? depthChartPlayerProfiles[player.name] ?? freeAgentProfiles[player.name]; return <li key={player.name}><span className="ending-signing-pos">{player.position}</span>{profile ? <a href={profile.href} target="_blank" rel="noreferrer" aria-label={`View ${player.name} on Basketball Reference`}>{player.name}</a> : <strong>{player.name}</strong>}<small>#{player.number}</small></li>; })}</ul></div> : null}<div className="ending-decisions">{state.decisions.map((decision, index) => <div key={decision.turnId}><span>{index + 1}</span><div><small>{decision.year}</small><strong>{decision.strategyTitle}</strong><p>{decision.headline}</p></div></div>)}</div></div><aside><div className="history-comparison"><p className="campaign-label">The history you replaced</p><h2>Our universe</h2><p>{campaign.realHistory}</p></div><ObjectiveBoard campaign={campaign} state={state} /><button className="button button-quiet" type="button" onClick={onRestart}><RotateCcw size={17} /> Run the room again</button></aside></section></main>;
}

const POSTER_INK = "#0e0e0c";
const POSTER_PANEL = "#171614";
const POSTER_PAPER_100 = "#f0ebe0";
const POSTER_PAPER_200 = "#d8d1c4";
const POSTER_PAPER_400 = "#9e9689";
const POSTER_ORANGE = "#de661f";
const POSTER_RULE = "#2a2824";
const POSTER_RULE_STRONG = "#3d3a34";
const POSTER_FONT = 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const POSTER_GRADE_STYLES: Record<string, { color: string; background: string; ring: string }> = {
  S: { color: "#d4a644", background: "#1f1c14", ring: "#d4a644" },
  A: { color: "#4b948b", background: "#141d1c", ring: "#4b948b" },
  B: { color: "#de661f", background: "#1f1712", ring: "#de661f" },
  C: { color: "#9e9689", background: "#171614", ring: "#2a2824" },
  D: { color: "#c44a42", background: "#1f1414", ring: "#c44a42" },
};

// Fallback for browsers that refuse image writes to the clipboard: save the
// poster to the device instead of leaving the player with nothing.
async function downloadCampaignResultPng(campaign: CampaignDefinition, state: CampaignState) {
  try {
    const blob = await buildCampaignResultPng(campaign, state);
    if (!blob) return false;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ripple-${campaign.storySlug}-result.png`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

async function buildCampaignResultPng(campaign: CampaignDefinition, state: CampaignState) {
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  const width = 1600;
  const margin = 110;
  canvas.width = width;
  const context = canvas.getContext("2d");
  if (!context) return;
  const ending = getCampaignEnding(state, campaign);
  const score = getCampaignScore(state, campaign);

  const setFont = (weight: number, size: number, tracking = "0px") => {
    context.font = `${weight} ${size}px ${POSTER_FONT}`;
    context.letterSpacing = tracking;
  };

  // Measure pass: wrapping determines the poster height before anything is drawn.
  setFont(800, 84, "-0.5px");
  const titleLines = wrapCanvasLines(context, ending.title, 930, 3);
  setFont(400, 29);
  const summaryLines = wrapCanvasLines(context, ending.summary, 900, 4);

  const headerBottom = 216;
  const eyebrowBase = headerBottom + 88;
  const titleBase = eyebrowBase + 110;
  const summaryBase = titleBase + (titleLines.length - 1) * 98 + 74;
  const summaryEnd = summaryBase + (summaryLines.length - 1) * 46;
  const cardTop = 282;
  const signings = state.acquiredPlayers;
  const cardBottom = cardTop + 300;
  const signingsHeaderY = cardBottom + 48;
  const signingsRow = 68;
  const signingsEnd = signings.length ? signingsHeaderY + 44 + (signings.length - 1) * signingsRow + 44 : cardBottom;
  const bannerTop = Math.max(summaryEnd + 24, signingsEnd + 24, cardTop + 304) + 64;
  const sectionKickerBase = bannerTop + 128;
  const sectionHeadBase = sectionKickerBase + 52;
  const rowsTop = sectionHeadBase + 34;
  const rowHeight = 142;
  const rowsEnd = rowsTop + state.decisions.length * rowHeight;
  const footerRuleY = rowsEnd + 52;
  const footerBase = footerRuleY + 54;
  canvas.height = footerBase + 58;

  context.fillStyle = POSTER_INK;
  context.fillRect(0, 0, width, canvas.height);
  context.fillStyle = POSTER_ORANGE;
  context.fillRect(0, 0, width, 12);

  context.fillStyle = POSTER_PAPER_100;
  setFont(800, 48);
  context.fillText("RIPPLE", margin, 128);
  context.fillStyle = POSTER_PAPER_400;
  setFont(500, 20);
  context.fillText("Alternate history campaigns", margin, 164);
  context.textAlign = "right";
  context.fillStyle = POSTER_PAPER_200;
  setFont(700, 22);
  context.fillText(campaign.organization, width - margin, 122);
  context.fillStyle = POSTER_ORANGE;
  setFont(600, 18);
  context.fillText("Campaign result", width - margin, 156);
  context.textAlign = "left";
  context.strokeStyle = POSTER_RULE;
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(margin, headerBottom);
  context.lineTo(width - margin, headerBottom);
  context.stroke();

  context.fillStyle = POSTER_ORANGE;
  setFont(600, 22);
  context.fillText(ending.eyebrow, margin, eyebrowBase);
  context.fillStyle = POSTER_PAPER_100;
  setFont(800, 84, "-0.5px");
  titleLines.forEach((line, index) => context.fillText(line, margin, titleBase + index * 96));
  context.fillStyle = POSTER_PAPER_200;
  setFont(400, 29);
  summaryLines.forEach((line, index) => context.fillText(line, margin, summaryBase + index * 46));

  const cardX = 1080;
  const cardW = width - margin - cardX;
  context.beginPath();
  context.roundRect(cardX, cardTop, cardW, 300, 6);
  context.fillStyle = POSTER_PANEL;
  context.fill();
  context.strokeStyle = POSTER_RULE;
  context.lineWidth = 2;
  context.stroke();
  context.fillStyle = POSTER_ORANGE;
  setFont(600, 18);
  context.fillText("Legacy score", cardX + 44, cardTop + 70);
  context.fillStyle = POSTER_PAPER_100;
  setFont(800, 70);
  context.fillText(score.total.toLocaleString("en-US"), cardX + 44, cardTop + 162);
  const gradeStyle = POSTER_GRADE_STYLES[score.grade[0]] ?? POSTER_GRADE_STYLES.C;
  const badgeX = cardX + cardW - 144;
  context.beginPath();
  context.roundRect(badgeX, cardTop + 62, 100, 100, 6);
  context.fillStyle = gradeStyle.background;
  context.fill();
  context.strokeStyle = gradeStyle.ring;
  context.lineWidth = 2;
  context.stroke();
  context.fillStyle = gradeStyle.color;
  setFont(800, 44);
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(score.grade, badgeX + 50, cardTop + 116);
  context.textAlign = "left";
  context.textBaseline = "alphabetic";
  context.strokeStyle = POSTER_RULE;
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(cardX + 44, cardTop + 202);
  context.lineTo(cardX + cardW - 44, cardTop + 202);
  context.stroke();
  context.fillStyle = POSTER_PAPER_400;
  setFont(500, 16);
  const scaleLines: string[] = [];
  const scaleSegments = [
    `${score.percent}% of ${score.max.toLocaleString("en-US")}`,
    ...CAMPAIGN_GRADE_BANDS.filter((item) => item.grade.length === 1).map((band) => `${band.grade} ${band.minimum}%+`),
  ];
  for (const segment of scaleSegments) {
    const joined = scaleLines.length ? `${scaleLines[scaleLines.length - 1]} · ${segment}` : segment;
    if (scaleLines.length && context.measureText(joined).width <= cardW - 88) scaleLines[scaleLines.length - 1] = joined;
    else scaleLines.push(segment);
  }
  scaleLines.slice(0, 2).forEach((line, index) => context.fillText(line, cardX + 44, cardTop + 242 + index * 26));

  if (signings.length) {
    context.textAlign = "left";
    context.fillStyle = POSTER_ORANGE;
    setFont(600, 18);
    context.fillText("New acquisitions", cardX, signingsHeaderY);
    signings.forEach((player, index) => {
      const nameY = signingsHeaderY + 44 + index * signingsRow;
      context.fillStyle = POSTER_PAPER_100;
      setFont(700, 28);
      context.fillText(ellipsizeCanvasText(context, player.name, cardW), cardX, nameY);
      context.fillStyle = POSTER_PAPER_400;
      setFont(500, 16);
      context.fillText(ellipsizeCanvasText(context, `${player.position} · #${player.number} · ${player.status ?? "Roster addition"}`, cardW), cardX, nameY + 30);
    });
  }

  const bannerLabels = state.banners.length ? state.banners.map((banner) => banner.label) : ["No banner raised in this timeline"];
  let pillX = margin;
  for (const label of bannerLabels) {
    setFont(600, 22);
    const pillW = context.measureText(label).width + 48;
    context.beginPath();
    context.roundRect(pillX, bannerTop, pillW, 56, 6);
    context.fillStyle = state.banners.length ? "#1f1c14" : POSTER_PANEL;
    context.fill();
    context.strokeStyle = state.banners.length ? "#d4a644" : POSTER_RULE;
    context.lineWidth = 1.5;
    context.stroke();
    context.fillStyle = state.banners.length ? "#d4a644" : POSTER_PAPER_400;
    context.fillText(label, pillX + 24, bannerTop + 36);
    pillX += pillW + 16;
  }

  const landed = state.decisions.filter((decision) => decision.success).length;
  const setbacks = state.decisions.length - landed;
  context.fillStyle = POSTER_PAPER_100;
  setFont(800, 38);
  context.fillText("Decision log", margin, sectionHeadBase);
  context.textAlign = "right";
  context.fillStyle = POSTER_PAPER_400;
  setFont(600, 18);
  context.fillText(`${landed} landed · ${setbacks} ${setbacks === 1 ? "setback" : "setbacks"}`, width - margin, sectionHeadBase);
  context.textAlign = "left";
  context.strokeStyle = POSTER_RULE_STRONG;
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(margin, rowsTop);
  context.lineTo(width - margin, rowsTop);
  context.stroke();

  state.decisions.forEach((decision, index) => {
    const rowTop = rowsTop + index * rowHeight;
    context.strokeStyle = POSTER_RULE_STRONG;
    context.lineWidth = 1.5;
    context.beginPath();
    context.roundRect(margin + 1, rowTop + 44, 56, 56, 6);
    context.stroke();
    context.fillStyle = POSTER_ORANGE;
    setFont(700, 24);
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(String(index + 1), margin + 29, rowTop + 74);
    context.textAlign = "left";
    context.textBaseline = "alphabetic";

    const textX = margin + 100;
    context.fillStyle = POSTER_PAPER_400;
    setFont(600, 18);
    context.fillText(String(decision.year), textX, rowTop + 42);
    const yearWidth = context.measureText(String(decision.year)).width;
    const chipLabel = decision.success ? "Call landed" : "Setback";
    setFont(600, 16);
    const chipX = textX + yearWidth + 20;
    context.fillStyle = decision.success ? "#4b948b" : "#c44a42";
    context.fillText(chipLabel, chipX, rowTop + 42);

    context.fillStyle = POSTER_PAPER_100;
    setFont(700, 34);
    context.fillText(ellipsizeCanvasText(context, decision.strategyTitle, width - margin - textX), textX, rowTop + 92);
    context.fillStyle = POSTER_PAPER_400;
    setFont(400, 25);
    context.fillText(ellipsizeCanvasText(context, decision.headline, width - margin - textX), textX, rowTop + 128);

    context.strokeStyle = POSTER_RULE;
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(margin, rowTop + rowHeight);
    context.lineTo(width - margin, rowTop + rowHeight);
    context.stroke();
  });

  context.strokeStyle = POSTER_RULE_STRONG;
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(margin, footerRuleY);
  context.lineTo(width - margin, footerRuleY);
  context.stroke();
  context.fillStyle = POSTER_PAPER_400;
  setFont(500, 18);
  context.fillText(campaign.title, margin, footerBase);
  context.textAlign = "right";
  context.fillText("RIPPLE", width - margin, footerBase);
  context.textAlign = "left";

  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
}

function wrapCanvasLines(context: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (context.measureText(candidate).width <= maxWidth || !line) line = candidate;
    else { lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  const visible = lines.slice(0, maxLines);
  if (lines.length > maxLines) visible[maxLines - 1] = `${visible[maxLines - 1].replace(/[.,;:!?]?$/, "")}…`;
  return visible;
}

function ellipsizeCanvasText(context: CanvasRenderingContext2D, text: string, maxWidth: number) {
  if (context.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && context.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1).trimEnd();
  return `${cut}…`;
}

function ChangeList({ changes }: { changes: CampaignChange[] }) { const visible = changes.filter((change) => change.scope !== "banner"); return <div className="campaign-change-list">{visible.length ? visible.map((change, index) => { const numeric = typeof change.before === "number" && typeof change.after === "number" ? change.after - change.before : null; return <div key={`${change.scope}-${change.key}-${index}`}><span>{numeric !== null && numeric < 0 ? <TrendingDown size={16} /> : <TrendingUp size={16} />}{change.label}</span><strong className={numeric !== null && numeric < 0 ? "negative" : "positive"}>{numeric === null ? `${formatValue(change.before)} → ${formatValue(change.after)}` : `${numeric > 0 ? "+" : ""}${numeric}`}</strong></div>; }) : <p>The agreement changes leverage without moving a public metric.</p>}</div>; }
function formatValue(value: string | number | boolean) { return typeof value === "boolean" ? (value ? "Yes" : "No") : String(value); }
function initials(value: string) { return value.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase(); }
function resourceLabel(campaign: CampaignDefinition, key: string) { return campaign.resources.find((item) => item.key === key)?.shortLabel.toLowerCase() ?? key.replaceAll("-", " "); }
