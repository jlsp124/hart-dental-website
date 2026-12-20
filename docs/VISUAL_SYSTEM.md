# Hart Dental design

The opening pairs “Dentistry with Hart.” with a portrait of a mother and daughter. The address, hours and emergency link come next. The clinic's original orange and grey logo stays in the header and footer. Its tiled pattern shapes the photography and the closing invitation.

## Type and colour

- Manrope Variable carries headings, links and body text. Newsreader Variable italic sets the emphasised word and patient quotations. Both ship locally.
- The canvas is warm white `#fffdf9`. Alternate sections use `#f6f3ed`. The primary text is `#252627` and supporting text is `#575855`.
- Use orange `#ff9e34` with dark text for the main action, and deeper `#a84708` for small text on light backgrounds. Keyboard focus has a separate outline.
- The gutters and section spacing are fluid. The navigation switches at 1120px. Most two-column layouts stack at 760px.

## Interaction

- The opening photograph reveals diagonally in tiles. The photo crop remains the same without animation. The heading and appointment button are live HTML throughout.
- Services and Our practice open from the desktop header. Tab into links, press Escape to return to the opener or click outside to dismiss. Category focus and pointer movement select the corresponding picture. On small screens the menu lists the main destinations directly.
- Scrolling into the treatment guide fans the three pictures. Native disclosures connect each category to its links. Choosing a category brings its picture to the front. Reviews advance only on request.
- The closing mark assembles as it enters the screen. A pointer or tap sends a wave through the tiles. The original logo and favicons remain unchanged.
- The system motion preference is the default. The footer button overrides it for this tab. Choosing the system default again clears that override. Without JavaScript the site keeps its navigation links, service directory, disclosures and first patient quote.

## Maintenance

`src/styles/global.css` owns the shared type, controls and footer. Header, home, inner-page layouts and motion have their own style sheets. The client scripts separate navigation, motion and appointment handling. Photos, generated lifestyle image prompts and team imagery are documented in [asset provenance](ASSET_PROVENANCE.md) and [imagery](IMAGERY.md).

For the social preview, run a root-path build and then `node scripts/generate-og.mjs`. It renders the site's actual homepage components with Playwright. Rebuild once to copy the resulting JPEG into the static output.
