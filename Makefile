# Frontend entry points. Every target runs real commands.
SHELL := /bin/bash
.DEFAULT_GOAL := help

TS_CLIENTS := packages/customer-api-client packages/admin-api-client
GENERATED  := packages
BACKEND    ?= ../patchpilot
REF        ?= origin/main

.PHONY: help node-deps sync-contracts generate check-generated typecheck ci

help: ## List targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "%-16s %s\n", $$1, $$2}'

node-deps: ## Install pinned dependencies from each package's lockfile
	for d in $(TS_CLIENTS); do npm ci --prefix $$d --no-fund --no-audit || exit 1; done

sync-contracts: ## Copy contracts from a patchpilot-BE checkout (BACKEND=dir REF=ref), then regenerate
	scripts/sync-contracts.sh $(BACKEND) $(REF)
	$(MAKE) generate

generate: ## Regenerate TypeScript clients from contracts/
	for d in $(TS_CLIENTS); do npm run --silent --prefix $$d generate || exit 1; done

check-generated: generate ## Fail if regenerating changes any committed file
	@test -z "$$(git status --porcelain -- $(GENERATED))" || { git status --porcelain -- $(GENERATED); echo "generated code is stale or uncommitted: run make generate and commit"; exit 1; }

typecheck: ## Typecheck every package
	for d in $(TS_CLIENTS); do npm run --silent --prefix $$d typecheck || exit 1; done

ci: typecheck check-generated ## Everything CI runs
