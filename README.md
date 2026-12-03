# Hide Facebook AI Content

A Chrome extension that hides anything on Facebook carrying Meta's AI label (**AI content**, **AI info** or **Made with AI**).

- In the feed, the whole post is hidden.
- On a comment, just that comment is hidden.
- On Reels or carousel cards, that card is hidden.

## Install

1. Download or clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select this folder.

## Limits

This only catches content Meta has labeled. Unlabeled AI-generated posts are not detected.

## Other languages

Labels are matched in English. To support another language, add the translated label text (lowercase) to `AI_LABELS` in `content.js`.
