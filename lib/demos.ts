/**
 * The canned strategy and post that demo mode returns (`demo: true`, or the
 * demo button on /app) when there is no AI key.
 *
 * It's sample data about a made-up studio: the numbers and sources are
 * invented, and every place that shows it says so (DEMO_NOTICE).
 */
import type { Kerf, Copy } from "./schema";

/* ================================================================
 * 01 — Gaming studio
 * ================================================================ */

export const GAMING_KERF: Kerf = {
  company_summary:
    "A mid-size PvP-focused gaming studio building hardcore competitive experiences",
  cluster_map: [
    {
      cluster: "Gameplay-clip churn",
      examples: ["Apex Legends", "Valorant", "Call of Duty Warzone", "Rainbow Six Siege"],
      pattern:
        "All four publishers post highlight reels and pro-play clips at high frequency — the audience has tuned them out.",
    },
    {
      cluster: "Polished cinematic drops",
      examples: ["Riot Games", "Bungie"],
      pattern:
        "Quarterly trailers and cinematics designed for marketing, not for community — high gloss, zero personality.",
    },
  ],
  kerf: {
    cut: "The studio that lets you watch the people building it lose to you.",
    why_now:
      "TikTok #BTS for gaming is up 340% YoY and r/gaming threads show clip-fatigue with rising demand for dev-story content.",
  },
  wedge: {
    claim: "Devs in the queue. No private lobbies.",
    proof: [
      "Lead combat designer streams ranked weekly with a public account.",
      "Patch notes have historically credited specific community-found bugs by username.",
      "Studio has 18 designers vs Riot's 4,500 — small enough that individual devs can be the face.",
    ],
    moat:
      "Riot Games and Bungie cannot follow this without contradicting their existing positioning lock-in: their cinematic-first marketing has trained audiences to expect distance and polish, and their headcount means any individual dev's voice is structurally diluted. Apex and Valorant can't credibly run dev-vs-community ranked because their pro-play industrial complex has trained audiences to read 'dev play' as a marketing stunt, not a humility signal. The moat is incentive structure, not effort.",
  },
  signals: [
    {
      source: "Landing page scan",
      finding: "Positioning anchored hard on 'skill-based combat' and 'no pay-to-win'",
      citations: [{ title: "Off The Grid — Official Site", url: "https://offthegrid.game" }],
    },
    {
      source: "Competitor scan",
      finding: "Top 5 competitors all running gameplay-clip-heavy feeds — oversaturated",
      citations: [
        { title: "Gaming social benchmark 2026", url: "https://www.newzoo.com/insights" },
        { title: "Content trends in PvP", url: "https://www.gamesindustry.biz" },
      ],
    },
    {
      source: "Competitor scan",
      finding: "Only 1 of 5 is posting creator/community content — wide-open lane",
      citations: [{ title: "PvP studio social audit", url: "https://blog.hootsuite.com/gaming" }],
    },
    {
      source: "Gaming discourse",
      finding: "r/gaming trending: burnout on montages, rising appetite for 'dev stories'",
      citations: [{ title: "r/gaming — weekly meta thread", url: "https://www.reddit.com/r/gaming" }],
    },
    {
      source: "Platform analysis",
      finding: "TikTok #BTS for gaming up 340% YoY; Twitch dev streams trending",
      citations: [
        { title: "TikTok Creative Center — Gaming", url: "https://ads.tiktok.com/business/creativecenter" },
        { title: "Twitch annual recap", url: "https://blog.twitch.tv" },
      ],
    },
    {
      source: "Audience analysis",
      finding: "Hardcore PvP audiences over-index on creator content vs broader gaming",
      citations: [],
    },
  ],
  concepts: [
    {
      id: "c1",
      name: "Dev in the Arena",
      embodies_wedge:
        "The wedge IS this concept — devs playing the public queue, losing, and narrating it. Riot and Bungie structurally can't run this format with the same credibility.",
      why_now:
        "r/gaming is exhausted by montages and asking for 'dev stories' — filling the exact gap competitors leave",
      hook: "Your developers play against your community on-stream, weekly, losses included.",
    },
    {
      id: "c2",
      name: "Underdog Arcs",
      embodies_wedge:
        "Narrative content about real low-ranked players — proof that the studio sees the queue, not just the pro stage. Competitors with pro-play industrial complexes can't credibly center a low-rank player.",
      why_now:
        "TikTok gaming #BTS is up 340% YoY — narrative-driven content beats clips in this cycle",
      hook: "Follow one low-ranked tournament player across a season — failures, redemption, all of it.",
    },
    {
      id: "c3",
      name: "The Skill Receipt",
      embodies_wedge:
        "Public, falsifiable proof that wins came from skill — backs the wedge with evidence the F2P/pay-to-win cluster can't generate without dismantling their monetization model.",
      why_now:
        "'No pay-to-win' is your most defensible moat — turn it into provable, shareable content",
      hook: "Weekly breakdown of a pro match that couldn't have been bought — just skill.",
    },
  ],
  calendar: [
    { day: "Mon", time: "9:00 AM", platform: "X", concept_id: "c3", post_idea: "Thread breaking down Sunday's pro final — every key moment tied to pure skill", rationale: "Monday 9am is peak industry check-in on X; thread format rewards 'skill receipt' evidence" },
    { day: "Tue", time: "2:00 PM", platform: "TikTok", concept_id: "c1", post_idea: "Lead dev plays ranked, loses, talks about why", rationale: "BTS content is trending; hits the creator-driven gap competitors ignore" },
    { day: "Wed", time: "7:00 PM", platform: "YouTube", concept_id: "c2", post_idea: "Episode 1 of tournament underdog series — first practice week", rationale: "Wed evening YouTube peak for long-form; pilot establishes the series" },
    { day: "Thu", time: "12:00 PM", platform: "Reddit", concept_id: "c1", post_idea: "r/[game] AMA with the combat designer on balance questions", rationale: "Thursday lunch is peak Reddit; lives where your hardcore audience actually is" },
    { day: "Fri", time: "4:00 PM", platform: "Instagram", concept_id: "c2", post_idea: "Carousel: the underdog's week — practice, failures, small wins", rationale: "Friday afternoon drives highest engagement; carousel fits narrative content" },
    { day: "Sat", time: "1:00 PM", platform: "TikTok", concept_id: "c3", post_idea: "60-sec edit of the best skill-only community play of the week", rationale: "Saturday TikTok peak; UGC spotlight reinforces positioning and rewards creators" },
    { day: "Sun", time: "6:00 PM", platform: "X", concept_id: "c1", post_idea: "Announce Monday's dev-vs-community stream with stakes", rationale: "Sunday evening builds Monday anticipation; weekly ritual compounds viewership" },
  ],
};

/* Demo copy for the gaming demo's calendar — used by /api/copy fallback */
export const DEMO_COPY: Copy = {
  hook: "Our devs play your ranked queue. They lose. A lot.",
  caption:
    "every tuesday at 2pm CT, our lead combat designer hops into ranked. no dev matchmaking. no private lobbies. real queue, real losses.\n\nthis week: Jamie got bodied round one by a build they personally nerfed last patch. they called it 'humbling' — dev-speak for 'I'm going to fix this'.\n\nclip in comments. full vod on twitch.",
  visual_direction:
    "Split-screen: top half gameplay feed with the loss moment, bottom half dev face-cam reacting in real time. Cut to a short post-match where they explain what went wrong. Native lowercase captions, red text on black for the 'humbled' beat.",
  hashtags: ["#gamedev", "#devsplay", "#gamingtiktok", "#BTS", "#devlife"],
  cta: "full match — twitch link in bio",
};
