.PHONY: contrast check tokens assets build check-browser release-assets verify-generated

tokens:
	node scripts/tokens.mjs --write

build: tokens
	$(MAKE) assets

assets:
	node scripts/assets.mjs --write
	node scripts/render-tokens.mjs --write
	node scripts/render-piezas.mjs --write
	node scripts/render-sitio.mjs --write
	node scripts/render-publicacion.mjs --write
	node scripts/tokens-json.mjs --write

release-assets: tokens
	node scripts/assets.mjs --create
	node scripts/update-vercel-redirects.mjs --write

verify-generated:
	node scripts/tokens.mjs
	node scripts/assets.mjs
	node scripts/render-tokens.mjs
	node scripts/render-piezas.mjs
	node scripts/render-sitio.mjs
	node scripts/render-publicacion.mjs
	node scripts/tokens-json.mjs
	node scripts/update-vercel-redirects.mjs

contrast:
	node scripts/contrast.mjs

check: verify-generated contrast
	node scripts/check-catalog.mjs
	node scripts/check-behavior.mjs
	node scripts/check-glosario.mjs
	./node_modules/.bin/html-validate index.html fundamentos.html componentes.html patrones.html uso.html starter.html 404.html

check-browser:
	node scripts/browser.mjs
