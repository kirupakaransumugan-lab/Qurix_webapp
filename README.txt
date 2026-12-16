QURIX ENGINEERING — HOME PAGE
=============================
Welding & fabrication · CNC machining · 3D printing · Jaffna

Open index.html in Chrome, Edge, Firefox or Safari (double-click works, offline too).

What happens
1. The 3D-printing video plays as the loading screen with "Quality is our sign".
2. The site fades in on a black hero with the word QURIX built from glossy
   red/blue 3D tubes (assets/js/qurix3d.js, plain WebGL, no libraries).
   When the loader fades, ~3800 red/blue sparks spiral in (drawn on the GPU,
   so it stays smooth) and settle on the letters; the tubes then grow left to
   right, glowing hot and cooling to gloss. The word then stays fixed;
   hovering (or touching) squeezes the tubes under the cursor.
   Discipline tabs (Signature / Welding / CNC / 3D Printing) re-render the
   word in that material and cycle automatically every ~5.6 s:
     Welding  - heat-tinted metal, a torch with sparks (the cursor is the torch)
     CNC      - satin machined metal with a light sweep
     Printing - layer lines with a hot layer rising
   If WebGL is not available a flat gradient "qurix" is shown instead.
   Tweak in assets/js/qurix3d.js:
     spark count  DENSITY in makeIntro()      intro timing  WAVE_START / WAVE_MS
     tab captions CAPS                        cycle speed   CYCLE_MS
     squeeze      "r*=1.-.6*m" in the shader
3. Sections: workshop intro -> capabilities (welding, CNC, 3D printing) ->
   numbers -> what we build -> process -> start a project (quote form) ->
   Q Store -> order tracking -> loyalty -> why Qurix -> reviews -> footer.

PLEASE FILL IN (shown on the page as "On request" in grey italics)
  Welding:  processes (e.g. which welding types), materials, on-site work
  CNC:      work area / machine size, materials
  Search index.html for  class="tbd"  and replace the text; then remove
  class="tbd" so it shows in normal white.

ADD WORKSHOP PHOTOS (biggest premium upgrade)
  Put photos in assets/media/ (e.g. welding.jpg, cnc.jpg, printing.jpg) and add
  <img src="assets/media/welding.jpg" alt="Welding at the Qurix workshop">
  inside the matching <div class="cap__media ..."> in index.html.
  The photo covers the line drawing automatically.

Folder
  index.html                  the home page
  assets/css/style.css        all styles (colours at the top under :root)
  assets/js/main.js           loader, menu, quote form, scroll effects
  assets/js/qurix3d.js        the interactive 3D hero word
  assets/media/loading-print.mp4  loading video
  assets/fonts/               Poppins (headings, body) + Fredoka (logo)

Change things
  Brand colours    assets/css/style.css -> --red, --blue, --pink
  3D colours       assets/js/qurix3d.js -> tubeColor()
  3D size          assets/js/qurix3d.js -> uDist in resize()
  Loader time      assets/js/main.js -> MIN_MS / MAX_MS
  Quote form text  assets/js/main.js -> SERVICE

Still to connect
  Product photos and LKR prices in the Q Store, the instant-price API,
  cart/checkout/payments, accounts (#account link has no page yet),
  and the WhatsApp number (the "WhatsApp us" buttons link to #).
