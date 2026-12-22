# Hart Dental design

The centered “Dentistry with Hart.” heading sits above the original Hart Dental team photograph at reception. The orange and grey logo appears in the header and footer. Its tiles also form the opening animation and the closing invitation.

## Type and colour

- Manrope Variable carries headings, links, body text and quotations in upright type. The site serves the font locally.
- The canvas is warm white `#fffdf9`. Alternate sections use `#f6f3ed`. The primary text is `#252627` and supporting text is `#575855`.
- Use orange `#ff9e34` with dark text for the main action, and deeper `#a84708` for small text on light backgrounds. Keyboard focus has a separate outline.
- The gutters and section spacing are fluid. The navigation switches at 1120px. Most two-column layouts stack at 760px.

## Interaction

- The opening photo fits below the measured header and headline, leaving room for both lower corners and the reception desk. The panorama expands into a scene sized to the viewport below the header. Its 32 tiles form a heart, then settle into the Hart logo before the team introduction appears. With reduced motion the photo and introduction stay in normal reading order. Office hours, directions and urgent care links belong to the visit section.
- The opening animation takes about 1.2 screen heights of scrolling. When scrolling stops, only the animated elements ease to a complete photo, heart or team introduction. The page stays where the visitor left it.
- On devices with a fine pointer, vertical wheel input travels 75% of the requested distance and slows to a stop. A reversal cancels momentum immediately. Touch, keyboard, zoom, form fields and menus use browser scrolling. Reduced motion and the lighter display turn wheel easing off.
- The phone and menu controls pick up the brand colours on hover, keyboard focus and press. Keep their dimensions stable across states.
- If the team photo takes more than 280 ms to load, the Hart mark appears inside the photo frame. The header and booking links stay usable. A failed image leaves a static mark in that space.
- Both animated marks use `src/components/HartMark.astro`. Keep its four holes and eight outer curves aligned with `src/assets/hart-dental-mark.png`.
- Services and Our practice open from the desktop header. Tab into links, press Escape to return to the opener or click outside to dismiss. Category focus and pointer movement select the corresponding picture. Panels follow the visible viewport. On short screens they use closer spacing and can scroll internally. Hover styles preserve the width of the text.
- Three petals follow the scroll into each section label. On menu open they fall into the categories as the image and text appear. The same shape introduces the service directory. Menu links work on the first frame. Keep each entrance under 300 ms and let the browser navigate immediately.
- Treatment links in the desktop panel, homepage guide, services directory and related treatments release three petals. At pagehide the current positions, destination and timestamp pass through session storage to the next document. The matching treatment page consumes them once and opens the picture, title and action in under 270 ms. Direct loads, history restores, reduced motion and the lighter display skip the transfer.
- The appointment form initially asks for a name, phone number, reason for visiting and preferred contact method. Email appears for email replies. Expand the optional note to add scheduling preferences.
- Scrolling into the treatment guide fans the three pictures. Native disclosures connect each category to its links. Choosing a category brings its picture to the front. Reviews advance only on request.
- The closing mark assembles as it enters the screen. Both marks lift nearby tile faces directly under the pointer or a finger. The underlying grid stays in place. The original logo and favicons remain unchanged.
- The system motion preference is the default. The footer button overrides it for this tab. Choosing the system default again clears that override. Without JavaScript the site keeps its navigation links, service directory, disclosures and first patient quote.

## Slower devices

Data Saver, reduced data use, two or fewer reported hardware threads or at most 2 GB of reported memory select a lighter display. Sustained slow frames during scroll can also switch it on for the current page. This keeps the same scroll distances, replaces the moving heart tiles with a single SVG and disables decorative motion. The preference stays local to the page. The motion switch still turns off the entire sequence.

## Maintenance

`src/styles/global.css` owns the shared type, controls and footer. Header, home, inner-page layouts and motion have their own style sheets. The client scripts separate navigation, the team animation, other motion and appointment handling. Photos, generated lifestyle image prompts and team imagery are documented in [asset provenance](ASSET_PROVENANCE.md) and [imagery](IMAGERY.md).

For the social preview, run a root-path build and then `node scripts/generate-og.mjs`. It renders the site's actual homepage components with Playwright. Rebuild once to copy the resulting JPEG into the static output.
