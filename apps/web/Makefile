_preflight-checks: # check if all dependencies to run the app are available
	@test -f .env || (echo "Error: .env file not found. Copy .env.example to .env and configure it." && exit 1)
	@command -v node > /dev/null || (echo "Error: node is not installed." && exit 1)
	@command -v pnpm > /dev/null || (echo "Error: pnpm is not installed." && exit 1)

backend-check: # Check if the backend API is reachable
	@. ./.env && curl -sf "$$NEXT_PUBLIC_API_URL" > /dev/null 2>&1 || (echo "Error: Backend API is not reachable at $$(. ./.env && echo $$NEXT_PUBLIC_API_URL). Make sure the backend is running." && exit 1)
	@echo "Backend API is reachable."

run: _preflight-checks # Run the application without any container (builds @repo/shared in watch mode too)
	cd ../.. && pnpm dev:web

setup:
	cd ../.. && pnpm install

compose-up:
	uvx podman-compose up

build: # Build the frontend Docker image (context is the monorepo root; NEXT_PUBLIC_* come from apps/web/.env)
	@test -f .env || echo "Warning: .env file not found. NEXT_PUBLIC_* variables will be empty in the build."
	cd ../.. && podman build -t ghcr.io/marcospaul0/unidash-frontend:latest -f apps/web/Dockerfile.prod .
