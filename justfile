# Krpomat UI tasks

default:
    @just --list

# Install npm dependencies
install:
    npm install --legacy-peer-deps

# Start Vite dev server (http://localhost:8080)
run:
    npm run dev

# Alias for run
dev: run

# Build production bundle
build:
    npm run build

# Preview production bundle
preview:
    npm run preview

# Run TypeScript typecheck
typecheck:
    ./node_modules/.bin/tsc --noEmit

# Run ESLint
lint:
    npm run lint

# Install Playwright Chromium browser (one-time)
playwright-install:
    npx playwright install chromium

# Run E2E integration tests against real backend (set KRPOMAT_TEST_USER & KRPOMAT_TEST_PASS)
test:
    npm run test:e2e
