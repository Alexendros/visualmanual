.PHONY: contrast check tokens assets build check-browser

tokens:
	node scripts/tokens.mjs --write

build:
	node scripts/build.mjs --write
	node scripts/tokens.mjs --write
	$(MAKE) assets

assets:
	node scripts/render-tokens.mjs --write
	node scripts/render-piezas.mjs --write
	node scripts/render-sitio.mjs --write
	node scripts/render-publicacion.mjs --write
	node scripts/tokens-json.mjs --write
	node scripts/assets.mjs --write

contrast:
	node scripts/contrast.mjs

check: build contrast
	node scripts/check-catalog.mjs
	node scripts/check-behavior.mjs
	node scripts/check-glosario.mjs
	./node_modules/.bin/html-validate index.html fundamentos.html componentes.html uso.html starter.html 404.html

check-browser:
	node scripts/browser.mjs
