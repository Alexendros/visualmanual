.PHONY: contrast check

contrast:
	node scripts/contrast.mjs

check: contrast
	node scripts/check-catalog.mjs
