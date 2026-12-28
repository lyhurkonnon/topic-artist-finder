TOPIC ARTIST FINDER UPDATE

Replace the existing root-level files in your GitHub repository:
- index.html
- server.js
- package.json

Keep your existing YOUTUBE_API_KEY in Render Environment Variables. Do not paste the key into these files or GitHub.

Render settings:
Build command: npm install
Start command: npm start
Root Directory: blank (if these files are in repository root)

After committing the three replacements, Render should auto-deploy. The app searches Topic channel candidates using genre-specific YouTube channel searches. Search coverage is limited by YouTube API search and quota; it is not a complete worldwide directory. OAC status remains Unverified because the public YouTube Data API has no definitive OAC field.
