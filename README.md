# Spell & Bloom

A static spelling app with a single bank of 300 competition words. Select Daily goal in Practice to enter any whole number from 1 to 300. A new profile starts with 100. Existing profiles keep their saved goal.

## Start practicing

Open [dist/index.html](dist/index.html) in a modern browser. Select **Hear word**, listen, type and press Enter. **Slower** and **Sentence** can be used without affecting the score. The next word plays automatically after each correction or advance.

For a local web preview with Node.js, run `node tools/preview.cjs` and visit http://127.0.0.1:48117/. Press Ctrl+C in the terminal to stop it. Use a single site address for daily practice. Local files, localhost and Render each have separate browser storage.

## Deploy to Render

Use the contents of this folder as the root of a Git repository. Keep the entire dist folder, including its audio folder. The two original photographs are not required.

- For a Blueprint deployment, connect the repository and use the included [render.yaml](render.yaml).
- For a manual deployment, choose **New → Static Site** and connect the repository. Leave Root Directory empty. Set Build Command to `node tools/check.cjs` and Publish Directory to `dist`. The command only checks the files and scheduling logic. No package installation or compilation is needed.
- If you put the entire parent folder in your repository instead, set Root Directory to `spell-and-bloom` in the manual setup.

After deployment, visit the new address and select **Hear word**. To move an existing record to Render, save a backup in the old browser or address, then restore it in Settings on the new site.

[Render static sites](https://render.com/docs/static-sites) · [Render Blueprint reference](https://render.com/docs/blueprint-spec)

## Practice and Test

- In **Practice**, select **Meaning** to see a short definition. Use the speaker beside it to listen. This keeps your first try eligible for full credit. The separate **Hint** button shows spelling clues and marks the attempt as assisted.
- **Test** keeps definitions hidden until you answer. You can read definitions in the results and hear them in the Word bank or when reviewing a mistake.
- **Practice** gives new words first, so no word repeats from an earlier day until all of them have been practiced (three days at 100 a day). After that, due reviews come first. Each first round contains the number of different words you chose. Hints are available. Hinted and missed words get a second try at the end of the practice round.
- **Test** has no spelling hints. Choose the number of words and select studied words, the entire word bank, or mistakes from the last test. Missed words come back at the end of the test, again and again, until each is spelled correctly. The score counts only first answers. Use End test to finish early and score only the answers already submitted. You can switch between Test and Practice without losing your place.
- **After a mistake in either mode**, the correct spelling appears immediately with changed letters highlighted. Type the spelling yourself to unlock Continue. A correction never changes the first score or advances mastery. A missed or hinted word is due again tomorrow.
- A correct answer advances mastery only on a due day and at most once per day. The review intervals are 1, 3, 7, 14 and then 30 days. Stage four counts as mastered.
- The daily goal counts different words practiced in both modes. The journal tracks all submitted attempts, including retries and passes. Copy exercises are excluded. The next day starts a fresh practice round unless a correction is still pending.
- Test results and individual attempts are available under Progress. Word bank lists all 300 entries alphabetically with their audio, examples and learning stages.
- Case and accents are optional. Spaces and hyphens matter. The app checks the forms on the supplied lists. A competition may accept other spellings.

## Audio and data

The app includes 900 locally served audio clips generated with Microsoft Zira Desktop. Each word, example sentence and definition loads on demand. Settings also offers English voices installed in the browser. Some device voices may use a network service. Synthetic readings of names and rare terms may vary. Use official contest materials to check disputed pronunciations.

Progress is stored in this browser's local storage. It does not sync across devices. Use **Settings → Save backup** regularly and before clearing browser data. Restore a backup to replace this browser's record. Private browsing can discard progress when closed.

The website serves only the contents of dist. Font licenses are included for [Nunito](dist/Nunito-OFL.txt) and [Fredoka](dist/Fredoka-OFL.txt). The optional Windows recording script is in tools. Regenerating the audio is unnecessary for deployment.


