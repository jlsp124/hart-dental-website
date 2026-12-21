# Hart Dental design

The centered “Dentistry with Hart.” heading sits above the original Hart Dental team photograph at reception. The orange and grey logo appears in the header and footer. Its tiles also form the opening animation and the closing invitation.

## Type and colour

- Manrope Variable carries headings, links, body text and quotations in upright type. The site serves the font locally.
- The canvas is warm white `#fffdf9`. Alternate sections use `#f6f3ed`. The primary text is `#252627` and supporting text is `#575855`.
- Use orange `#ff9e34` with dark text for the main action, and deeper `#a84708` for small text on light backgrounds. Keyboard focus has a separate outline.
- The gutters and section spacing are fluid. The navigation switches at 1120px. Most two-column layouts stack at 760px.

## Interaction

- Scrolling expands the panorama. Its 32 tile animation forms a heart and then resolves into the Hart logo beside the team introduction. On short screens and phones the tiles move below the photo. The photo and introduction stay in normal reading order with reduced motion.
- Both animated marks use `src/components/HartMark.astro`. Keep its four holes and eight outer curves aligned with `src/assets/hart-dental-mark.png`.
- Services and Our practice open from the desktop header. Tab into links, press Escape to return to the opener or click outside to dismiss. Category focus and pointer movement select the corresponding picture. Panels follow the visible viewport. On short screens they use closer spacing and can scroll internally. Hover styles preserve the width of the text.
- The appointment form initially asks for a name, phone number, reason for visiting and preferred contact method. Email appears for email replies. Expand the optional note to add scheduling preferences.
- Scrolling into the treatment guide fans the three pictures. Native disclosures connect each category to its links. Choosing a category brings its picture to the front. Reviews advance only on request.
- The closing mark assembles as it enters the screen. A pointer or tap sends a wave through the tiles. The original logo and favicons remain unchanged.
- The system motion preference is the default. The footer button overrides it for this tab. Choosing the system default again clears that override. Without JavaScript the site keeps its navigation links, service directory, disclosures and first patient quote.

## Maintenance

`src/styles/global.css` owns the shared type, controls and footer. Header, home, inner-page layouts and motion have their own style sheets. The client scripts separate navigation, the team animation, other motion and appointment handling. Photos, generated lifestyle image prompts and team imagery are documented in [asset provenance](ASSET_PROVENANCE.md) and [imagery](IMAGERY.md).

For the social preview, run a root-path build and then `node scripts/generate-og.mjs`. It renders the site's actual homepage components with Playwright. Rebuild once to copy the resulting JPEG into the static output.
