```javascript
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.YOUTUBE_API_KEY;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(__dirname));

const GENRE_TERMS = {
  "All genres": "",
  "Pop": "pop music",
  "Rock": "rock music",
  "Hip-Hop": "hip hop music",
  "R&B": "R&B music",
  "Country": "country music",
  "Electronic": "electronic music",
  "Jazz": "jazz music",
  "Classical": "classical music",
  "Reggae": "reggae music",
  "Afrobeats": "afrobeats",
  "K-Pop": "K-pop",
  "J-Pop": "J-pop",
  "Latin": "Latin music",
  "Folk": "folk music",
  "Metal": "metal music",
  "Gospel": "gospel music",
  "Acoustic": "acoustic music",
  "Indie": "indie music"
};

async function yt(endpoint, params) {
  const url = new URL(
    `https://www.googleapis.com/youtube/v3/${endpoint}`
  );

  for (const [k, v] of Object.entries({
    ...params,
    key: API_KEY
  })) {
    if (v !== undefined && v !== null && v !== "") {
      url.searchParams.set(k, v);
    }
  }

  const response = await fetch(url);
  const data = await response.json();

  if (!response.ok) {
    const err = new Error(
      data?.error?.message || `YouTube API error (${response.status})`
    );
    err.status = response.status;
    throw err;
  }

  return data;
}

app.get("/api/status", (_req, res) => {
  res.json({
    configured: Boolean(API_KEY),
    app: "Topic Artist Finder"
  });
});

app.get("/api/search", async (req, res) => {
  if (!API_KEY) {
    return res.status(503).json({
      error: "YouTube API key is not configured on the server."
    });
  }

  const q = String(req.query.q || "").trim();
  const country = String(req.query.country || "ALL").toUpperCase();
  const genre = String(req.query.genre || "All genres");

  const maxResults = Math.min(
    50,
    Math.max(5, Number(req.query.maxResults || 25))
  );

  const minSubs = Number(req.query.minSubs || 0);

  if (!q) {
    return res.status(400).json({
      error: "Enter an artist name or keyword."
    });
  }

  try {
    const searchQuery = [
      q,
      GENRE_TERMS[genre] || "",
      "- Topic"
    ].filter(Boolean).join(" ");

    const search = await yt("search", {
      part: "snippet",
      type: "channel",
      q: searchQuery,
      maxResults,
      order: "relevance"
    });

    const ids = (search.items || [])
      .map(x => x.id?.channelId)
      .filter(Boolean);

    if (!ids.length) {
      return res.json({
        results: [],
        total: 0,
        note: "No matching channels found."
      });
    }

    const details = await yt("channels", {
      part: "snippet,statistics,contentDetails",
      id: ids.join(",")
    });

    const results = (details.items || [])
      .map(ch => {
        const title = ch.snippet?.title || "";
        const channelId = ch.id;

        return {
          channelId,
          artist: title.replace(/\s*-\s*Topic\s*$/i, "").trim(),
          channelTitle: title,
          country: ch.snippet?.country || "",
          description: ch.snippet?.description || "",
          thumbnail:
            ch.snippet?.thumbnails?.medium?.url ||
            ch.snippet?.thumbnails?.default?.url || "",
          subscribers: ch.statistics?.hiddenSubscriberCount
            ? null
            : Number(ch.statistics?.subscriberCount || 0),
          views: Number(ch.statistics?.viewCount || 0),
          videoCount: Number(ch.statistics?.videoCount || 0),
          uploadsPlaylist:
            ch.contentDetails?.relatedPlaylists?.uploads || "",
          topicChannelUrl:
            `https://www.youtube.com/channel/${channelId}`,
          youtubeSearchUrl:
            `https://www.youtube.com/results?search_query=${encodeURIComponent(title)}`,
          isTopic: /-\s*topic\s*$/i.test(title),
          oacStatus: "Unverified"
        };
      })
      .filter(x => x.isTopic)
      .filter(x =>
        country === "ALL" ||
        !x.country ||
        x.country === country
      )
      .filter(x =>
        x.subscribers === null ||
        x.subscribers >= minSubs
      );

    res.json({
      results,
      total: results.length,
      note: "OAC status requires manual verification."
    });

  } catch (error) {
    res.status(error.status || 500).json({
      error: error.message
    });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, () => {
  console.log(`Topic Artist Finder running on port ${PORT}`);
});
```
