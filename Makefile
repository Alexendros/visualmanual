.PHONY: contrast check tokens assets check-browser

tokens:
	node scripts/tokens.mjs --write

assets:
	node scripts/render-tokens.mjs --write
	node scripts/render-piezas.mjs --write
	node scripts/render-sitio.mjs --write
	node scripts/render-publicacion.mjs --write
	node scripts/tokens-json.mjs --write
	node scripts/assets.mjs --write

contrast:
	node scripts/contrast.mjs

check: contrast
	node scripts/tokens.mjs
	node scripts/render-tokens.mjs
	node scripts/render-piezas.mjs
	node scripts/render-sitio.mjs
	node scripts/render-publicacion.mjs
	node scripts/tokens-json.mjs
	node scripts/assets.mjs
	node scripts/check-catalog.mjs
	node scripts/check-behavior.mjs
	node scripts/check-glosario.mjs
	./node_modules/.bin/html-validate index.html fundamentos.html componentes.html uso.html starter.html 404.html

check-browser:
	node scripts/browser.mjs
