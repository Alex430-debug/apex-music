# APEX Music v1.1
New in 1.1: full-screen player with blurred cover, next-cover preview, swipe, icon controls and custom covers.

Spotify downloads are encrypted and cannot be imported.
## Run
`npm install`, then `npm run dev`. `npm run build` type-checks and builds to `dist/`.
## GitHub and Netlify
1. `git init && git add . && git commit -m "APEX Music"`, then push to a new GitHub repository.
2. In Netlify choose Add new project, Import from Git, and pick the repository. `netlify.toml` sets the build.
## iPhone
Open the Netlify address in Safari, tap Share, then Add to Home Screen. Import your music from inside the installed app, and open it once online so it can work offline.
## Limits
- iOS controls volume with the side buttons. Background and lock-screen playback depend on the iOS version.
- iOS can evict website storage. Keep your original files.
- Exports are WAV or MP3. Browsers cannot re-encode to the original M4A, AAC or FLAC. WAV does not restore quality lost to compression.
- Ad detection looks for quiet gaps near the ends. It can miss adverts or flag real music, so preview first.
- Silence removal shortens quiet stretches longer than 0.5 s.
- Downloads depend on the Internet Archive being reachable and allowing browser requests.
## Manual test
Import, play, seek, next, lock the phone, edit and export, search and download, then go offline and reopen.
