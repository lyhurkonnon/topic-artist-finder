const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.YOUTUBE_API_KEY;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(__dirname));

const GENRES = {
  "All genres": ["Topic"],
  "Pop": ["pop Topic", "pop music Topic"],
  "Rock": ["rock Topic", "rock music Topic"],
  "Hip-Hop": ["hip hop Topic", "rap Topic"],
  "R&B": ["R&B Topic", "rhythm and blues Topic"],
  "Country": ["country music Topic"],
  "Electronic": ["electronic music Topic", "EDM Topic"],
  "Jazz": ["jazz Topic"],
  "Classical": ["classical music Topic"],
  "Reggae": ["reggae Topic"],
  "Afrobeats": ["Afrobeats Topic", "Afrobeat Topic"],
  "K-Pop": ["K-pop Topic"],
  "J-Pop": ["J-pop Topic"],
  "Latin": ["Latin music Topic", "Latin pop Topic"],
  "Folk": ["folk music Topic"],
  "Metal": ["metal music Topic", "heavy metal Topic"],
  "Gospel": ["gospel music Topic"],
  "Acoustic": ["acoustic music Topic"],
  "Indie": ["indie music Topic"]
};

async function yt(endpoint, params) {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${endpoint}`);
  for (const [key, value] of Object.entries({ ...params, key: API_KEY })) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, value);
    }
  }
  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data?.error?.message || `YouTube API error (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return data;
}

app.get("/api/status", (_req, res) => {
  res.json({ configured: Boolean(API_KEY), app: "Topic Artist Finder" });
});

app.get("/api/search", async (req, res) => {
  if (!API_KEY) {
    return res.status(503).json({ error: "YOUTUBE_API_KEY is not configured on the server." });
  }

  const genre = String(req.query.genre || "All genres");
  const country = String(req.query.country || "ALL").toUpperCase();
  const minSubs = Math.max(0, Number(req.query.minSubs || 0));
  const maxSubs = req.query.maxSubs === "" || req.query.maxSubs === undefined
    ? Infinity : Math.max(0, Number(req.query.maxSubs));
  const perQuery = Math.min(50, Math.max(5, Number(req.query.maxResults || 25)));
  const queryTerms = GENRES[genre] || GENRES["All genres"];

  try {
    const channelMap = new Map();
    const queryNotes = [];

    // Multiple genre-specific searches broaden discovery. API quota is consumed per search request.
    for (const term of queryTerms) {
      const search = await yt("search", {
        part: "snippet",
        type: "channel",
        q: term,
        maxResults: perQuery,
        order: "relevance"
      });

      for (const item of (search.items || [])) {
        const id = item.id?.channelId;
        const title = item.snippet?.title || "";
        if (id && /-\s*topic\s*$/i.test(title)) channelMap.set(id, title);
      }
      queryNotes.push(term);
    }

    const ids = [...channelMap.keys()];
    if (!ids.length) {
      return res.json({
        results: [], total: 0, searchedQueries: queryNotes,
        note: "No Topic channels were returned for these search terms. Try All genres or another genre."
      });
    }

    const results = [];
    for (let i = 0; i < ids.length; i += 50) {
      const details = await yt("channels", {
        part: "snippet,statistics,contentDetails",
        id: ids.slice(i, i + 50).join(",")
      });

      for (const ch of (details.items || [])) {
        const title = ch.snippet?.title || "";
        if (!/-\s*topic\s*$/i.test(title)) continue;
        const hidden = Boolean(ch.statistics?.hiddenSubscriberCount);
        const subscribers = hidden ? null : Number(ch.statistics?.subscriberCount || 0);
        const channelCountry = String(ch.snippet?.country || "").toUpperCase();

        // If YouTube has not published a channel country, retain it and label it unknown.
        if (country !== "ALL" && channelCountry && channelCountry !== country) continue;
        if (subscribers !== null && (subscribers < minSubs || subscribers > maxSubs)) continue;

        results.push({
          channelId: ch.id,
          artist: title.replace(/\s*-\s*Topic\s*$/i, "").trim(),
          channelTitle: title,
          country: channelCountry,
          countryLabel: channelCountry || "Not specified",
          thumbnail: ch.snippet?.thumbnails?.medium?.url || ch.snippet?.thumbnails?.default?.url || "",
          subscribers,
          subscribersHidden: hidden,
          views: Number(ch.statistics?.viewCount || 0),
          videoCount: Number(ch.statistics?.videoCount || 0),
          topicChannelUrl: `https://www.youtube.com/channel/${ch.id}`,
          youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(title)}`,
          oacStatus: "Unverified",
          verificationNote: "YouTube Data API does not expose a definitive Official Artist Channel status. Verify manually."
        });
      }
    }

    results.sort((a, b) => (b.subscribers || 0) - (a.subscribers || 0));
    res.json({
      results,
      total: results.length,
      searchedQueries: queryNotes,
      note: "Results are Topic-channel candidates found by YouTube search, not a complete global directory. Channels with no published country remain visible in Worldwide mode. OAC status is Unverified and needs manual checking."
    });
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
});

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "index.html")));

app.listen(PORT, () => console.log(`Topic Artist Finder running on port ${PORT}`));
