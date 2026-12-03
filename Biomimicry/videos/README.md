# סרטונים

סרטונים מקומיים (MP4) נשמרים כאן לפי בית גידול ואורגניזם:

```
videos/<habitat>/<organism-id>/<name>.mp4
```

כל סרטון, מקומי או מיוטיוב, מוגדר ב-`data/organisms.json` בשדה `media.videos`:

```json
"videos": [
  { "type": "youtube", "id": "VIDEO_ID", "title": { "he": "…", "ar": "…" } },
  { "type": "file", "src": "videos/sea/shark/skin.mp4", "poster": "images/organisms/sea/shark/gallery-1.webp", "title": { "he": "…", "ar": "…" } }
]
```

נגן יוטיוב נטען רק לאחר לחיצה (במצב `youtube-nocookie`). מומלץ להעדיף סרטונים קצרים, עד 15MB לקובץ מקומי.
