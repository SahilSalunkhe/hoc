HOUSE OF CREATORS — COVERFLOW GALLERY EDITION

WHAT'S UPDATED
- Photo Gallery: one sharp centre photo, with the previous and next photos partially visible and blurred behind it.
- Video Gallery: same centre-focused coverflow carousel.
- Meta Ads Results: a third Drive-synced coverflow slider for campaign screenshots and PDF reports, placed below Videos.
- Circular navigation: arrows and horizontal touch/mouse swipe wrap from the last item to the first.
- Clicking a side photo/video brings it to the centre; clicking the centre opens the photo/video viewer.
- Works We've Done remains a text-only horizontal slider. Add another <article class="done-card"> inside #done-grid to add a card.
- Hero service chips are constrained to compact pill labels to prevent oversized panels.
- Responsive layout retained for desktop, tablet and mobile.
- Existing HOC logo, colours, content and Google Apps Script configuration retained.

RUN
1. Extract the ZIP.
2. Open the extracted folder in VS Code.
3. Run index.html with Live Server.

GOOGLE DRIVE
The existing js/config.js endpoint and backend/Code.gs are included. The public Apps Script deployment and Drive folder permissions must remain active. Upload JPG/PNG/WEBP photos to the photo folder, supported videos to the video folder, and image screenshots or PDF reports to the Meta Ads folder. The Apps Script backend in backend/Code.gs supports photos, videos and metaads. The gallery refresh interval is configured in js/config.js.

NOTES
- If the website is deployed online, upload the complete extracted folder, preserving the js, css, assets and backend directories.
- Do not open a nested older HOC folder by mistake; run index.html from this extracted package.

META ADS FOLDER
- Folder ID: 1h-Rs6N31tkpGeJjIrkjFdOhRo-vVf6ic
- API type: metaads
- Accepted formats: image/* and application/pdf
- If you changed the Apps Script Code.gs, deploy a new version of the Web App. The /exec URL in js/config.js is already set to the URL supplied in this conversation.
