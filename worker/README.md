# Apply gate (Cloudflare Worker)

Checks a reCAPTCHA token and only then returns the application form link, so the link is not in the site or the repo.

    cd worker
    npx wrangler login
    npx wrangler secret put RECAPTCHA_SECRET   # reCAPTCHA secret key
    npx wrangler secret put FORM_URL           # the (private copy of the) Google Form link
    npx wrangler deploy                        # prints https://human-touch-apply.<subdomain>.workers.dev
    node test.mjs                              # logic tests (Google mocked)

Put the printed Worker URL in `API` in `docs/apply/index.html`, then point the Apply buttons at `apply/`.
Add the site's domains to the reCAPTCHA key (google.com/recaptcha/admin) and keep `localhost` for testing.
