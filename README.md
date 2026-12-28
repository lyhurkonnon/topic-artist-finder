# Topic Artist Finder

A deployable Node.js + Express website for discovering YouTube channels whose names end in `- Topic`.

## Features
- Keyword and genre-assisted YouTube channel search
- Country, subscriber minimum, and result-count filters
- Topic channel links, channel statistics, and artist-search links
- CSV and Excel export
- API key stays on the server (never put it in browser JavaScript)

## Important limitations
1. YouTube Data API search is keyword-based. It is not a complete worldwide directory of every Topic channel.
2. YouTube does not expose a definitive `hasOfficialArtistChannel` field through the Data API. Results are marked **Unverified**. Open the artist-search link and manually confirm whether an Official Artist Channel exists.
3. Country metadata is often missing for auto-generated Topic channels. Country filtering can only match channels that publish a country value; channels with no country value are retained rather than incorrectly discarded.
4. Genre is used as an extra search keyword, not a guaranteed official genre classification.
5. YouTube API quota applies. A channel search typically consumes quota; avoid repeated broad searches.

## Deploy online with Render
1. Create a GitHub repository and upload all files in this project.
2. In Render, choose **New + → Web Service** and connect the repository.
3. Render detects `render.yaml` or use:
   - Build command: `npm install`
   - Start command: `npm start`
4. In Render **Environment**, add:
   - Key: `YOUTUBE_API_KEY`
   - Value: your YouTube Data API v3 key
5. Deploy. Open the generated `https://...onrender.com` address.

Do not paste your API key into `public/index.html`, GitHub, or a public chat. Keep it in the hosting provider's secret environment variables.

## Run locally
```bash
npm install
# macOS/Linux:
export YOUTUBE_API_KEY="YOUR_KEY"
# Windows PowerShell:
$env:YOUTUBE_API_KEY="YOUR_KEY"
npm start
```
Open `http://localhost:3000`.

## API key setup
In Google Cloud Console, enable **YouTube Data API v3**, create an API key, and restrict it to the YouTube Data API v3 where possible. For production, add appropriate API restrictions and monitor quota.