.PHONY: contrast check tokens check-browser

tokens:
	node scripts/tokens.mjs --write

contrast:
	node scripts/contrast.mjs

check: contrast
	node scripts/check-catalog.mjs
	./node_modules/.bin/html-validate index.html

check-browser:
	node scripts/browser.mjs
