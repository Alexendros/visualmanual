.PHONY: contrast check check-dtcg check-release tokens assets build check-browser release-assets verify-generated test test-functional test-a11y test-a11y-enterprise test-performance test-visual release-patch release-dry-run release-minor release-major sbom sign bootstrap dev

bootstrap:
	npm ci
	npx playwright install --with-deps chromium

dev:
	node scripts/server.mjs

tokens:
	node scripts/tokens.mjs --write

build: tokens
	$(MAKE) assets

assets:
	node scripts/tokens-json.mjs --write
	node scripts/assets.mjs --write
	node scripts/render-tokens.mjs --write
	node scripts/render-piezas.mjs --write
	node scripts/render-sitio.mjs --write
	node scripts/render-publicacion.mjs --write
	node scripts/render-docs.mjs --write

release-assets: tokens
	node scripts/tokens-json.mjs --write
	node scripts/assets.mjs --create
	node scripts/update-vercel-redirects.mjs --write

verify-generated:
	node scripts/tokens.mjs
	node scripts/assets.mjs
	node scripts/render-tokens.mjs
	node scripts/render-piezas.mjs
	node scripts/render-sitio.mjs
	node scripts/render-publicacion.mjs
	node scripts/render-docs.mjs
	node scripts/check-docs.mjs
	node scripts/tokens-json.mjs
	node scripts/update-vercel-redirects.mjs

contrast:
	node scripts/contrast.mjs

check: verify-generated contrast check-dtcg
	node scripts/check-catalog.mjs
	node scripts/check-taxonomia.mjs
	node scripts/check-behavior.mjs
	node scripts/check-glosario.mjs
	$(MAKE) check-release
	./node_modules/.bin/html-validate index.html fundamentos.html componentes.html patrones.html uso.html starter.html 404.html

check-dtcg:
	npm run check:dtcg

check-release:
	node scripts/check-release.mjs

check-browser:
	node scripts/browser.mjs

test: test-functional

test-functional:
	npx playwright test scripts/browser/functional.mjs

test-a11y:
	npx playwright test scripts/browser/a11y.mjs

test-a11y-enterprise:
	npx playwright test scripts/browser/a11y-enterprise.mjs

test-performance:
	npx playwright test scripts/browser/performance.mjs --workers=1

test-visual:
	npx playwright test scripts/browser/visual.mjs --project=chromium

test-all:
	npx playwright test

release-patch:
	node scripts/version-bump.mjs patch

release-dry-run:
	node scripts/version-bump.mjs patch --dry-run

release-minor:
	node scripts/version-bump.mjs minor

release-major:
	node scripts/version-bump.mjs major

sbom:
	node scripts/sbom.mjs

sign:
	node scripts/sign-artifacts.mjs
