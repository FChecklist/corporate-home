# Wiring map: Corporate Games home, per feature (12 Dec 2026)

## Game entry (visitor chooses a game)
frontend index.html / games.html > input link click > validation n/a > authorization n/a (public) > API none (links to console demo addresses) > processing n/a > rules three games, free up to 10 people wording > database none > output console page > notifications none > reports none > audit none.

## Sign-in state (returning visitor)
frontend gate.js > input load > validation response must be signedIn true or false > authorization the console answers from its own cookies (GET /api/me) > API console /api/me > processing gate.js reads one true/false > rules nothing stored > output Sign in button becomes Open console > notifications none > reports none > audit none.

## Cookie choice
frontend consent.js > input Yes or No > validation n/a > authorization n/a > API none > processing sets a comfort flag only after Yes > rules nothing stored before Yes > output banner closes > audit none.

## Terms and privacy text
static terms.html and privacy.html > input none > output static text (clause 2.3 Housie wording) > audit version.json.
